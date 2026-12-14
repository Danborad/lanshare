import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FolderUp, MessageSquare, Folder } from 'lucide-react'
import FileUpload from './FileUpload'
import FileList from './FileList'
import MessageArea from './MessageArea'
import ErrorBoundary from './ErrorBoundary'
import { useSocket } from '../contexts/SocketContext'
import { fileAPI, messageAPI } from '../utils/api'
import toast from 'react-hot-toast'

const MainContent = ({ onStatsUpdate }) => {
  const [activeTab, setActiveTab] = useState('files')
  const [files, setFiles] = useState([])
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  // 保存FileUpload组件的状态，避免切换标签页时丢失
  const [fileUploadState, setFileUploadState] = useState({
    selectedFiles: [],
    uploading: false
  })
  const { socket, currentChannel, connected, onlineUsers } = useSocket()

  // 加载文件列表
  const loadFiles = async () => {
    try {
      setLoading(true)
      const response = await fileAPI.getFiles(currentChannel)
      setFiles(response.files || [])
    } catch (error) {
      console.error('加载文件失败:', error)
      toast.error('加载文件失败')
    } finally {
      setLoading(false)
    }
  }

  // 加载消息列表
  const loadMessages = async () => {
    try {
      const response = await messageAPI.getMessages(currentChannel)
      setMessages(response.messages || [])
    } catch (error) {
      console.error('加载消息失败:', error)
      toast.error('加载消息失败')
    }
  }

  // Socket事件监听
  useEffect(() => {
    if (!socket) return

    // 监听文件上传事件（按 id 去重，避免与手动刷新重复）
    const handleFileUploaded = (data) => {
      setFiles(prev => (prev.some(f => f.id === data.id) ? prev : [data, ...prev]))
    }

    // 监听文件删除事件
    const handleFileDeleted = (data) => {
      setFiles(prev => prev.filter(file => file.id !== data.file_id))
    }

    // 监听新消息事件（按 id 去重）
    const handleNewMessage = (data) => {
      setMessages(prev => (prev.some(m => m.id === data.id) ? prev : [...prev, data]))
    }

    // 监听消息删除事件
    const handleMessageDeleted = (data) => {
      setMessages(prev => prev.filter(msg => msg.id !== data.message_id))
    }

    socket.on('file_uploaded', handleFileUploaded)
    socket.on('file_deleted', handleFileDeleted)
    socket.on('new_message', handleNewMessage)
    socket.on('message_deleted', handleMessageDeleted)

    return () => {
      socket.off('file_uploaded', handleFileUploaded)
      socket.off('file_deleted', handleFileDeleted)
      socket.off('new_message', handleNewMessage)
      socket.off('message_deleted', handleMessageDeleted)
    }
  }, [socket])

  // 统计数据更新
  useEffect(() => {
    if (onStatsUpdate) {
      onStatsUpdate({ onlineUsers: connected ? Math.max(1, onlineUsers) : 0, totalFiles: files.length })
    }
  }, [files.length, connected, onlineUsers, onStatsUpdate])

  // 当频道切换时重新加载数据
  useEffect(() => {
    loadFiles()
    loadMessages()
  }, [currentChannel])

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      {/* 顶部质感控制栏 */}
      <div className="border-b border-border/70 px-4 md:px-6 h-14 flex items-center justify-between bg-card/40 backdrop-blur-md flex-shrink-0">
        {/* 频道标识 - 锁定不截断 */}
        <div className="flex items-center space-x-2.5 flex-shrink-0 mr-3">
          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
            <Folder className="w-3.5 h-3.5" />
          </div>
          <span className="font-semibold text-xs md:text-sm text-foreground whitespace-nowrap">
            {currentChannel === 'default' ? '默认共享' : currentChannel}
          </span>
          <span className="hidden lg:inline-flex text-[11px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground whitespace-nowrap flex-shrink-0">
            {files.length} 个文件
          </span>
        </div>

        {/* 现代分段切换药丸 (Segmented Tabs) - 保持不折行 */}
        <div className="flex items-center bg-muted/70 p-1 rounded-xl border border-border/50 flex-shrink-0 whitespace-nowrap">
          <button
            onClick={() => setActiveTab('files')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs md:text-sm font-medium transition-all duration-150 flex-shrink-0 whitespace-nowrap ${
              activeTab === 'files'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FolderUp className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="whitespace-nowrap">文件传输</span>
            {files.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold flex-shrink-0 whitespace-nowrap ${
                activeTab === 'files' ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/15 text-muted-foreground'
              }`}>
                {files.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('messages')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs md:text-sm font-medium transition-all duration-150 flex-shrink-0 whitespace-nowrap ${
              activeTab === 'messages'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="whitespace-nowrap">即时留言</span>
            {messages.length > 0 && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold flex-shrink-0 whitespace-nowrap ${
                activeTab === 'messages' ? 'bg-primary/10 text-primary' : 'bg-muted-foreground/15 text-muted-foreground'
              }`}>
                {messages.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* 内容区域 */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {activeTab === 'files' && (
            <motion.div
              key="files"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 flex flex-col"
            >
              <FileUpload 
                onUploadSuccess={loadFiles} 
                selectedFiles={fileUploadState.selectedFiles}
                uploading={fileUploadState.uploading}
                onStateChange={setFileUploadState}
              />
              <ErrorBoundary>
                <FileList files={files} loading={loading} onDelete={loadFiles} onUploadSuccess={loadFiles} />
              </ErrorBoundary>
            </motion.div>
          )}

          {activeTab === 'messages' && (
            <motion.div
              key="messages"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 flex flex-col"
            >
              <MessageArea
                messages={messages}
                onSendMessage={loadMessages}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default MainContent