import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Folder,
  Plus,
  Settings,
  Sun,
  Moon,
  X,
  Edit3,
  Trash2,
  MoreVertical,
  Check,
  XCircle,
  Globe,
  Download,
  ExternalLink,
  RefreshCw,
  Zap
} from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'
import { useSocket } from '../contexts/SocketContext'
import toast from 'react-hot-toast'
import { channelAPI, systemAPI } from '../utils/api'

const Sidebar = ({ isMobile = false, onClose, onSettingsClick }) => {
  const { theme, toggleTheme } = useTheme()
  const { connected, currentChannel, joinChannel } = useSocket()

  const [channels, setChannels] = useState(['default'])
  const [loading, setLoading] = useState(false)

  const loadGlobalChannels = async () => {
    try {
      setLoading(true)
      const response = await channelAPI.getChannels()
      return response.channels || response.data?.channels || ['default']
    } catch (error) {
      console.error('获取全局频道失败:', error)
      toast.error('获取频道列表失败')
      return ['default']
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGlobalChannels().then(setChannels)
  }, [])

  const [editingChannel, setEditingChannel] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [showContextMenu, setShowContextMenu] = useState(null)
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 })
  const [showAddInput, setShowAddInput] = useState(false)
  const [newChannelName, setNewChannelName] = useState('')

  const getChannelDisplayName = (channel) => {
    return channel === 'default' ? '默认共享' : channel
  }

  const handleChannelChange = (channel) => {
    joinChannel(channel)
    if (isMobile && onClose) {
      onClose()
    }
  }

  const handleAddChannel = async () => {
    const name = newChannelName.trim()
    if (!name) {
      toast.error('频道名称不能为空')
      return
    }

    if (channels.includes(name)) {
      toast.error('频道已存在')
      return
    }

    try {
      await channelAPI.createChannel(name)
      const updatedChannels = await loadGlobalChannels()
      setChannels(updatedChannels)
      setNewChannelName('')
      setShowAddInput(false)
      toast.success(`频道 "${name}" 已创建`)
      joinChannel(name)
    } catch (error) {
      toast.error('创建频道失败')
    }
  }

  const startEditChannel = (channel) => {
    setEditingChannel(channel)
    setEditingName(getChannelDisplayName(channel))
    setShowContextMenu(null)
  }

  const saveEditChannel = async () => {
    const newName = editingName.trim()
    if (newName && newName !== editingChannel) {
      if (channels.includes(newName)) {
        toast.error('频道名称已存在')
        return
      }

      try {
        await channelAPI.renameChannel(editingChannel, newName)
        const updatedChannels = await loadGlobalChannels()
        setChannels(updatedChannels)

        if (currentChannel === editingChannel) {
          joinChannel(newName)
        }
        toast.success(`频道已重命名为 "${newName}"`)
      } catch (error) {
        toast.error('重命名频道失败')
      }
    }
    setEditingChannel(null)
    setEditingName('')
  }

  const cancelEditChannel = () => {
    setEditingChannel(null)
    setEditingName('')
  }

  const deleteChannel = async (channel) => {
    if (channel === 'default') {
      toast.error('默认列表不能删除')
      return
    }

    if (channels.length <= 1) {
      toast.error('至少需要保留一个频道')
      return
    }

    try {
      await channelAPI.deleteChannel(channel)
      const updatedChannels = await loadGlobalChannels()
      setChannels(updatedChannels)

      if (currentChannel === channel) {
        joinChannel('default')
      }

      setShowContextMenu(null)
      toast.success(`频道 "${getChannelDisplayName(channel)}" 已删除`)
    } catch (error) {
      toast.error('删除频道失败')
    }
  }

  const handleContextMenu = (e, channel) => {
    e.preventDefault()
    setShowContextMenu(channel)
    setContextMenuPosition({ x: e.clientX, y: e.clientY })
  }

  const handleClickOutside = () => {
    setShowContextMenu(null)
    setShowAddInput(false)
  }

  const [version, setVersion] = useState('v1.0.0')
  const [versionInfo, setVersionInfo] = useState(null)
  const [updateInfo, setUpdateInfo] = useState(null)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [showUpdateModal, setShowUpdateModal] = useState(false)

  useEffect(() => {
    const fetchVersion = async () => {
      try {
        const data = await systemAPI.getVersion()
        setVersion(data.version || 'v1.0.0')
        setVersionInfo(data)
      } catch (error) {
        setVersion('v1.0.0')
      }
    }
    fetchVersion()
  }, [])

  const handleCheckUpdate = async () => {
    if (checkingUpdate) return
    
    setCheckingUpdate(true)
    try {
      const data = await systemAPI.checkUpdate()
      setUpdateInfo(data)
      setShowUpdateModal(true)
    } catch (error) {
      toast.error('检查更新失败: ' + (error.message || '网络连接异常'))
    } finally {
      setCheckingUpdate(false)
    }
  }

  return (
    <div className={`bg-card/70 backdrop-blur-xl border-r border-border/70 flex flex-col ${isMobile ? 'w-80 h-full' : 'w-64 h-full'}`}>
      {/* 头部品牌 */}
      <div className="p-4 border-b border-border/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-primary-foreground shadow-sm shadow-primary/20">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-foreground tracking-tight flex items-center gap-1.5">
                <span>LanShare</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-primary/10 text-primary font-normal">LAN</span>
              </h1>
              <p className="text-[11px] text-muted-foreground">局域网千兆无损互传</p>
            </div>
          </div>

          {isMobile && onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 连接状态微指示 */}
      <div className="px-4 py-2.5 border-b border-border/50 bg-muted/20 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2">
          <span className="relative flex h-2 w-2">
            {connected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            )}
            <span className={`relative inline-flex rounded-full h-2 w-2 ${connected ? 'bg-green-500' : 'bg-destructive'}`} />
          </span>
          <span className="text-[11px] text-muted-foreground">
            {connected ? 'WebSocket 已连通' : '离线重连中...'}
          </span>
        </div>
        <span className="text-[10px] font-mono text-muted-foreground/80">7070 PORT</span>
      </div>

      {/* 频道列表 */}
      <div className="flex-1 p-3 overflow-y-auto custom-scrollbar" onClick={handleClickOutside}>
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            传输频道
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation()
              setShowAddInput(true)
            }}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="添加新频道"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 添加频道输入框 */}
        {showAddInput && (
          <div className="mb-2 p-2 bg-card border border-primary/40 rounded-xl shadow-sm">
            <input
              type="text"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder="频道名称..."
              className="w-full px-2 py-1 text-xs bg-muted/40 border border-border rounded-lg outline-none focus:ring-1 focus:ring-primary text-foreground"
              autoFocus
              onKeyPress={(e) => {
                if (e.key === 'Enter') handleAddChannel()
                else if (e.key === 'Escape') {
                  setShowAddInput(false)
                  setNewChannelName('')
                }
              }}
              onClick={(e) => e.stopPropagation()}
            />
            <div className="flex justify-end space-x-1 mt-2">
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  cancelEditChannel()
                }}
                className="p-1 rounded text-muted-foreground hover:text-foreground"
              >
                <XCircle className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleAddChannel()
                }}
                className="p-1 rounded bg-primary text-primary-foreground"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="space-y-1">
          {channels.map((channel) => (
            <div key={channel} className="relative">
              {editingChannel === channel ? (
                <div className="flex items-center space-x-1.5 p-1.5 bg-muted/40 rounded-xl border border-primary">
                  <Folder className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 ml-1" />
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="flex-1 text-xs bg-transparent border-none outline-none text-foreground"
                    autoFocus
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') saveEditChannel()
                      else if (e.key === 'Escape') cancelEditChannel()
                    }}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <button onClick={saveEditChannel} className="p-1 text-primary">
                    <Check className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleChannelChange(channel)
                  }}
                  onContextMenu={(e) => handleContextMenu(e, channel)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-xs transition-all duration-150 group ${
                    currentChannel === channel
                      ? 'bg-primary/10 text-primary font-semibold shadow-xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                      currentChannel === channel
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-muted/80 text-muted-foreground group-hover:text-foreground'
                    }`}>
                      <Folder className="w-3.5 h-3.5" />
                    </div>
                    <span className="truncate">{getChannelDisplayName(channel)}</span>
                  </div>
                  <div
                    onClick={(e) => {
                      e.stopPropagation()
                      handleContextMenu(e, channel)
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-opacity"
                  >
                    <MoreVertical className="w-3 h-3" />
                  </div>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* 右键操作浮层 */}
        {showContextMenu && (
          <div
            className="fixed bg-popover/95 backdrop-blur-md border border-border/80 rounded-xl shadow-xl py-1.5 z-50 min-w-[120px]"
            style={{
              left: Math.min(contextMenuPosition.x, window.innerWidth - 130),
              top: Math.min(contextMenuPosition.y, window.innerHeight - 90)
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => startEditChannel(showContextMenu)}
              className="w-full px-3 py-1.5 text-left text-xs hover:bg-accent flex items-center space-x-2 text-foreground"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>重命名</span>
            </button>
            {showContextMenu !== 'default' && (
              <button
                onClick={() => deleteChannel(showContextMenu)}
                className="w-full px-3 py-1.5 text-left text-xs hover:bg-destructive/10 text-destructive flex items-center space-x-2"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>删除频道</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 底部功能栏 */}
      <div className="p-3 border-t border-border/70 bg-card/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1">
            <button
              onClick={toggleTheme}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title={theme === 'light' ? '切换深色模式' : '切换浅色模式'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            
            <button
              onClick={onSettingsClick}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="后台安全设置"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
          
          <button
            onClick={handleCheckUpdate}
            disabled={checkingUpdate}
            className="flex items-center space-x-1 text-[11px] font-mono text-muted-foreground hover:text-foreground px-2 py-1 rounded-md hover:bg-muted transition-colors"
            title="检查版本更新"
          >
            {checkingUpdate && <RefreshCw className="w-3 h-3 animate-spin" />}
            <span>{version}</span>
          </button>
        </div>
      </div>

      {/* 更新弹窗 */}
      {showUpdateModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowUpdateModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl"
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">系统更新状态</h3>
              <button onClick={() => setShowUpdateModal(false)} className="p-1 rounded-lg hover:bg-muted">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-2 text-center text-xs space-y-2">
              <p className="text-muted-foreground">当前运行版本: <span className="font-mono font-medium text-foreground">{version}</span></p>
              {updateInfo?.has_update ? (
                <div className="p-3 bg-primary/10 rounded-xl border border-primary/20 text-primary">
                  <p className="font-semibold mb-1">发现新版本: {updateInfo.latest_version}</p>
                  <p className="text-[11px]">{updateInfo.release_name}</p>
                </div>
              ) : (
                <div className="p-3 bg-muted/40 rounded-xl border border-border/60 text-muted-foreground">
                  已是最新版本，运行稳定。
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3">
              <button
                onClick={() => setShowUpdateModal(false)}
                className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium"
              >
                好的
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Sidebar