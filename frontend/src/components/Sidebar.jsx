import React, { useState, useEffect, useCallback } from 'react'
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
  ExternalLink,
  RefreshCw
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { ThemeStylePopoverButton } from './ThemeStyleSwitcher'
import { useTheme } from '../contexts/ThemeContext'
import { useSocket } from '../contexts/SocketContext'
import toast from 'react-hot-toast'
import { channelAPI, systemAPI } from '../utils/api'

const Sidebar = ({ isMobile = false, onClose, onSettingsClick }) => {
  const { theme, toggleTheme } = useTheme()
  const { socket, connected, currentChannel, joinChannel } = useSocket()

  const [channels, setChannels] = useState(['default'])
  const [serverPort, setServerPort] = useState(() => window.location.port || '7070')

  const loadGlobalChannels = useCallback(async () => {
    try {
      const response = await channelAPI.getChannels()
      return response.channels || response.data?.channels || ['default']
    } catch (error) {
      console.error('获取全局频道失败:', error)
      toast.error('获取频道列表失败')
      return ['default']
    }
  }, [])

  useEffect(() => {
    loadGlobalChannels().then(setChannels)
  }, [loadGlobalChannels])

  // 实时同步其他设备的频道创建/重命名/删除
  useEffect(() => {
    if (!socket) return
    const handleChannelsUpdated = async (payload) => {
      const updated = await loadGlobalChannels()
      setChannels(updated)
      if (payload?.action === 'renamed' && payload.old_name === currentChannel && payload.new_name) {
        joinChannel(payload.new_name)
      } else if (payload?.action === 'deleted' && payload.channel === currentChannel) {
        joinChannel('default')
      }
    }
    socket.on('channels_updated', handleChannelsUpdated)
    return () => socket.off('channels_updated', handleChannelsUpdated)
  }, [socket, currentChannel, joinChannel, loadGlobalChannels])

  const [editingChannel, setEditingChannel] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [showContextMenu, setShowContextMenu] = useState(null)
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 })
  const [showAddInput, setShowAddInput] = useState(false)
  const [newChannelName, setNewChannelName] = useState('')
  const [deleteChannelConfirm, setDeleteChannelConfirm] = useState(null)

  const getChannelDisplayName = (channel) => {
    return channel === 'default' ? '默认共享' : channel
  }

  const handleChannelChange = (channel) => {
    joinChannel(channel)
    if (isMobile && onClose) {
      onClose()
    }
  }

  const cancelAddChannel = () => {
    setShowAddInput(false)
    setNewChannelName('')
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
      toast.error(error?.error || '创建频道失败')
    }
  }

  const startEditChannel = (channel) => {
    if (channel === 'default') return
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
        toast.error(error?.error || '重命名频道失败')
      }
    }
    setEditingChannel(null)
    setEditingName('')
  }

  const cancelEditChannel = () => {
    setEditingChannel(null)
    setEditingName('')
  }

  const confirmDeleteChannel = async () => {
    const channel = deleteChannelConfirm
    if (!channel || channel === 'default') {
      setDeleteChannelConfirm(null)
      return
    }

    try {
      await channelAPI.deleteChannel(channel)
      const updatedChannels = await loadGlobalChannels()
      setChannels(updatedChannels)

      if (currentChannel === channel) {
        joinChannel('default')
      }

      toast.success(`频道 "${getChannelDisplayName(channel)}" 已删除`)
    } catch (error) {
      toast.error(error?.error || '删除频道失败')
    } finally {
      setDeleteChannelConfirm(null)
    }
  }

  const handleContextMenu = (e, channel) => {
    if (channel === 'default') return
    e.preventDefault()
    setShowContextMenu(channel)
    setContextMenuPosition({ x: e.clientX, y: e.clientY })
  }

  const handleClickOutside = () => {
    setShowContextMenu(null)
    setShowAddInput(false)
  }

  const [version, setVersion] = useState('v1.0.0')
  const [updateInfo, setUpdateInfo] = useState(null)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [showUpdateModal, setShowUpdateModal] = useState(false)

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [verData, sysData] = await Promise.all([
          systemAPI.getVersion().catch(() => null),
          systemAPI.getInfo().catch(() => null),
        ])
        if (verData?.version) setVersion(verData.version)
        if (!window.location.port && sysData?.port) {
          setServerPort(String(sysData.port))
        }
      } catch {
        setVersion('v1.0.0')
      }
    }
    fetchMeta()
  }, [])

  // ESC 关闭弹窗与右键菜单
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowContextMenu(null)
        setShowUpdateModal(false)
        setDeleteChannelConfirm(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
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

  const displayPortLabel = window.location.port
    ? `${window.location.port} PORT`
    : window.location.protocol === 'https:'
      ? 'HTTPS'
      : `${serverPort} PORT`

  return (
    <div className={`bg-card/70 backdrop-blur-xl border-r border-border/70 flex flex-col ${isMobile ? 'w-72 max-w-[85vw] h-full' : 'w-64 h-full'}`}>
      {/* 头部品牌 */}
      <div className="p-4 border-b border-border/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0">
              <BrandLogo className="w-8 h-8" />
            </div>
            <div>
              <h1 className="font-bold text-sm text-foreground tracking-tight flex items-center gap-1.5">
                <span>LanShare</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/10 text-primary font-normal">LAN</span>
              </h1>
              <p className="text-[11px] text-muted-foreground">局域网千兆无损互传</p>
            </div>
          </div>

          {isMobile && onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
              aria-label="关闭侧边栏"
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
        <span className="text-[10px] font-mono text-muted-foreground/80">{displayPortLabel}</span>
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
          <div className="mb-2 p-2 bg-card border border-primary/40 rounded-xl shadow-sm" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder="输入频道名称..."
              maxLength={50}
              className="w-full px-2 py-1 text-xs bg-muted/40 border border-border rounded-lg outline-none focus:ring-1 focus:ring-primary text-foreground"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) handleAddChannel()
                else if (e.key === 'Escape') cancelAddChannel()
              }}
            />
            <div className="flex justify-end space-x-1 mt-2">
              <button
                onClick={cancelAddChannel}
                className="p-1 rounded text-muted-foreground hover:text-foreground"
                title="取消"
              >
                <XCircle className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleAddChannel}
                className="p-1 rounded bg-primary text-primary-foreground"
                title="创建"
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
                <div className="flex items-center space-x-1.5 p-1.5 bg-muted/40 rounded-xl border border-primary" onClick={(e) => e.stopPropagation()}>
                  <Folder className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0 ml-1" />
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    maxLength={50}
                    className="flex-1 text-xs bg-transparent border-none outline-none text-foreground min-w-0"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) saveEditChannel()
                      else if (e.key === 'Escape') cancelEditChannel()
                    }}
                  />
                  <button onClick={cancelEditChannel} className="p-1 text-muted-foreground hover:text-foreground" title="取消">
                    <X className="w-3 h-3" />
                  </button>
                  <button onClick={saveEditChannel} className="p-1 text-primary" title="保存">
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
                  {channel !== 'default' && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation()
                        handleContextMenu(e, channel)
                      }}
                      className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-opacity"
                      title="频道操作"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </div>
                  )}
                </button>
              )}
            </div>
          ))}
        </div>

        {/* 右键/更多操作浮层 */}
        {showContextMenu && showContextMenu !== 'default' && (
          <div
            className="fixed bg-popover/95 backdrop-blur-md border border-border/80 rounded-xl shadow-xl py-1.5 z-50 min-w-[128px]"
            style={{
              left: Math.min(contextMenuPosition.x, window.innerWidth - 140),
              top: Math.min(contextMenuPosition.y, window.innerHeight - 96)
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
            <button
              onClick={() => {
                setDeleteChannelConfirm(showContextMenu)
                setShowContextMenu(null)
              }}
              className="w-full px-3 py-1.5 text-left text-xs hover:bg-destructive/10 text-destructive flex items-center space-x-2"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>删除频道</span>
            </button>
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

            <ThemeStylePopoverButton align="top-left" />

            <button
              onClick={() => {
                onSettingsClick && onSettingsClick()
                if (isMobile && onClose) onClose()
              }}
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

      {/* 删除频道确认弹窗 */}
      {deleteChannelConfirm && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setDeleteChannelConfirm(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl"
          >
            <h3 className="text-base font-semibold text-foreground mb-2">
              确认删除频道「{getChannelDisplayName(deleteChannelConfirm)}」？
            </h3>
            <p className="text-xs text-muted-foreground mb-5 leading-relaxed">
              该频道下的所有共享文件与留言将一并移除且不可恢复。
            </p>
            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setDeleteChannelConfirm(null)}
                className="px-4 py-2 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors"
              >
                取消
              </button>
              <button
                onClick={confirmDeleteChannel}
                className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground text-xs font-medium hover:bg-destructive/90 transition-colors"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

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
              <h3 className="text-sm font-semibold text-foreground">系统更新状态</h3>
              <button onClick={() => setShowUpdateModal(false)} className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-2 text-center text-xs space-y-2.5">
              <p className="text-muted-foreground">当前运行版本: <span className="font-mono font-medium text-foreground">{version}</span></p>
              {updateInfo?.has_update ? (
                <div className="p-3 bg-primary/10 rounded-xl border border-primary/20 text-primary space-y-1">
                  <p className="font-semibold">发现新版本: {updateInfo.latest_version}</p>
                  <p className="text-[11px]">{updateInfo.release_name}</p>
                  {updateInfo.download_url && (
                    <a
                      href={updateInfo.download_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] underline mt-1"
                    >
                      <span>查看发布页</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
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
                className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90"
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