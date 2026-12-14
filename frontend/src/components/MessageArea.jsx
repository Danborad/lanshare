import React, { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Image, Paperclip, Copy, Check, Trash2, X, Download, Eye, CornerDownLeft, User } from 'lucide-react'
import { messageAPI, withAuthToken } from '../utils/api'
import { useSocket } from '../contexts/SocketContext'
import { formatTime, formatFileSize } from '../utils'
import toast from 'react-hot-toast'
import NewFilePreview from './NewFilePreview'

const MessageArea = ({ messages, onSendMessage }) => {
  const [newMessage, setNewMessage] = useState('')
  const [senderName, setSenderName] = useState(() => {
    return localStorage.getItem('senderName') || '匿名用户'
  })
  const [copiedMessageId, setCopiedMessageId] = useState(null)
  const [deletingMessageId, setDeletingMessageId] = useState(null)
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [selectedFiles, setSelectedFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadPercent, setUploadPercent] = useState(0)
  const [previewFile, setPreviewFile] = useState(null)
  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const fileInputRef = useRef(null)
  const imageInputRef = useRef(null)
  const { currentChannel, socket } = useSocket()

  const scrollToBottom = () => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight
    }
  }

  useEffect(() => {
    const timer = setTimeout(scrollToBottom, 50)
    return () => clearTimeout(timer)
  }, [messages])

  useEffect(() => {
    localStorage.setItem('senderName', senderName)
  }, [senderName])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDeleteConfirm(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // 自动识别文本中的 URL 链接并转为可点击链接
  const renderTextWithLinks = (text) => {
    if (!text) return null
    const urlRegex = /(https?:\/\/[^\s]+)/g
    const parts = text.split(urlRegex)
    return parts.map((part, idx) =>
      /^https?:\/\//.test(part) ? (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-2 hover:opacity-80 break-all"
        >
          {part}
        </a>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    )
  }

  const copyMessage = async (messageContent, messageId) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(messageContent)
        setCopiedMessageId(messageId)
        toast.success('已复制到剪贴板')
        setTimeout(() => setCopiedMessageId(null), 2000)
        return
      }
      
      const textArea = document.createElement('textarea')
      textArea.value = messageContent
      textArea.style.position = 'fixed'
      textArea.style.top = '-9999px'
      textArea.style.left = '-9999px'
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

  const deleteMessage = async (messageId) => {
    try {
      setDeletingMessageId(messageId)
      await messageAPI.deleteMessage(messageId)
      toast.success('消息已删除')
      onSendMessage && onSendMessage()
    } catch (error) {
      toast.error('删除消息失败')
    } finally {
      setDeletingMessageId(null)
      setDeleteConfirm(null)
    }
  }

  const handleSendMessage = async (e) => {
    e.preventDefault()

    if (!newMessage.trim()) {
      toast.error('请输入消息内容')
      return
    }

    try {
      await messageAPI.sendMessage({
        content: newMessage.trim(),
        channel: currentChannel,
        sender_name: senderName,
        message_type: 'text'
      })

      setNewMessage('')
      onSendMessage && onSendMessage()
    } catch (error) {
      toast.error('发送消息失败')
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (selectedFiles.length > 0) {
        handleSendFiles()
      } else {
        handleSendMessage(e)
      }
    }
  }

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      setSelectedFiles(prev => [...prev, ...files])
    }
    // 重置 input，允许移除后重新选择同一个文件
    e.target.value = ''
  }

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      setSelectedFiles(prev => [...prev, ...files])
    }
    e.target.value = ''
  }

  const removeSelectedFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSendFiles = async () => {
    if (selectedFiles.length === 0) return

    const filesToSend = [...selectedFiles]
    const fileCount = filesToSend.length

    setUploading(true)
    setUploadPercent(0)
    try {
      let successCount = 0
      for (let i = 0; i < filesToSend.length; i++) {
        const file = filesToSend[i]
        try {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('channel', currentChannel)
          formData.append('sender_name', senderName)
          formData.append('message_content', newMessage.trim() || `发送了文件: ${file.name}`)

          await messageAPI.sendFileMessage(formData, ({ percent }) => {
            const overall = Math.round(((i + percent / 100) / filesToSend.length) * 100)
            setUploadPercent(overall)
          })
          successCount++
        } catch (fileError) {
          toast.error(`${file.name} 发送失败`)
        }
      }

      setSelectedFiles([])
      setNewMessage('')
      onSendMessage && onSendMessage()
      
      if (successCount > 0) {
        toast.success(`成功发送 ${successCount} 个文件`)
      }
    } catch (error) {
      toast.error('发送文件失败')
    } finally {
      setUploading(false)
      setUploadPercent(0)
    }
  }

  const handleImagePaste = (e) => {
    const items = e.clipboardData?.items
    if (!items || items.length === 0) return

    const newPastedFiles = []
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          const ext = file.type.split('/')[1] || 'png'
          const namedFile = new File([file], file.name && file.name !== 'image.png' ? file.name : `screenshot_${Date.now()}.${ext}`, { type: file.type })
          newPastedFiles.push(namedFile)
        }
      }
    }

    if (newPastedFiles.length > 0) {
      e.preventDefault()
      setSelectedFiles(prev => [...prev, ...newPastedFiles])
      toast.success(`已添加 ${newPastedFiles.length} 张剪贴板图片`)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const files = Array.from(e.dataTransfer?.files || [])
    if (files.length > 0) {
      setSelectedFiles(prev => [...prev, ...files])
      toast.success(`已拖入 ${files.length} 个文件`)
    }
  }

  const renderFileMessage = (message) => {
    const fileType = message.file_type || 'unknown'
    const fileName = message.file_name || '未知文件'
    const fileSize = message.file_size || 0
    
    const isImage = fileType.includes('image')
    const isVideo = fileType.includes('video')
    const isAudio = fileType.includes('audio')
    const isPdf = fileType === 'pdf' || fileName.toLowerCase().endsWith('.pdf')
    const isText = fileType === 'text'
    const previewType = isImage ? 'image' : isVideo ? 'video' : isAudio ? 'audio' : isPdf ? 'pdf' : isText ? 'text' : null

    return (
      <div className="mt-2 p-3 bg-muted/40 rounded-xl border border-border/70 space-y-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
            {isImage ? <Image className="w-5 h-5" /> : <Paperclip className="w-5 h-5" />}
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-xs md:text-sm font-semibold text-foreground truncate">{fileName}</p>
            <p className="text-[11px] text-muted-foreground font-mono">{formatFileSize(fileSize)}</p>
          </div>

          <div className="flex items-center space-x-1">
            {previewType && (
              <button
                onClick={() => setPreviewFile({
                  id: message.id,
                  filename: fileName,
                  file_type: previewType,
                  file_size: fileSize,
                  original_filename: fileName,
                  is_chat_file: true
                })}
                className="p-1.5 rounded-lg bg-muted hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors text-xs"
                title="预览"
              >
                <Eye size={14} />
              </button>
            )}
            
            <a
              href={withAuthToken(`/api/messages/${message.id}/file/download`)}
              className="p-1.5 rounded-lg bg-muted hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
              title="下载附件"
            >
              <Download size={14} />
            </a>
          </div>
        </div>

        {/* 图片缩略直览 */}
        {isImage && message.id && (
          <div className="overflow-hidden rounded-lg border border-border/50 bg-background/50 max-h-56 flex items-center justify-center">
            <img
              src={withAuthToken(`/api/messages/${message.id}/file/preview`)}
              alt={fileName}
              className="max-w-full max-h-56 object-contain cursor-pointer hover:opacity-95 transition-opacity"
              onClick={() => setPreviewFile({
                id: message.id,
                filename: fileName,
                file_type: 'image',
                file_size: fileSize,
                original_filename: fileName,
                is_chat_file: true
              })}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* 消息滚动列表 */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto custom-scrollbar p-4 md:p-6"
      >
        <div className="max-w-3xl mx-auto space-y-3">
          <AnimatePresence>
            {messages.map((message) => {
              const isOwn = senderName && senderName !== '匿名用户' && message.sender_name === senderName
              return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={`group relative rounded-xl p-3 md:p-4 shadow-sm transition-all border ${
                  isOwn
                    ? 'bg-primary/[0.04] hover:bg-primary/[0.06] border-primary/25'
                    : 'bg-card hover:bg-card/90 border-border/70'
                }`}
              >
                {/* 操作区：移动端常显、桌面端悬浮显示 */}
                <div className="absolute top-2.5 right-2.5 flex items-center space-x-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  {message.message_type !== 'file' && (
                    <button
                      onClick={() => copyMessage(message.content, message.id)}
                      className="p-1 rounded-md bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      title="复制"
                    >
                      {copiedMessageId === message.id ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteConfirm(message.id)}
                    disabled={deletingMessageId === message.id}
                    className="p-1 rounded-md bg-muted text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    title="删除"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-start space-x-3">
                  <div className={`w-8 h-8 rounded-full font-bold text-xs flex items-center justify-center flex-shrink-0 border ${
                    isOwn
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-primary/15 text-primary border-primary/20'
                  }`}>
                    {message.sender_name?.charAt(0) || '匿'}
                  </div>

                  <div className="flex-1 min-w-0 pr-14">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-semibold text-xs text-foreground">
                        {message.sender_name}
                      </span>
                      {isOwn && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">我</span>
                      )}
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {formatTime(message.send_time)}
                      </span>
                    </div>

                    <div className="text-xs md:text-sm text-foreground/90 leading-relaxed break-words">
                      {message.message_type === 'file' ? (
                        <div>
                          {message.content && <p className="mb-1">{renderTextWithLinks(message.content)}</p>}
                          {renderFileMessage(message)}
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{renderTextWithLinks(message.content)}</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
              )
            })}
          </AnimatePresence>

          {messages.length === 0 && (
            <div className="text-center py-16">
              <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto mb-3">
                <Send className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-foreground">暂无即时留言</p>
              <p className="text-xs text-muted-foreground mt-1">
                在下方输入内容或粘贴截图，局域网所有用户即刻可见
              </p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* 底部输入交互区域 */}
      <div 
        className="border-t border-border/70 p-3 md:p-4 bg-card/40 backdrop-blur-md"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div className="max-w-3xl mx-auto space-y-2.5">
          {/* 用户名设置条 */}
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-muted/60 border border-border/50 text-xs">
              <User className="w-3 h-3 text-muted-foreground" />
              <span className="text-muted-foreground text-[11px]">发言昵称:</span>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="bg-transparent border-none text-xs font-medium text-foreground focus:outline-none w-24"
                placeholder="我的昵称"
                maxLength={20}
              />
            </div>
            <div className="text-[11px] text-muted-foreground hidden sm:block">
              支持直接粘贴截图 (<kbd className="px-1 py-0.5 bg-muted rounded border text-[10px] font-mono">Ctrl + V</kbd>)
            </div>
          </div>

          {/* 待发附件列表 */}
          {selectedFiles.length > 0 && (
            <div className="p-2.5 bg-card border border-border/80 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-1">
                <span>待发送附件 ({selectedFiles.length})</span>
                <button onClick={() => setSelectedFiles([])} className="hover:text-destructive">全部清除</button>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                {selectedFiles.map((file, index) => (
                  <span key={index} className="inline-flex items-center space-x-1 px-2 py-1 rounded-md bg-muted text-xs text-foreground font-mono">
                    <span className="truncate max-w-[140px]">{file.name}</span>
                    <button onClick={() => removeSelectedFile(index)} className="hover:text-destructive ml-1">
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 富交互输入卡片 */}
          <form 
            onSubmit={selectedFiles.length > 0 ? (e) => { e.preventDefault(); handleSendFiles(); } : handleSendMessage} 
            className="bg-card border border-border/80 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 rounded-xl p-2.5 shadow-sm transition-all"
          >
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handleImagePaste}
              className="w-full bg-transparent border-none resize-none focus:outline-none text-xs md:text-sm text-foreground placeholder:text-muted-foreground/60 min-h-[50px] max-h-[120px] custom-scrollbar"
              placeholder="输入消息，按 Enter 发送，Shift + Enter 换行..."
              rows={2}
            />

            <div className="flex items-center justify-between pt-1 border-t border-border/40">
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  title="添加图片"
                >
                  <Image className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  title="添加文件附件"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
              </div>

              <button
                type="submit"
                disabled={(!newMessage.trim() && selectedFiles.length === 0) || uploading}
                className="px-3.5 py-1.5 bg-primary text-primary-foreground rounded-lg font-medium text-xs hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center space-x-1.5 shadow-sm"
              >
                {uploading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>{uploadPercent > 0 ? `${uploadPercent}%` : '发送中'}</span>
                  </>
                ) : (
                  <>
                    <span>发送</span>
                    <CornerDownLeft className="w-3 h-3 opacity-70" />
                  </>
                )}
              </button>
            </div>
          </form>

          <input ref={fileInputRef} type="file" className="hidden" multiple onChange={handleFileSelect} accept="*/*" />
          <input ref={imageInputRef} type="file" className="hidden" multiple onChange={handleImageSelect} accept="image/*" />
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
              <h3 className="text-base font-semibold mb-2">删除这条消息？</h3>
              <p className="text-xs text-muted-foreground mb-5">
                若包含附件文件，服务器物理文件将同步彻底清除。
              </p>
              <div className="flex space-x-2 justify-end">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="px-4 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={() => deleteMessage(deleteConfirm)}
                  className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground text-xs font-medium hover:bg-destructive/90 transition-colors"
                >
                  确认删除
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <NewFilePreview
        file={previewFile}
        isOpen={!!previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  )
}

export default MessageArea