import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { fileAPI, messageAPI, channelAPI, systemAPI, withAuthToken } from '../utils/api'
import { copyToClipboard } from '../utils'
import { useSocket } from '../contexts/SocketContext'
import toast from 'react-hot-toast'

const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024 * 1024 // 5 GB 视觉配额参考

const formatCompactTTL = (file) => {
  if (!file || file.is_expired) return '过期'
  const text = String(file.remaining_text || '')
  const dayMatch = text.match(/(\d+)\s*天/)
  if (dayMatch) return `${dayMatch[1]}d`
  const hourMatch = text.match(/(\d+)\s*小时/)
  if (hourMatch) return `${hourMatch[1]}h`
  const minMatch = text.match(/(\d+)\s*分/)
  if (minMatch) return `${minMatch[1]}m`
  if (Date.now() - (file.upload_time || 0) < 3600 * 1000) return '新'
  return '15d'
}

export const getCompactTTL = formatCompactTTL

export const useLanShareWorkspace = ({ pausePaste = false } = {}) => {
  const { socket, connected, onlineUsers, currentChannel, joinChannel } = useSocket()

  // 频道
  const [channels, setChannels] = useState(['default'])
  const loadChannels = useCallback(async () => {
    try {
      const res = await channelAPI.getChannels()
      const list = res.channels || res.data?.channels || ['default']
      setChannels(list)
      return list
    } catch (error) {
      console.error('获取频道失败:', error)
      return ['default']
    }
  }, [])

  useEffect(() => {
    loadChannels()
  }, [loadChannels])

  useEffect(() => {
    if (!socket) return
    const handleChannelsUpdated = async (payload) => {
      await loadChannels()
      if (payload?.action === 'renamed' && payload.old_name === currentChannel && payload.new_name) {
        joinChannel(payload.new_name)
      } else if (payload?.action === 'deleted' && payload.channel === currentChannel) {
        joinChannel('default')
      }
    }
    socket.on('channels_updated', handleChannelsUpdated)
    return () => socket.off('channels_updated', handleChannelsUpdated)
  }, [socket, currentChannel, joinChannel, loadChannels])

  const createChannel = useCallback(async (rawName) => {
    const name = (rawName || '').trim()
    if (!name) {
      toast.error('频道名称不能为空')
      return false
    }
    if (channels.includes(name)) {
      toast.error('频道已存在')
      return false
    }
    try {
      await channelAPI.createChannel(name)
      await loadChannels()
      joinChannel(name)
      toast.success(`频道 "${name}" 已创建`)
      return true
    } catch (error) {
      toast.error(error?.error || '创建频道失败')
      return false
    }
  }, [channels, loadChannels, joinChannel])

  const renameChannel = useCallback(async (oldName, rawNewName) => {
    const newName = (rawNewName || '').trim()
    if (!newName || oldName === 'default' || newName === oldName) return false
    if (channels.includes(newName)) {
      toast.error('频道名称已存在')
      return false
    }
    try {
      await channelAPI.renameChannel(oldName, newName)
      await loadChannels()
      if (currentChannel === oldName) joinChannel(newName)
      toast.success(`频道已重命名为 "${newName}"`)
      return true
    } catch (error) {
      toast.error(error?.error || '重命名失败')
      return false
    }
  }, [channels, loadChannels, currentChannel, joinChannel])

  const deleteChannel = useCallback(async (channelName) => {
    if (!channelName || channelName === 'default') return false
    try {
      await channelAPI.deleteChannel(channelName)
      await loadChannels()
      if (currentChannel === channelName) joinChannel('default')
      toast.success(`频道 "${channelName}" 已删除`)
      return true
    } catch (error) {
      toast.error(error?.error || '删除频道失败')
      return false
    }
  }, [loadChannels, currentChannel, joinChannel])

  // 发送者昵称
  const [senderName, setSenderName] = useState(() => {
    try {
      return localStorage.getItem('senderName') || '匿名用户'
    } catch {
      return '匿名用户'
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('senderName', senderName)
    } catch {
      // ignore
    }
  }, [senderName])

  // 文件与留言
  const [files, setFiles] = useState([])
  const [messages, setMessages] = useState([])
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [uploadState, setUploadState] = useState({
    uploading: false,
    filename: '',
    percent: 0,
    completedCount: 0,
    totalCount: 0
  })
  const abortRef = useRef(null)

  const loadFiles = useCallback(async () => {
    try {
      setLoadingFiles(true)
      const res = await fileAPI.getFiles(currentChannel)
      setFiles(res.files || [])
    } catch (error) {
      console.error('加载文件失败:', error)
    } finally {
      setLoadingFiles(false)
    }
  }, [currentChannel])

  const loadMessages = useCallback(async () => {
    try {
      const res = await messageAPI.getMessages(currentChannel)
      setMessages(res.messages || [])
    } catch (error) {
      console.error('加载消息失败:', error)
    }
  }, [currentChannel])

  useEffect(() => {
    loadFiles()
    loadMessages()
  }, [loadFiles, loadMessages])

  useEffect(() => {
    if (!socket) return
    const onUploaded = (data) => {
      setFiles((prev) => (prev.some((f) => f.id === data.id) ? prev : [data, ...prev]))
    }
    const onDeleted = (data) => {
      setFiles((prev) => prev.filter((f) => f.id !== data.file_id))
    }
    const onExtended = () => {
      loadFiles()
    }
    const onNewMessage = (data) => {
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]))
    }
    const onMessageDeleted = (data) => {
      setMessages((prev) => prev.filter((m) => m.id !== data.message_id))
    }

    socket.on('file_uploaded', onUploaded)
    socket.on('file_deleted', onDeleted)
    socket.on('file_expiry_extended', onExtended)
    socket.on('new_message', onNewMessage)
    socket.on('message_deleted', onMessageDeleted)

    return () => {
      socket.off('file_uploaded', onUploaded)
      socket.off('file_deleted', onDeleted)
      socket.off('file_expiry_extended', onExtended)
      socket.off('new_message', onNewMessage)
      socket.off('message_deleted', onMessageDeleted)
    }
  }, [socket, loadFiles])

  const cancelUpload = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
      toast('已取消上传')
    }
  }, [])

  const uploadFiles = useCallback(async (fileInput) => {
    const list = Array.from(fileInput || []).filter(Boolean)
    if (!list.length) return false
    if (uploadState.uploading) {
      toast.error('当前正在上传，请稍候')
      return false
    }

    const totalBytes = list.reduce((sum, f) => sum + (f.size || 0), 0)
    const uploader = (localStorage.getItem('senderName') || '').trim() || senderName || '匿名用户'
    const controller = new AbortController()
    abortRef.current = controller

    setUploadState({
      uploading: true,
      filename: list[0].name,
      percent: 0,
      completedCount: 0,
      totalCount: list.length
    })

    let completedBytes = 0
    let ok = 0
    let cancelled = false

    for (let i = 0; i < list.length; i++) {
      if (controller.signal.aborted) {
        cancelled = true
        break
      }
      const file = list[i]
      try {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('channel', currentChannel || 'default')
        fd.append('uploader_name', uploader)

        await fileAPI.uploadFile(
          fd,
          ({ loaded, total, percent }) => {
            const loadedSoFar = completedBytes + Math.min(loaded, file.size || total)
            const overall = totalBytes > 0 ? Math.min(100, Math.round((loadedSoFar * 100) / totalBytes)) : percent
            setUploadState({
              uploading: true,
              filename: file.name,
              percent: overall,
              completedCount: i,
              totalCount: list.length
            })
          },
          controller.signal
        )
        completedBytes += file.size || 0
        ok++
      } catch (err) {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED' || controller.signal.aborted) {
          cancelled = true
          break
        }
        toast.error(`${file.name} 上传失败`)
      }
    }

    abortRef.current = null
    setUploadState({ uploading: false, filename: '', percent: 0, completedCount: 0, totalCount: 0 })

    if (!cancelled && ok > 0) {
      await loadFiles()
      toast.success(ok === 1 ? `${list[0].name} 上传完成` : `已上传 ${ok} 个文件`)
      return true
    }
    if (ok > 0) await loadFiles()
    return ok > 0
  }, [uploadState.uploading, currentChannel, senderName, loadFiles])

  const downloadFile = useCallback((file) => {
    if (!file) return
    const url = file.is_chat_file
      ? withAuthToken(`/api/messages/${file.id}/file/download`)
      : fileAPI.downloadFile(file.id)
    const link = document.createElement('a')
    link.href = url
    link.download = file.filename || file.file_name || 'download'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success(`开始下载 ${file.filename || file.file_name || '文件'}`)
  }, [])

  const deleteFile = useCallback(async (fileId) => {
    try {
      await fileAPI.deleteFile(fileId)
      toast.success('文件已删除')
      await loadFiles()
      return true
    } catch {
      toast.error('删除失败')
      return false
    }
  }, [loadFiles])

  const extendFileExpiry = useCallback(async (fileId, days = 15) => {
    try {
      const res = await fileAPI.extendExpiry(fileId, days)
      toast.success(res.message || `已延长 ${days} 天`)
      await loadFiles()
      return true
    } catch (err) {
      toast.error(err?.error || '延长失败')
      return false
    }
  }, [loadFiles])

  const sendMessage = useCallback(async (content) => {
    const trimmed = (content || '').trim()
    if (!trimmed) return false
    try {
      await messageAPI.sendMessage({
        content: trimmed,
        channel: currentChannel || 'default',
        sender_name: senderName || '匿名用户',
        message_type: 'text'
      })
      await loadMessages()
      return true
    } catch {
      toast.error('发送失败')
      return false
    }
  }, [currentChannel, senderName, loadMessages])

  const sendFileMessage = useCallback(async (file, caption = '') => {
    if (!file) return false
    const fd = new FormData()
    fd.append('file', file)
    fd.append('channel', currentChannel || 'default')
    fd.append('sender_name', senderName || '匿名用户')
    fd.append('message_content', caption.trim() || `发送了文件: ${file.name}`)
    setUploadState({ uploading: true, filename: file.name, percent: 0, completedCount: 0, totalCount: 1 })
    try {
      await messageAPI.sendFileMessage(fd, ({ percent }) => {
        setUploadState({ uploading: true, filename: file.name, percent, completedCount: 0, totalCount: 1 })
      })
      await loadMessages()
      toast.success('附件已发送')
      return true
    } catch {
      toast.error('发送附件失败')
      return false
    } finally {
      setUploadState({ uploading: false, filename: '', percent: 0, completedCount: 0, totalCount: 0 })
    }
  }, [currentChannel, senderName, loadMessages])

  const deleteMessage = useCallback(async (messageId) => {
    try {
      await messageAPI.deleteMessage(messageId)
      toast.success('已删除留言')
      await loadMessages()
      return true
    } catch {
      toast.error('删除失败')
      return false
    }
  }, [loadMessages])

  // 本地剪贴板暂存（与 FileList 兼容同一 localStorage 结构）
  const [allPastedMessages, setAllPastedMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('pastedMessages')
      const parsed = saved ? JSON.parse(saved) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem('pastedMessages', JSON.stringify(allPastedMessages))
    } catch {
      // ignore
    }
  }, [allPastedMessages])

  const pastedMessages = useMemo(
    () => allPastedMessages.filter((m) => !m.channel || m.channel === currentChannel),
    [allPastedMessages, currentChannel]
  )

  const latestClip = pastedMessages[0] || null

  const saveClipText = useCallback((text) => {
    const trimmed = (text || '').trim()
    if (!trimmed) return null
    const entry = {
      id: `paste-text-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      content: trimmed,
      sender_name: senderName || '匿名用户',
      send_time: Date.now(),
      channel: currentChannel || 'default',
      message_type: 'paste'
    }
    setAllPastedMessages((prev) => [entry, ...(Array.isArray(prev) ? prev : [])])
    return entry
  }, [senderName, currentChannel])

  const deleteClip = useCallback((clipId) => {
    setAllPastedMessages((prev) => prev.filter((m) => m.id !== clipId))
  }, [])

  const copyText = useCallback(async (text, label = '已复制到剪贴板') => {
    if (!text) return false
    try {
      await copyToClipboard(text)
      toast.success(label)
      return true
    } catch {
      toast.error('复制失败')
      return false
    }
  }, [])

  const syncClipToChat = useCallback(async (text) => {
    const trimmed = (text || '').trim()
    if (!trimmed) return false
    const ok = await sendMessage(trimmed)
    if (ok) toast.success('已同步至即时留言')
    return ok
  }, [sendMessage])

  // 全局 Ctrl+V 监听
  useEffect(() => {
    const onGlobalPaste = async (e) => {
      if (pausePaste) return
      const target = e.target
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }
      const items = e?.clipboardData?.items
      if (items && items.length > 0) {
        const pastedFiles = []
        for (let i = 0; i < items.length; i++) {
          if (items[i]?.kind === 'file') {
            const f = items[i].getAsFile()
            if (f) pastedFiles.push(f)
          }
        }
        if (pastedFiles.length > 0) {
          e.preventDefault()
          await uploadFiles(pastedFiles)
          return
        }
      }
      const text = e?.clipboardData?.getData('text/plain')
      if (text && text.trim()) {
        e.preventDefault()
        saveClipText(text)
        toast.success('已暂存至剪贴板')
      }
    }
    window.addEventListener('paste', onGlobalPaste)
    return () => window.removeEventListener('paste', onGlobalPaste)
  }, [pausePaste, uploadFiles, saveClipText])

  // 网络节点、二维码与版本信息
  const [availableIPs, setAvailableIPs] = useState([])
  const [selectedIP, setSelectedIP] = useState('')
  const [currentQRCode, setCurrentQRCode] = useState('')
  const [currentURL, setCurrentURL] = useState(() => (typeof window !== 'undefined' ? window.location.origin : ''))
  const [serverPort, setServerPort] = useState(() => (typeof window !== 'undefined' ? window.location.port || '7070' : '7070'))
  const [networkLoading, setNetworkLoading] = useState(false)
  const [version, setVersion] = useState('v1.3.5')

  const generateQRCodeForIP = useCallback(async (ip, port = 7070) => {
    if (!ip) return ''
    let formattedUrl = ''
    try {
      const browserHost = (window.location?.hostname || '').replace(/^\[|\]$/g, '')
      if (ip.startsWith('http://') || ip.startsWith('https://')) {
        formattedUrl = ip
      } else if (ip === browserHost) {
        formattedUrl = window.location.origin
      } else {
        const effectivePort = window.location.port || port
        const portSuffix = effectivePort ? `:${effectivePort}` : ''
        formattedUrl =
          ip.includes(':') && !ip.startsWith('[')
            ? `${window.location.protocol}//[${ip}]${portSuffix}`
            : `${window.location.protocol}//${ip}${portSuffix}`
      }
      const res = await systemAPI.generateQRCode(ip, port, formattedUrl)
      const finalUrl = res.url || formattedUrl
      setCurrentQRCode(res.qr_code || '')
      setCurrentURL(finalUrl)
      return finalUrl
    } catch (error) {
      console.error('生成二维码失败:', error)
      return formattedUrl || ''
    }
  }, [])

  const refreshNetwork = useCallback(async () => {
    try {
      setNetworkLoading(true)
      const [info, verData] = await Promise.all([
        systemAPI.getInfo(),
        systemAPI.getVersion().catch(() => null)
      ])
      if (verData?.version) setVersion(verData.version)
      if (!window.location.port && info?.port) {
        setServerPort(String(info.port))
      }

      const ips = [...(info.available_ips || [])]
      const rawHost = window.location?.hostname || ''
      const currentHost = rawHost.startsWith('[') && rawHost.endsWith(']') ? rawHost.slice(1, -1) : rawHost
      const isLocal = ['localhost', '127.0.0.1', '::1'].includes(currentHost)
      if (!isLocal && currentHost && !ips.some((x) => x.ip === currentHost)) {
        const isIpv6 = currentHost.includes(':')
        ips.unshift({
          ip: currentHost,
          name: isIpv6 ? 'IPv6' : 'HTTPS / 直连',
          type: isIpv6 ? 'ipv6' : 'external'
        })
      }
      setAvailableIPs(ips)

      const nextIP = selectedIP || (!isLocal && currentHost) || info.recommended_ip || ips[0]?.ip || 'localhost'
      setSelectedIP(nextIP)
      await generateQRCodeForIP(nextIP, info.port || 7070)
    } catch (error) {
      console.error('刷新网络节点失败:', error)
    } finally {
      setNetworkLoading(false)
    }
  }, [selectedIP, generateQRCodeForIP])

  useEffect(() => {
    refreshNetwork()
  }, []) // 仅挂载时初始化拉取

  const selectIP = useCallback(async (ip, { copy = false } = {}) => {
    setSelectedIP(ip)
    const url = await generateQRCodeForIP(ip, serverPort)
    if (copy && url) {
      await copyText(url, `已切换并复制节点: ${ip}`)
    } else {
      toast.success(`已切换节点: ${ip}`)
    }
    return url
  }, [generateQRCodeForIP, serverPort, copyText])

  const checkUpdate = useCallback(async () => {
    try {
      return await systemAPI.checkUpdate()
    } catch {
      toast.error('检查更新失败')
      return null
    }
  }, [])

  // 聚合统计指标
  const metrics = useMemo(() => {
    const totalBytes = files.reduce((sum, f) => sum + (Number(f.file_size) || 0), 0)
    const mediaBytes = files
      .filter((f) => ['image', 'video', 'audio'].includes(f.file_type))
      .reduce((sum, f) => sum + (Number(f.file_size) || 0), 0)
    const docBytes = files
      .filter((f) => !['image', 'video', 'audio'].includes(f.file_type))
      .reduce((sum, f) => sum + (Number(f.file_size) || 0), 0)

    const mediaPct = totalBytes > 0 ? Math.max(1, Math.round((mediaBytes / totalBytes) * 100)) : 0
    const docPct = totalBytes > 0 ? Math.max(0, 100 - mediaPct) : 0
    const storagePercent = totalBytes > 0 ? Math.min(100, Math.max(1, Math.round((totalBytes / STORAGE_QUOTA_BYTES) * 100))) : 0

    return {
      onlineCount: connected ? Math.max(1, onlineUsers) : 0,
      totalBytes,
      storagePercent,
      mediaPct,
      docPct,
      docBytes
    }
  }, [files, connected, onlineUsers])

  return {
    channels,
    currentChannel,
    joinChannel,
    createChannel,
    renameChannel,
    deleteChannel,
    files,
    loadingFiles,
    loadFiles,
    uploadFiles,
    uploadState,
    cancelUpload,
    downloadFile,
    deleteFile,
    extendFileExpiry,
    messages,
    loadMessages,
    sendMessage,
    sendFileMessage,
    deleteMessage,
    senderName,
    setSenderName,
    pastedMessages,
    latestClip,
    copyText,
    syncClipToChat,
    saveClipText,
    deleteClip,
    availableIPs,
    selectedIP,
    selectIP,
    currentURL,
    currentQRCode,
    serverPort,
    networkLoading,
    refreshNetwork,
    version,
    checkUpdate,
    connected,
    ...metrics
  }
}
