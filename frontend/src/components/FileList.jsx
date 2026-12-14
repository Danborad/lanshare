import React, { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Download,
  Trash2,
  Eye,
  FileImage,
  FileVideo,
  FileAudio,
  FileText,
  FileCode,
  Archive,
  File as FileIcon,
  MessageSquare,
  Copy,
  Check,
  Clock,
  CalendarPlus,
  Send
} from 'lucide-react'
import { fileAPI, messageAPI } from '../utils/api'
import { formatFileSize, formatTime } from '../utils'
import { useSocket } from '../contexts/SocketContext'
import toast from 'react-hot-toast'
import FilePreview from './NewFilePreview'

const FileList = ({ files, loading, onDelete, onUploadSuccess }) => {
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [extendDialog, setExtendDialog] = useState(null)
  const [extendDays, setExtendDays] = useState(15)
  const [pastedMessages, setPastedMessages] = useState(() => {
    const saved = localStorage.getItem('pastedMessages')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {
        return []
      }
    }
    return []
  })
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [senderName, setSenderName] = useState(() => {
    return localStorage.getItem('senderName') || '匿名用户'
  })
  const [previewFile, setPreviewFile] = useState(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [failedThumbIds, setFailedThumbIds] = useState({})
  const { currentChannel, socket } = useSocket()

  // 当前频道可见的本地暂存文本
  const channelPastedMessages = pastedMessages.filter(
    msg => !msg.channel || msg.channel === currentChannel
  )

  useEffect(() => {
    localStorage.setItem('senderName', senderName)
  }, [senderName])

  useEffect(() => {
    localStorage.setItem('pastedMessages', JSON.stringify(pastedMessages))
  }, [pastedMessages])

  useEffect(() => {
    if (!socket) return

    const handleFileExpiryExtended = (data) => {
      if (onUploadSuccess) {
        onUploadSuccess()
      }
      toast.success(`文件过期时间已延长，剩余 ${data.remaining_text}`)
    }

    socket.on('file_expiry_extended', handleFileExpiryExtended)

    return () => {
      socket.off('file_expiry_extended', handleFileExpiryExtended)
    }
  }, [socket, onUploadSuccess])

  // ESC 关闭确认框
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDeleteConfirm(null)
        setExtendDialog(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleFilesPaste = useCallback(async (items) => {
    if (isUploading) {
      toast.error('正在上传中，请稍后再试')
      return
    }

    const filesToUpload = []
    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i]
        if (item && item.kind === 'file') {
          const file = item.getAsFile()
          if (file) filesToUpload.push(file)
        }
      }

      if (filesToUpload.length === 0) {
        toast.error('没有找到可上传的文件')
        return
      }

      setIsUploading(true)
      const uploaderName = (localStorage.getItem('senderName') || '').trim() || senderName || '匿名用户'
      toast.success(`开始上传 ${filesToUpload.length} 个粘贴文件`)

      let ok = 0
      for (const file of filesToUpload) {
        try {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('channel', currentChannel || 'default')
          formData.append('uploader_name', uploaderName)

          await fileAPI.uploadFile(formData)
          ok++
        } catch (fileError) {
          console.error(`文件 ${file.name} 上传失败:`, fileError)
          toast.error(`${file.name} 上传失败`)
        }
      }

      if (ok > 0) {
        toast.success(`已上传 ${ok} 个剪贴板文件`)
        if (onUploadSuccess) onUploadSuccess()
      }
    } catch (error) {
      console.error('文件上传过程中发生错误:', error)
      toast.error('文件上传失败：' + (error.message || '未知错误'))
    } finally {
      setIsUploading(false)
    }
  }, [isUploading, currentChannel, senderName, onUploadSuccess])

  const handleTextPaste = useCallback((text) => {
    try {
      if (!text || typeof text !== 'string' || !text.trim()) return

      const timestamp = Date.now()
      const random = Math.floor(Math.random() * 10000)
      const messageId = `paste-text-${timestamp}-${random}`

      const newMessage = {
        id: messageId,
        content: text.trim(),
        sender_name: senderName || '匿名用户',
        send_time: timestamp,
        channel: currentChannel || 'default',
        message_type: 'paste'
      }

      setPastedMessages(prev => {
        const newMessages = Array.isArray(prev) ? [...prev] : []
        return [newMessage, ...newMessages]
      })

      toast.success('已暂存到快速剪贴板（可点击同步到局域网留言）')
    } catch (error) {
      console.error('文本粘贴失败:', error)
      toast.error('文本粘贴失败')
    }
  }, [senderName, currentChannel])

  // 全局监听粘贴事件（无需先点击列表区，自动跳过输入框）
  useEffect(() => {
    const onGlobalPaste = async (e) => {
      const target = e.target
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      if (deleteConfirm || extendDialog || isPreviewOpen) return

      try {
        const clipboardData = e?.clipboardData
        if (!clipboardData) return

        const items = clipboardData.items
        if (!items || items.length === 0) return

        let hasFiles = false
        for (let i = 0; i < items.length; i++) {
          if (items[i] && items[i].kind === 'file') {
            hasFiles = true
            break
          }
        }

        if (hasFiles) {
          e.preventDefault()
          await handleFilesPaste(items)
          return
        }

        const text = clipboardData.getData('text/plain')
        if (text && text.trim()) {
          e.preventDefault()
          handleTextPaste(text.trim())
        }
      } catch (error) {
        console.error('粘贴操作失败:', error)
        toast.error('粘贴操作失败：' + (error.message || '未知错误'))
      }
    }

    window.addEventListener('paste', onGlobalPaste)
    return () => window.removeEventListener('paste', onGlobalPaste)
  }, [handleFilesPaste, handleTextPaste, deleteConfirm, extendDialog, isPreviewOpen])

  const syncPastedToMessages = async (message) => {
    try {
      const uploaderName = (localStorage.getItem('senderName') || '').trim() || senderName || '匿名用户'
      await messageAPI.sendMessage({
        content: message.content,
        channel: currentChannel || 'default',
        sender_name: uploaderName,
        message_type: 'text'
      })
      toast.success('已同步广播到当前频道的即时留言')
    } catch (error) {
      toast.error('同步失败')
    }
  }

  const copyMessage = async (messageContent, messageId) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(messageContent)
        setCopiedMessageId(messageId)
        toast.success('已复制到剪贴板')
        setTimeout(() => setCopiedMessageId(null), 2000)
        return
      }
      
      const textArea = document.createElement('textarea')
      textArea.value = messageContent
      textArea.style.position = 'fixed'
      textArea.style.left = '-999999px'
      textArea.style.top = '-999999px'
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopiedMessageId(messageId)
      toast.success('已复制到剪贴板')
      setTimeout(() => setCopiedMessageId(null), 2000)
    } catch (error) {
      toast.error('复制失败，请手动选择复制')
    }
  }

  const deletePastedMessage = (messageId) => {
    setPastedMessages(prev => prev.filter(msg => msg.id !== messageId))
    toast.success('消息已删除')
  }

  // 获取文件缩略图（图片）或双色调徽标容器
  const renderFileVisual = (file) => {
    if (file.file_type === 'image' && !failedThumbIds[file.id]) {
      return (
        <button
          type="button"
          onClick={() => {
            setPreviewFile(file)
            setIsPreviewOpen(true)
          }}
          className="w-9 h-9 md:w-10 md:h-10 rounded-xl overflow-hidden border border-border/70 bg-muted/40 flex-shrink-0 hover:ring-2 hover:ring-primary/40 transition-all"
          title="点击预览图片"
        >
          <img
            src={fileAPI.previewFile(file.id)}
            alt={file.filename}
            loading="lazy"
            className="w-full h-full object-cover"
            onError={() => setFailedThumbIds(prev => ({ ...prev, [file.id]: true }))}
          />
        </button>
      )
    }

    const configMap = {
      image: { icon: FileImage, class: 'badge-image' },
      video: { icon: FileVideo, class: 'badge-video' },
      audio: { icon: FileAudio, class: 'badge-audio' },
      pdf: { icon: FileText, class: 'badge-doc' },
      text: { icon: FileCode, class: 'badge-doc' },
      document: { icon: FileText, class: 'badge-doc' },
      spreadsheet: { icon: FileText, class: 'badge-audio' },
      presentation: { icon: FileText, class: 'badge-archive' },
      archive: { icon: Archive, class: 'badge-archive' },
      file: { icon: FileIcon, class: 'badge-default' }
    }
    const { icon: Icon, class: cls } = configMap[file.file_type] || configMap.file
    return (
      <div className={`w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${cls}`}>
        <Icon className="w-4 h-4 md:w-5 md:h-5" />
      </div>
    )
  }

  const handleDownload = (file) => {
    const url = fileAPI.downloadFile(file.id)
    const link = document.createElement('a')
    link.href = url
    link.download = file.filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(`开始下载 ${file.filename}`)
  }

  const handleDelete = async (fileId) => {
    try {
      await fileAPI.deleteFile(fileId)
      toast.success('文件删除成功')
      onDelete && onDelete()
    } catch (error) {
      console.error('删除文件失败:', error)
      toast.error('删除文件失败')
    } finally {
      setDeleteConfirm(null)
    }
  }

  const handleExtendExpiry = async (fileId, days) => {
    try {
      const result = await fileAPI.extendExpiry(fileId, days)
      toast.success(result.message || `文件过期时间已延长${days}天`)
      if (onUploadSuccess) onUploadSuccess()
    } catch (error) {
      console.error('延长过期时间失败:', error)
      const errorMsg = (typeof error === 'object' ? (error.error || error.message) : error) || '延长过期时间失败'
      toast.error(errorMsg)
    } finally {
      setExtendDialog(null)
      setExtendDays(15)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-muted-foreground font-mono">加载文件索引中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-hidden">
      <div className="h-full overflow-y-auto custom-scrollbar p-3 md:p-6">
        <div className="max-w-4xl mx-auto space-y-4">
          {/* 小标头与状态提示 */}
          <div className="flex items-center justify-between pb-2 border-b border-border/50">
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-sm text-foreground">
                已共享文件
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                {files.length + channelPastedMessages.length} 项
              </span>
            </div>
            <div className="text-[11px] text-muted-foreground hidden sm:block">
              页面任意位置按 <kbd className="px-1.5 py-0.5 bg-muted rounded border text-[10px] font-mono">Ctrl + V</kbd> 即可粘贴文本或截图
            </div>
          </div>

          <div className="space-y-2.5">
            <AnimatePresence>
              {/* 粘贴的临时文本记录 */}
              {channelPastedMessages.map((message) => (
                <motion.div
                  key={`paste-${message.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-card border border-primary/25 rounded-xl p-3.5 shadow-sm group relative"
                >
                  <div className="absolute top-2.5 right-2.5 flex items-center space-x-1.5">
                    <button
                      onClick={() => syncPastedToMessages(message)}
                      className="px-2 py-1 rounded-md bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-medium transition-colors flex items-center space-x-1"
                      title="同步广播到当前频道的即时留言，供局域网其他设备查看"
                    >
                      <Send className="w-3 h-3" />
                      <span className="hidden sm:inline">同步到留言</span>
                    </button>
                    <button
                      onClick={() => copyMessage(message.content, message.id)}
                      className="p-1 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
                      title="复制文本"
                    >
                      {copiedMessageId === message.id ? (
                        <Check className="w-3.5 h-3.5 text-green-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => deletePastedMessage(message.id)}
                      className="p-1 rounded-md bg-muted hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      title="删除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0 pr-24 sm:pr-36">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs font-semibold text-foreground">快速剪贴板</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">本机暂存</span>
                        <span className="text-[10px] text-muted-foreground font-mono">{formatTime(message.send_time)}</span>
                      </div>
                      <pre className="text-xs text-foreground/90 font-mono bg-muted/40 p-2.5 rounded-lg overflow-x-auto whitespace-pre-wrap break-words border border-border/40">
                        {message.content}
                      </pre>
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* 核心文件列表 */}
              {files.map((file) => (
                <motion.div
                  key={file.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="bg-card hover:bg-card/90 border border-border/80 hover:border-primary/40 rounded-xl p-3 md:p-4 shadow-sm hover:shadow transition-all duration-150 group"
                >
                  <div className="flex items-center justify-between gap-3">
                    {/* 左侧：缩略图/图标与信息 */}
                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                      {renderFileVisual(file)}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-semibold text-xs md:text-sm text-foreground truncate tracking-tight" title={file.filename}>
                            {file.filename}
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground mt-1">
                          <span className="font-mono text-foreground/80 font-medium">{formatFileSize(file.file_size)}</span>
                          <span>•</span>
                          <span>{formatTime(file.upload_time)}</span>
                          <span>•</span>
                          <span className="truncate max-w-[120px]">{file.uploader_name}</span>
                          
                          {/* 优雅过期胶囊 */}
                          <div className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                            file.is_expired
                              ? 'bg-destructive/10 text-destructive border-destructive/20'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                          }`}>
                            <Clock className="w-2.5 h-2.5" />
                            <span>{file.is_expired ? '已过期' : `剩余 ${file.remaining_text}`}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 右侧：紧凑操作按钮组 */}
                    <div className="flex items-center space-x-1.5 flex-shrink-0">
                      {['image', 'video', 'audio', 'pdf', 'text'].includes(file.file_type) && (
                        <button
                          onClick={() => {
                            setPreviewFile(file)
                            setIsPreviewOpen(true)
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-muted hover:bg-primary/10 text-muted-foreground hover:text-primary text-xs font-medium transition-colors flex items-center space-x-1"
                          title="预览/播放"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden md:inline">预览</span>
                        </button>
                      )}

                      <button
                        onClick={() => handleDownload(file)}
                        className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium transition-colors flex items-center space-x-1 shadow-sm"
                        title="下载此文件"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">下载</span>
                      </button>

                      <button
                        onClick={() => setExtendDialog(file.id)}
                        className="p-1.5 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground text-xs transition-colors"
                        title="延长过期时间"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => setDeleteConfirm(file.id)}
                        className="p-1.5 rounded-lg bg-muted hover:bg-destructive/10 text-muted-foreground hover:text-destructive text-xs transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {/* 空状态 */}
            {files.length === 0 && channelPastedMessages.length === 0 && (
              <div className="py-12 text-center border-2 border-dashed border-border/60 rounded-2xl p-8 bg-card/30">
                <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-3">
                  <FileIcon className="w-6 h-6" />
                </div>
                <p className="text-sm font-medium text-foreground">当前频道暂无共享文件</p>
                <p className="text-xs text-muted-foreground mt-1">
                  上方拖拽文件或按 Ctrl+V 即可秒传到局域网
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 删除确认对话框 */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setDeleteConfirm(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <h3 className="text-base font-semibold mb-2">确认删除该文件？</h3>
              <p className="text-xs text-muted-foreground mb-5">
                此操作将从局域网共享库及服务器磁盘永久移除文件。
              </p>
              <div className="flex space-x-2 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={() => handleDelete(deleteConfirm)}
                  className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground text-xs font-medium hover:bg-destructive/90 transition-colors"
                >
                  确认删除
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 延长过期时间对话框 */}
      <AnimatePresence>
        {extendDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setExtendDialog(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            >
              <h3 className="text-base font-semibold mb-1">延长文件有效保留期</h3>
              <p className="text-xs text-muted-foreground mb-4">
                选择需要延期的天数：
              </p>
              
              <div className="mb-5 space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {[1, 7, 15, 30].map(days => (
                    <button
                      key={days}
                      onClick={() => setExtendDays(days)}
                      className={`py-2 rounded-xl text-xs font-medium border transition-all ${
                        extendDays === days 
                          ? 'bg-primary text-primary-foreground border-primary shadow-sm' 
                          : 'bg-muted/60 border-border/60 hover:bg-muted'
                      }`}
                    >
                      {days}天
                    </button>
                  ))}
                </div>
                
                <div className="flex items-center space-x-2 pt-1">
                  <label className="text-xs text-muted-foreground">自定义：</label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={extendDays}
                    onChange={(e) => setExtendDays(parseInt(e.target.value) || 1)}
                    className="flex-1 px-3 py-1.5 bg-muted/50 border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="天数"
                  />
                  <span className="text-xs text-muted-foreground">天</span>
                </div>
              </div>

              <div className="flex space-x-2 justify-end">
                <button
                  onClick={() => setExtendDialog(null)}
                  className="px-4 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={() => handleExtendExpiry(extendDialog, extendDays)}
                  className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors shadow-sm"
                >
                  确认延期
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 文件预览组件 */}
      <FilePreview 
        file={previewFile}
        isOpen={isPreviewOpen}
        onClose={() => {
          setIsPreviewOpen(false)
          setPreviewFile(null)
        }}
      />
    </div>
  )
}

export default FileList