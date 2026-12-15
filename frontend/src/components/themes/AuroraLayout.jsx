import React, { useState, useRef, useMemo } from 'react'
import { useDropzone } from 'react-dropzone'
import {
  Eye,
  Download,
  Trash2,
  Copy,
  Send,
  ArrowUp,
  ArrowRight,
  Paperclip,
  Shield,
  QrCode,
  Upload,
  Plus,
  RefreshCw,
  Search,
  Menu,
  X,
  Folder,
  MessageSquare,
  CalendarPlus,
  LayoutGrid,
  List,
  Edit3
} from 'lucide-react'
import BrandLogo from '../BrandLogo'
import { ThemeStylePopoverButton } from '../ThemeStyleSwitcher'
import NewFilePreview from '../NewFilePreview'
import { withAuthToken } from '../../utils/api'
import { formatFileSize, formatTime } from '../../utils'
import { useLanShareWorkspace, getCompactTTL } from '../../hooks/useLanShareWorkspace'
import {
  FileVisualBadge,
  renderMessageLinks,
  getCompactNodeLabel,
  QrNodeModal,
  ClipboardModal,
  ExtendExpiryModal,
  ChannelModal,
  ConfirmDeleteModal
} from './ThemeShared'

const PREVIEWABLE_TYPES = new Set(['image', 'video', 'audio', 'pdf', 'text'])

const formatClockHHMM = (ts) => {
  if (!ts) return '--:--'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return '--:--'
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const getNodeDotClass = (type) => {
  if (type === 'ipv6') return 'bg-purple-400 shadow-[0_0_8px_#a855f7]'
  if (type === 'external') return 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
  return 'bg-blue-400 shadow-[0_0_8px_#3b82f6]'
}

const AuroraLayout = ({ onSettingsClick }) => {
  const [activeTab, setActiveTab] = useState('files')
  const [listMode, setListMode] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [chatInput, setChatInput] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)

  // 弹窗状态
  const [previewFile, setPreviewFile] = useState(null)
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const [clipModalOpen, setClipModalOpen] = useState(false)
  const [extendFileId, setExtendFileId] = useState(null)
  const [channelModal, setChannelModal] = useState({ open: false, mode: 'create', target: '' })
  const [deleteTarget, setDeleteTarget] = useState(null)

  const fileInputRef = useRef(null)
  const chatAttachRef = useRef(null)
  const chatScrollRef = useRef(null)

  const ws = useLanShareWorkspace({
    pausePaste: Boolean(
      previewFile || qrModalOpen || clipModalOpen || extendFileId || channelModal.open || deleteTarget
    )
  })

  const {
    channels,
    currentChannel,
    joinChannel,
    createChannel,
    renameChannel,
    deleteChannel,
    files,
    loadingFiles,
    uploadFiles,
    uploadState,
    cancelUpload,
    downloadFile,
    deleteFile,
    extendFileExpiry,
    messages,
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
    refreshNetwork,
    networkLoading,
    version,
    connected,
    onlineCount,
    totalBytes,
    storagePercent
  } = ws

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: true,
    noClick: true,
    noKeyboard: true,
    disabled: uploadState.uploading,
    onDrop: (accepted) => {
      if (accepted?.length) uploadFiles(accepted)
    }
  })

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return files
    return files.filter(
      (f) =>
        (f.filename || '').toLowerCase().includes(q) ||
        (f.uploader_name || '').toLowerCase().includes(q)
    )
  }, [files, searchQuery])

  const currentChannelLabel = currentChannel === 'default' ? '默认共享' : currentChannel
  const totalFormatted = formatFileSize(totalBytes)
  const latestNodeText = (selectedIP || currentURL || '').replace(/^https?:\/\//, '')
  const clipSnippet = latestClip?.content || currentURL || 'Ctrl+V 粘贴文本或截图，自动暂存至此'
  const latestMessage = messages.length > 0 ? messages[messages.length - 1] : null

  const clampedStoragePct = Math.max(0, Math.min(100, storagePercent || 0))
  const ringDash = ((clampedStoragePct / 100) * 106.8).toFixed(1)

  const handleDockSubmit = async (e) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    const ok = await sendMessage(chatInput)
    if (ok) {
      setChatInput('')
      if (activeTab !== 'chat') setActiveTab('chat')
      setTimeout(() => {
        if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
        }
      }, 40)
    }
  }

  const handleChatAttachment = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    await sendFileMessage(f, chatInput)
    setChatInput('')
    if (activeTab !== 'chat') setActiveTab('chat')
  }

  const openChatAttachmentPreview = (msg) => {
    if (!msg) return
    setPreviewFile({
      id: msg.id,
      filename: msg.file_name || '附件',
      file_size: msg.file_size,
      file_type: msg.file_type,
      is_chat_file: true
    })
  }

  const renderModals = () => (
    <>
      {previewFile && (
        <NewFilePreview
          file={previewFile}
          isOpen={Boolean(previewFile)}
          onClose={() => setPreviewFile(null)}
        />
      )}

      <QrNodeModal
        open={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        variant="aurora"
        availableIPs={availableIPs}
        selectedIP={selectedIP}
        selectIP={selectIP}
        currentQRCode={currentQRCode}
        currentURL={currentURL}
        onCopyUrl={(url) => copyText(url, '访问链接已复制')}
      />

      <ClipboardModal
        open={clipModalOpen}
        onClose={() => setClipModalOpen(false)}
        variant="aurora"
        pastedMessages={pastedMessages}
        onSaveClip={saveClipText}
        onCopy={(txt) => copyText(txt)}
        onSyncChat={(txt) => syncClipToChat(txt)}
        onDeleteClip={deleteClip}
      />

      <ExtendExpiryModal
        fileId={extendFileId}
        onClose={() => setExtendFileId(null)}
        onConfirm={extendFileExpiry}
        variant="aurora"
      />

      <ChannelModal
        open={channelModal.open}
        onClose={() => setChannelModal({ open: false, mode: 'create', target: '' })}
        mode={channelModal.mode}
        initialValue={channelModal.mode === 'rename' ? channelModal.target : ''}
        onSubmit={(name) =>
          channelModal.mode === 'rename'
            ? renameChannel(channelModal.target, name)
            : createChannel(name)
        }
        variant="aurora"
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={deleteTarget?.title || '确认删除'}
        desc={deleteTarget?.desc || '删除后无法恢复'}
        onConfirm={async () => {
          if (deleteTarget?.type === 'file') await deleteFile(deleteTarget.id)
          else if (deleteTarget?.type === 'message') await deleteMessage(deleteTarget.id)
          else if (deleteTarget?.type === 'channel') await deleteChannel(deleteTarget.name)
        }}
        variant="aurora"
      />
    </>
  )

  return (
    <div className="ls-aurora w-full flex overflow-hidden select-none">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) uploadFiles(e.target.files)
          e.target.value = ''
        }}
      />
      <input ref={chatAttachRef} type="file" hidden onChange={handleChatAttachment} />

      {/* ==================== 桌面端 (>= lg) ==================== */}
      <div className="hidden lg:flex w-full h-full overflow-hidden">
        {/* 最左侧 60px 纯图标导航轨 */}
        <aside className="w-[60px] flex-shrink-0 bg-[#0d0f16]/95 border-r border-white/[0.08] flex flex-col items-center py-4 gap-3.5 z-20">
          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className="ls-aurora-jewel-sm w-[38px] h-[38px] rounded-[12px] flex items-center justify-center transition-transform hover:scale-105"
            data-tip-right="LanShare 工作台"
            aria-label="LanShare"
          >
            <BrandLogo variant="aurora" className="w-6 h-6" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-9 h-9 rounded-full bg-gradient-to-br from-[#3b82f6] to-[#6366f1] text-white flex items-center justify-center shadow-[0_0_18px_rgba(59,130,246,0.45)] hover:scale-105 transition-transform"
            data-tip-right="上传文件"
            aria-label="上传文件"
          >
            <Plus className="w-4 h-4" />
          </button>

          <nav className="flex flex-col items-center gap-2 w-full mt-1">
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`w-[38px] h-[38px] rounded-[11px] flex items-center justify-center transition-colors ${
                activeTab === 'files'
                  ? 'bg-blue-500/20 text-[#93c5fd] shadow-[inset_0_0_0_1px_rgba(59,130,246,0.38)]'
                  : 'text-[#646c80] hover:bg-white/[0.06] hover:text-[#f3f5fa]'
              }`}
              data-tip-right="文件传输"
              aria-label="文件传输"
            >
              <Folder className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`relative w-[38px] h-[38px] rounded-[11px] flex items-center justify-center transition-colors ${
                activeTab === 'chat'
                  ? 'bg-blue-500/20 text-[#93c5fd] shadow-[inset_0_0_0_1px_rgba(59,130,246,0.38)]'
                  : 'text-[#646c80] hover:bg-white/[0.06] hover:text-[#f3f5fa]'
              }`}
              data-tip-right="即时留言"
              aria-label="即时留言"
            >
              <MessageSquare className="w-[18px] h-[18px]" />
              {messages.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#fde047]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="w-[38px] h-[38px] rounded-[11px] flex items-center justify-center text-[#646c80] hover:bg-white/[0.06] hover:text-[#f3f5fa] transition-colors"
              data-tip-right="扫码直连"
              aria-label="扫码直连"
            >
              <QrCode className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setClipModalOpen(true)}
              className="w-[38px] h-[38px] rounded-[11px] flex items-center justify-center text-[#646c80] hover:bg-white/[0.06] hover:text-[#f3f5fa] transition-colors"
              data-tip-right="剪贴板"
              aria-label="剪贴板"
            >
              <Copy className="w-[18px] h-[18px]" />
            </button>
          </nav>

          <div className="mt-auto flex flex-col items-center gap-2">
            <ThemeStylePopoverButton
              variant="aurora"
              align="right-bottom"
              tip="切换界面"
              className="w-[38px] h-[38px] rounded-[11px] flex items-center justify-center text-[#949db3] hover:bg-white/[0.08] hover:text-[#f3f5fa] transition-colors"
            />
            <button
              type="button"
              onClick={onSettingsClick}
              className="w-[38px] h-[38px] rounded-[11px] flex items-center justify-center text-[#949db3] hover:bg-white/[0.08] hover:text-[#f3f5fa] transition-colors"
              data-tip-right="安全设置"
              aria-label="安全设置"
            >
              <Shield className="w-[18px] h-[18px]" />
            </button>
          </div>
        </aside>

        {/* 次左侧 246px 频道与互联节点栏 */}
        <aside className="w-[246px] flex-shrink-0 bg-[#0f1119]/80 backdrop-blur-xl border-r border-white/[0.08] flex flex-col px-3.5 py-4 gap-3.5 min-h-0">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[14px] font-semibold tracking-tight text-[#f3f5fa]">共享频道</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-[#949db3]">
                {version ? version.replace(/^LanShare\s*/i, '') : 'v1.3.5'}
              </span>
            </div>
            <button
              type="button"
              onClick={refreshNetwork}
              className="w-7 h-7 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] flex items-center justify-center text-[#949db3] hover:text-white transition-colors"
              data-tip="刷新节点"
              aria-label="刷新节点"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${networkLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setChannelModal({ open: true, mode: 'create', target: '' })}
            className="w-full py-2 px-3 rounded-[11px] text-[12px] font-semibold text-[#f3f5fa] flex items-center justify-center gap-1.5 border border-white/[0.16] bg-gradient-to-r from-[#eab308]/15 via-[#6366f1]/22 to-[#3b82f6]/20 hover:border-blue-400/50 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>新建传输频道</span>
          </button>

          {/* 频道列表 */}
          <div className="space-y-1 max-h-[210px] overflow-y-auto ls-scroll pr-0.5">
            {channels.map((ch) => {
              const active = ch === currentChannel
              const label = ch === 'default' ? '默认共享' : ch
              return (
                <div
                  key={ch}
                  onClick={() => joinChannel(ch)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-[11px] text-[12.5px] cursor-pointer transition-all ${
                    active
                      ? 'ls-aurora-grad-pill'
                      : 'text-[#949db3] hover:bg-white/[0.05] hover:text-[#f3f5fa]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`font-mono text-[11px] ${active ? 'opacity-80' : 'opacity-50'}`}>#</span>
                    <span className="truncate">{label}</span>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    {ch !== 'default' && (
                      <div className="hidden group-hover:flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setChannelModal({ open: true, mode: 'rename', target: ch })
                          }}
                          className={`p-1 rounded ${active ? 'hover:bg-black/15 text-[#0b0d14]' : 'hover:bg-white/10 text-slate-300'}`}
                          title="重命名"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setDeleteTarget({
                              type: 'channel',
                              name: ch,
                              title: `删除频道「${ch}」`,
                              desc: '频道内文件和留言将被清理，确定继续吗？'
                            })
                          }}
                          className={`p-1 rounded ${active ? 'hover:bg-black/15 text-red-900' : 'hover:bg-red-500/20 text-red-300'}`}
                          title="删除"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    {active && (
                      <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded-full bg-black/20 text-[#0b0d14]">
                        {files.length}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* 互联节点 (单行紧凑列表) */}
          <div className="flex-1 min-h-0 flex flex-col pt-2 border-t border-white/[0.07]">
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[11px] font-medium text-[#646c80]">互联节点</span>
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="text-[11px] text-[#93c5fd] hover:underline"
              >
                扫码
              </button>
            </div>
            <div className="flex-1 overflow-y-auto ls-scroll space-y-1.5 pr-0.5">
              {availableIPs.map((item) => {
                const active = selectedIP === item.ip
                const { tag, value } = getCompactNodeLabel(item)
                return (
                  <button
                    key={item.ip}
                    type="button"
                    onClick={() => selectIP(item.ip, { copy: true })}
                    className={`w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-[10px] border transition-colors ${
                      active
                        ? 'bg-blue-500/[0.11] border-blue-500/50 text-[#f3f5fa]'
                        : 'bg-white/[0.025] border-white/[0.07] text-[#949db3] hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getNodeDotClass(item.type)}`} />
                      <span className="text-[10.5px] font-semibold flex-shrink-0 text-[#cbd5e1]">{tag}</span>
                      <span className="font-mono text-[11px] truncate text-[#949db3]">{value}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 底部归档空间胶囊 */}
          <div className="rounded-[15px] p-3 border border-white/[0.11] bg-gradient-to-br from-blue-500/[0.12] to-white/[0.02] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-[12.5px] font-semibold text-[#f3f5fa] truncate">{totalFormatted}</div>
              <div className="font-mono text-[10.5px] text-[#646c80] mt-0.5">{files.length} 个文件</div>
            </div>
            <svg width="40" height="40" viewBox="0 0 44 44" className="flex-shrink-0">
              <circle cx="22" cy="22" r="17" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
              <circle
                cx="22"
                cy="22"
                r="17"
                fill="none"
                stroke="#60a5fa"
                strokeWidth="4"
                strokeDasharray={`${ringDash} 107`}
                strokeLinecap="round"
                transform="rotate(-90 22 22)"
              />
              <text x="22" y="25" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#e2e8f0">
                {clampedStoragePct}%
              </text>
            </svg>
          </div>
        </aside>

        {/* 右侧主工作台 */}
        <main
          {...getRootProps()}
          className="flex-1 flex flex-col min-w-0 relative"
        >
          <input {...getInputProps()} />

          {isDragActive && (
            <div className="absolute inset-4 z-40 rounded-3xl border-2 border-dashed border-blue-400/70 bg-[#0d101b]/90 backdrop-blur-md flex flex-col items-center justify-center gap-3 pointer-events-none">
              <Upload className="w-10 h-10 text-[#93c5fd] animate-bounce" />
              <div className="text-base font-semibold text-white">松开即可上传到「{currentChannelLabel}」</div>
            </div>
          )}

          {/* 顶部栏 */}
          <header className="px-6 py-3 flex items-center justify-between gap-4 border-b border-white/[0.07] flex-shrink-0">
            <div className="inline-flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('files')}
                className={`px-3.5 py-1.5 rounded-[9px] text-[12.5px] font-medium flex items-center gap-1.5 transition-colors ${
                  activeTab === 'files'
                    ? 'bg-white/[0.11] text-[#f3f5fa]'
                    : 'text-[#949db3] hover:text-white'
                }`}
              >
                <Folder className="w-3.5 h-3.5" />
                <span>文件</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={`px-3.5 py-1.5 rounded-[9px] text-[12.5px] font-medium flex items-center gap-1.5 transition-colors ${
                  activeTab === 'chat'
                    ? 'bg-white/[0.11] text-[#f3f5fa]'
                    : 'text-[#949db3] hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>留言</span>
                {messages.length > 0 && (
                  <span className="font-mono text-[10px] px-1.5 rounded-full bg-blue-500/25 text-blue-200">
                    {messages.length}
                  </span>
                )}
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.09] focus-within:border-blue-400/50 w-52 transition-colors">
                <Search className="w-3.5 h-3.5 text-[#646c80] flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索..."
                  className="bg-transparent border-none outline-none text-[12.5px] text-[#f3f5fa] placeholder:text-[#646c80] w-full"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#646c80] hover:text-white"
                    aria-label="清空搜索"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/[0.12] border border-emerald-500/30 font-mono text-[11.5px] text-emerald-300"
                title={connected ? 'WebSocket 已连通' : '正在重连'}
              >
                <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
                <span>{onlineCount || 1}</span>
              </div>
            </div>
          </header>

          {/* 滚动工作区 */}
          <div className="flex-1 overflow-y-auto ls-scroll px-6 py-5 space-y-5 min-h-0">
            {/* 开放式极简 Hero */}
            <section className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="ls-aurora-jewel-lg w-[52px] h-[52px] rounded-[15px] flex items-center justify-center flex-shrink-0">
                  <BrandLogo variant="aurora" sparkle className="w-[30px] h-[30px]" />
                </div>
                <div className="min-w-0">
                  <h1 className="ls-aurora-grad-text text-[22px] font-bold tracking-tight truncate">
                    {currentChannelLabel}
                  </h1>
                  <div className="font-mono text-[12px] text-[#949db3] mt-0.5 truncate">
                    {latestNodeText || '局域网直连'} · {filteredFiles.length} 文件
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setListMode((v) => !v)}
                  className="w-9 h-9 rounded-[11px] bg-white/[0.045] hover:bg-white/[0.1] border border-white/[0.1] flex items-center justify-center text-[#949db3] hover:text-white transition-colors"
                  data-tip={listMode ? '网格视图' : '列表视图'}
                  aria-label="切换视图"
                >
                  {listMode ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-9 h-9 rounded-[11px] bg-white/[0.045] hover:bg-white/[0.1] border border-white/[0.1] flex items-center justify-center text-[#949db3] hover:text-white transition-colors"
                  data-tip="上传文件"
                  aria-label="上传文件"
                >
                  <Upload className="w-4 h-4" />
                </button>
              </div>
            </section>

            {/* 文件列表视图 */}
            {activeTab === 'files' && (
              <div className="space-y-4">
                {loadingFiles ? (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-[104px] rounded-[16px] bg-white/[0.03] border border-white/[0.06] animate-pulse" />
                    ))}
                  </div>
                ) : filteredFiles.length === 0 ? (
                  <div className="ls-aurora-card rounded-[18px] py-12 px-6 text-center space-y-3">
                    <div className="text-[14px] font-medium text-[#cbd5e1]">
                      {searchQuery ? '未找到匹配的文件' : '当前频道暂无共享文件'}
                    </div>
                    <div className="text-[12px] text-[#646c80]">
                      拖放文件到任意位置，或点击下方曲别针 / 右上角上传按钮快速共享
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="ls-aurora-send-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>选择文件</span>
                    </button>
                  </div>
                ) : (
                  <div className={listMode ? 'space-y-2.5' : 'grid grid-cols-1 xl:grid-cols-2 gap-3'}>
                    {filteredFiles.map((file) => {
                      const canPreview = PREVIEWABLE_TYPES.has(file.file_type)
                      return (
                        <article
                          key={file.id}
                          className="ls-aurora-card rounded-[16px] p-3.5 flex flex-col gap-3 transition-all"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <FileVisualBadge
                              file={file}
                              variant="aurora"
                              onPreview={(f) => canPreview && setPreviewFile(f)}
                              sizeClass="w-10 h-10"
                            />
                            <div className="flex-1 min-w-0">
                              <div
                                className={`text-[13.5px] font-semibold text-[#f3f5fa] truncate ${canPreview ? 'cursor-pointer hover:text-[#93c5fd]' : ''}`}
                                onClick={() => canPreview && setPreviewFile(file)}
                                title={file.filename}
                              >
                                {file.filename}
                              </div>
                              <div className="font-mono text-[11px] text-[#949db3] mt-0.5 truncate">
                                {formatFileSize(file.file_size)} · {formatTime(file.upload_time)} · {file.uploader_name || '匿名'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.06]">
                            <button
                              type="button"
                              onClick={() => setExtendFileId(file.id)}
                              className="inline-flex items-center gap-1 font-mono text-[10.5px] px-2.5 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.09] text-[#949db3] hover:text-white hover:border-white/25 transition-colors"
                              data-tip="点击延长有效期"
                            >
                              <span>{getCompactTTL(file)}</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setExtendFileId(file.id)}
                                className="w-[30px] h-[30px] rounded-[9px] border border-white/[0.09] bg-white/[0.045] text-[#949db3] hover:bg-white/[0.12] hover:text-white flex items-center justify-center transition-colors"
                                data-tip="延期"
                                aria-label="延长保存时间"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                              </button>
                              {canPreview && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewFile(file)}
                                  className="w-[30px] h-[30px] rounded-[9px] border border-white/[0.09] bg-white/[0.045] text-[#949db3] hover:bg-white/[0.12] hover:text-white flex items-center justify-center transition-colors"
                                  data-tip="预览"
                                  aria-label="预览文件"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => downloadFile(file)}
                                className="w-[30px] h-[30px] rounded-[9px] border border-blue-500/45 bg-blue-500/20 text-blue-200 hover:bg-blue-500/35 flex items-center justify-center transition-colors"
                                data-tip="下载"
                                aria-label="下载文件"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: 'file',
                                    id: file.id,
                                    title: '删除文件',
                                    desc: `确定删除「${file.filename}」吗？`
                                  })
                                }
                                className="w-[30px] h-[30px] rounded-[9px] border border-red-500/30 bg-red-500/12 text-red-300 hover:bg-red-500/25 flex items-center justify-center transition-colors"
                                data-tip="删除"
                                aria-label="删除文件"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}

                {/* 快捷暂存与实时动态双条栏 */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                  <div className="rounded-[14px] px-3.5 py-2.5 border border-white/[0.085] bg-gradient-to-br from-yellow-500/[0.06] to-white/[0.02] flex items-center justify-between gap-2.5 min-w-0">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <Copy className="w-3.5 h-3.5 text-[#fde68a] flex-shrink-0" />
                      <span className="font-mono text-[12px] text-[#e2e8f0] truncate">{clipSnippet}</span>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => copyText(clipSnippet)}
                        className="w-[28px] h-[28px] rounded-[8px] border border-white/[0.09] bg-white/[0.05] text-[#949db3] hover:text-white flex items-center justify-center"
                        data-tip="复制"
                        aria-label="复制剪贴板"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setClipModalOpen(true)}
                        className="w-[28px] h-[28px] rounded-[8px] border border-blue-500/45 bg-blue-500/20 text-blue-200 hover:bg-blue-500/35 flex items-center justify-center"
                        data-tip="剪贴板箱"
                        aria-label="打开剪贴板箱"
                      >
                        <Send className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTab('chat')}
                    className="rounded-[14px] px-3.5 py-2.5 border border-white/[0.085] bg-gradient-to-br from-blue-500/[0.08] to-white/[0.02] hover:border-blue-400/40 flex items-center justify-between gap-2.5 min-w-0 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <MessageSquare className="w-3.5 h-3.5 text-[#93c5fd] flex-shrink-0" />
                      <span className="text-[12px] text-[#949db3] truncate">
                        {latestMessage
                          ? `${latestMessage.sender_name || '匿名'} · ${latestMessage.file_name || latestMessage.content}`
                          : '暂无即时留言，点击开始协作沟通'}
                      </span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#949db3] flex-shrink-0" />
                  </button>
                </div>
              </div>
            )}

            {/* 即时留言视图 */}
            {activeTab === 'chat' && (
              <div ref={chatScrollRef} className="space-y-3">
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[12px] text-[#949db3]">频道实时对话</span>
                  <label className="inline-flex items-center gap-2 text-[11.5px] text-[#949db3]">
                    <span>昵称</span>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      maxLength={24}
                      className="w-28 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.1] text-[#f3f5fa] text-[11.5px] outline-none focus:border-blue-400/60"
                    />
                  </label>
                </div>

                {messages.length === 0 ? (
                  <div className="ls-aurora-card rounded-[18px] py-12 px-6 text-center text-[12.5px] text-[#646c80]">
                    暂无留言，在下方输入框发送第一条消息或粘贴链接
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {messages.map((msg) => {
                      const isMine = msg.sender_name && msg.sender_name === senderName
                      const avatarChar = (msg.sender_name || '匿').trim().slice(0, 1).toUpperCase()
                      const isFileMsg = msg.message_type === 'file'
                      const isImgAttach = isFileMsg && msg.file_type === 'image'
                      return (
                        <div
                          key={msg.id}
                          className={`group rounded-[15px] p-3.5 border flex items-start gap-3 ${
                            isMine
                              ? 'bg-indigo-500/[0.1] border-indigo-400/40'
                              : 'bg-white/[0.03] border-white/[0.08]'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-full ls-aurora-grad-pill flex items-center justify-center text-[11.5px] flex-shrink-0">
                            {avatarChar}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[12.5px] font-semibold text-[#f3f5fa] truncate">
                                  {msg.sender_name || '匿名用户'}
                                </span>
                                <span className="font-mono text-[10.5px] text-[#646c80]">
                                  {formatClockHHMM(msg.send_time)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                {msg.content && (
                                  <button
                                    type="button"
                                    onClick={() => copyText(msg.content)}
                                    className="p-1 rounded-lg hover:bg-white/10 text-[#949db3] hover:text-white"
                                    title="复制内容"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: 'message',
                                      id: msg.id,
                                      title: '删除留言',
                                      desc: '确定删除这条留言吗？'
                                    })
                                  }
                                  className="p-1 rounded-lg hover:bg-red-500/20 text-red-300"
                                  title="删除"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {msg.content && (
                              <div className="text-[13px] text-[#cbd5e1] leading-relaxed whitespace-pre-wrap break-words select-text">
                                {renderMessageLinks(msg.content, 'aurora', isMine)}
                              </div>
                            )}

                            {isFileMsg && (
                              <div className="mt-2.5 flex flex-col gap-2">
                                {isImgAttach && (
                                  <img
                                    src={withAuthToken(`/api/messages/${msg.id}/file/preview`)}
                                    alt={msg.file_name || '附件图片'}
                                    onClick={() => openChatAttachmentPreview(msg)}
                                    className="max-w-[260px] max-h-44 rounded-xl border border-white/15 object-cover cursor-pointer hover:opacity-90"
                                  />
                                )}
                                <div className="inline-flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.09] w-fit max-w-full">
                                  <span className="text-[12px] text-[#f3f5fa] truncate max-w-[220px]">
                                    {msg.file_name}
                                  </span>
                                  {msg.file_size > 0 && (
                                    <span className="font-mono text-[10.5px] text-[#646c80]">
                                      {formatFileSize(msg.file_size)}
                                    </span>
                                  )}
                                  {PREVIEWABLE_TYPES.has(msg.file_type) && (
                                    <button
                                      type="button"
                                      onClick={() => openChatAttachmentPreview(msg)}
                                      className="p-1 rounded-md bg-white/[0.08] text-[#cbd5e1] hover:text-white"
                                      title="预览"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadFile({
                                        id: msg.id,
                                        filename: msg.file_name,
                                        is_chat_file: true
                                      })
                                    }
                                    className="p-1 rounded-md bg-blue-500/25 text-blue-200 hover:bg-blue-500/40"
                                    title="下载"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 底部极简梯度边框 Floating Command Dock */}
          <div className="px-6 pb-4 pt-1 flex-shrink-0">
            <div className="ls-aurora-dock-wrap">
              <div className="ls-aurora-dock-inner">
                {uploadState.uploading && (
                  <div className="px-3.5 pt-2 pb-1 flex items-center gap-2.5 border-b border-white/[0.06]">
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full transition-all duration-150"
                        style={{
                          width: `${uploadState.percent || 0}%`,
                          background: 'linear-gradient(90deg, #60a5fa, #a5b4fc, #fde047)'
                        }}
                      />
                    </div>
                    <span className="font-mono text-[10.5px] text-[#fde68a] truncate max-w-[180px]">
                      {uploadState.filename} · {uploadState.percent || 0}%
                    </span>
                    <button
                      type="button"
                      onClick={cancelUpload}
                      className="text-[#949db3] hover:text-white"
                      title="取消上传"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleDockSubmit} className="px-3.5 py-2 flex items-center gap-2.5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      activeTab === 'chat'
                        ? '输入即时留言或粘贴链接，按 Enter 发送...'
                        : '拖入文件至此、Ctrl+V 暂存，或输入留言按 Enter 发送...'
                    }
                    className="flex-1 min-w-0 bg-transparent border-none outline-none text-[13px] text-[#f3f5fa] placeholder:text-[#646c80]"
                  />

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        activeTab === 'chat' ? chatAttachRef.current?.click() : fileInputRef.current?.click()
                      }
                      className="w-8 h-8 rounded-[9px] bg-white/[0.055] hover:bg-white/[0.12] border border-white/[0.08] text-[#949db3] hover:text-white flex items-center justify-center transition-colors"
                      data-tip={activeTab === 'chat' ? '发送附件' : '上传文件'}
                      aria-label="选择文件"
                    >
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setClipModalOpen(true)}
                      className="w-8 h-8 rounded-[9px] bg-white/[0.055] hover:bg-white/[0.12] border border-white/[0.08] text-[#949db3] hover:text-white flex items-center justify-center transition-colors"
                      data-tip="剪贴板"
                      aria-label="剪贴板"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onSettingsClick}
                      className="w-8 h-8 rounded-[9px] bg-white/[0.055] hover:bg-white/[0.12] border border-white/[0.08] text-[#949db3] hover:text-white flex items-center justify-center transition-colors"
                      data-tip="安全设置"
                      aria-label="安全设置"
                    >
                      <Shield className="w-4 h-4" />
                    </button>
                    <button
                      type="submit"
                      className="ls-aurora-send-btn w-8 h-8 rounded-[9px] flex items-center justify-center transition-transform hover:scale-105"
                      data-tip="发送"
                      aria-label="发送"
                    >
                      <ArrowUp className="w-4 h-4 stroke-[2.3]" />
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ==================== 移动端 (< lg) ==================== */}
      <div className="flex lg:hidden flex-col w-full h-full overflow-hidden">
        {/* 移动端顶部栏 */}
        <header className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0d0f16]/90 backdrop-blur-xl flex-shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-8 h-8 rounded-[9px] bg-white/[0.06] border border-white/[0.09] flex items-center justify-center text-[#f3f5fa] flex-shrink-0"
              aria-label="打开菜单"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="ls-aurora-jewel-sm w-8 h-8 rounded-[10px] flex items-center justify-center flex-shrink-0">
              <BrandLogo variant="aurora" className="w-5 h-5" />
            </div>
            <span className="ls-aurora-grad-text text-[14.5px] font-bold truncate">{currentChannelLabel}</span>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/[0.12] border border-emerald-500/30 font-mono text-[10.5px] text-emerald-300">
              <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
              <span>{onlineCount || 1}</span>
            </span>
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="w-8 h-8 rounded-[9px] bg-white/[0.05] border border-white/[0.09] flex items-center justify-center text-[#949db3]"
              aria-label="扫码直连"
            >
              <QrCode className="w-4 h-4" />
            </button>
            <ThemeStylePopoverButton
              variant="aurora"
              align="bottom-right"
              className="w-8 h-8 rounded-[9px] bg-white/[0.05] border border-white/[0.09] flex items-center justify-center text-[#949db3]"
            />
            <button
              type="button"
              onClick={onSettingsClick}
              className="w-8 h-8 rounded-[9px] bg-white/[0.05] border border-white/[0.09] flex items-center justify-center text-[#949db3]"
              aria-label="安全设置"
            >
              <Shield className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 横向频道条 */}
        <div className="px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-white/[0.05] flex-shrink-0">
          {channels.map((ch) => {
            const active = ch === currentChannel
            return (
              <button
                key={ch}
                type="button"
                onClick={() => joinChannel(ch)}
                className={`px-3 py-1 rounded-full text-[11.5px] whitespace-nowrap transition-all flex-shrink-0 ${
                  active
                    ? 'ls-aurora-grad-pill'
                    : 'bg-white/[0.045] border border-white/[0.09] text-[#949db3]'
                }`}
              >
                # {ch === 'default' ? '默认共享' : ch}
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => setChannelModal({ open: true, mode: 'create', target: '' })}
            className="w-7 h-7 rounded-full bg-white/[0.05] border border-white/[0.12] flex items-center justify-center text-[#949db3] flex-shrink-0"
            aria-label="新建频道"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 模式切换 + 搜索框 */}
        <div className="px-3.5 py-2 flex items-center gap-2 flex-shrink-0">
          <div className="inline-flex p-0.5 rounded-[10px] bg-white/[0.045] border border-white/[0.09] flex-shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium flex items-center gap-1 ${
                activeTab === 'files' ? 'bg-white/[0.12] text-white' : 'text-[#949db3]'
              }`}
            >
              <Folder className="w-3 h-3" />
              <span>文件</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`px-2.5 py-1 rounded-[8px] text-[11.5px] font-medium flex items-center gap-1 ${
                activeTab === 'chat' ? 'bg-white/[0.12] text-white' : 'text-[#949db3]'
              }`}
            >
              <MessageSquare className="w-3 h-3" />
              <span>留言</span>
            </button>
          </div>

          <div className="flex-1 min-w-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-white/[0.04] border border-white/[0.08]">
            <Search className="w-3.5 h-3.5 text-[#646c80] flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索..."
              className="w-full min-w-0 bg-transparent border-none outline-none text-[12px] text-[#f3f5fa] placeholder:text-[#646c80]"
            />
          </div>
        </div>

        {/* 移动端主滚动区 */}
        <div className="flex-1 overflow-y-auto ls-scroll px-3.5 pb-4 space-y-2.5 min-h-0">
          {activeTab === 'files' ? (
            <>
              <button
                type="button"
                onClick={() => setClipModalOpen(true)}
                className="w-full rounded-[12px] px-3 py-2 border border-white/[0.085] bg-gradient-to-r from-yellow-500/[0.07] to-white/[0.02] flex items-center justify-between gap-2 text-left"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Copy className="w-3.5 h-3.5 text-[#fde68a] flex-shrink-0" />
                  <span className="font-mono text-[11px] text-[#e2e8f0] truncate">{clipSnippet}</span>
                </div>
                <span className="text-[10.5px] text-[#93c5fd] flex-shrink-0">暂存</span>
              </button>

              {filteredFiles.length === 0 ? (
                <div className="ls-aurora-card rounded-[15px] py-10 px-4 text-center text-[12px] text-[#646c80]">
                  {searchQuery ? '未找到匹配文件' : '暂无共享文件，点击左下角曲别针上传'}
                </div>
              ) : (
                filteredFiles.map((file) => {
                  const canPreview = PREVIEWABLE_TYPES.has(file.file_type)
                  return (
                    <div key={file.id} className="ls-aurora-card rounded-[15px] p-3 flex flex-col gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileVisualBadge
                          file={file}
                          variant="aurora"
                          onPreview={(f) => canPreview && setPreviewFile(f)}
                          sizeClass="w-9 h-9"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[13px] font-semibold text-[#f3f5fa] truncate">{file.filename}</div>
                          <div className="font-mono text-[10.5px] text-[#949db3] truncate mt-0.5">
                            {formatFileSize(file.file_size)} · {formatTime(file.upload_time)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                        <button
                          type="button"
                          onClick={() => setExtendFileId(file.id)}
                          className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-[#949db3]"
                        >
                          {getCompactTTL(file)}
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setExtendFileId(file.id)}
                            className="w-[30px] h-[30px] rounded-[9px] border border-white/[0.09] bg-white/[0.05] text-[#949db3] flex items-center justify-center"
                            aria-label="延长保存时间"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                          </button>
                          {canPreview && (
                            <button
                              type="button"
                              onClick={() => setPreviewFile(file)}
                              className="w-[30px] h-[30px] rounded-[9px] border border-white/[0.09] bg-white/[0.05] text-[#949db3] flex items-center justify-center"
                              aria-label="预览"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => downloadFile(file)}
                            className="w-[30px] h-[30px] rounded-[9px] border border-blue-500/45 bg-blue-500/20 text-blue-200 flex items-center justify-center"
                            aria-label="下载"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'file',
                                id: file.id,
                                title: '删除文件',
                                desc: `确定删除「${file.filename}」吗？`
                              })
                            }
                            className="w-[30px] h-[30px] rounded-[9px] border border-red-500/30 bg-red-500/12 text-red-300 flex items-center justify-center"
                            aria-label="删除"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </>
          ) : messages.length === 0 ? (
            <div className="ls-aurora-card rounded-[15px] py-10 px-4 text-center text-[12px] text-[#646c80]">
              暂无实时留言，输入内容即可同步给当前频道所有设备
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_name && msg.sender_name === senderName
              const avatarChar = (msg.sender_name || '匿').trim().slice(0, 1).toUpperCase()
              const isFileMsg = msg.message_type === 'file'
              return (
                <div
                  key={msg.id}
                  className={`rounded-[14px] p-3 border flex items-start gap-2.5 ${
                    isMine
                      ? 'bg-indigo-500/[0.1] border-indigo-400/40'
                      : 'bg-white/[0.03] border-white/[0.08]'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full ls-aurora-grad-pill flex items-center justify-center text-[11px] flex-shrink-0">
                    {avatarChar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-[12px] font-semibold text-[#f3f5fa] truncate">
                        {msg.sender_name || '匿名用户'} · {formatClockHHMM(msg.send_time)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            type: 'message',
                            id: msg.id,
                            title: '删除留言',
                            desc: '确定删除这条留言吗？'
                          })
                        }
                        className="p-1 text-red-300"
                        aria-label="删除留言"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    {msg.content && (
                      <div className="text-[12.5px] text-[#cbd5e1] leading-relaxed whitespace-pre-wrap break-words">
                        {renderMessageLinks(msg.content, 'aurora', isMine)}
                      </div>
                    )}
                    {isFileMsg && (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {msg.file_type === 'image' && (
                          <img
                            src={withAuthToken(`/api/messages/${msg.id}/file/preview`)}
                            alt={msg.file_name}
                            onClick={() => openChatAttachmentPreview(msg)}
                            className="w-full max-w-[200px] max-h-36 rounded-lg border border-white/15 object-cover"
                          />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            downloadFile({
                              id: msg.id,
                              filename: msg.file_name,
                              is_chat_file: true
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-500/20 border border-blue-500/35 text-[11px] text-blue-200"
                        >
                          <Download className="w-3 h-3" />
                          <span className="truncate max-w-[160px]">{msg.file_name}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* 移动端底部渐变指令坞 */}
        <div className="px-3.5 pb-3 pt-1 flex-shrink-0">
          <div className="ls-aurora-dock-wrap">
            <div className="ls-aurora-dock-inner">
              {uploadState.uploading && (
                <div className="px-3 pt-1.5 pb-1 flex items-center gap-2 border-b border-white/[0.06]">
                  <div className="flex-1 h-1 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${uploadState.percent || 0}%`,
                        background: 'linear-gradient(90deg, #60a5fa, #a5b4fc, #fde047)'
                      }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#fde68a]">{uploadState.percent || 0}%</span>
                  <button type="button" onClick={cancelUpload} className="text-[#949db3]" aria-label="取消上传">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <form onSubmit={handleDockSubmit} className="p-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    activeTab === 'chat' ? chatAttachRef.current?.click() : fileInputRef.current?.click()
                  }
                  className="w-[34px] h-[34px] rounded-[10px] bg-white/[0.06] border border-white/[0.12] text-[#fde68a] flex items-center justify-center flex-shrink-0"
                  aria-label="选择文件"
                >
                  <Paperclip className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={activeTab === 'chat' ? '输入留言...' : '上传文件或输入留言...'}
                  className="flex-1 min-w-0 bg-transparent border-none outline-none text-[12.5px] text-[#f3f5fa] placeholder:text-[#646c80] px-1"
                />
                <button
                  type="submit"
                  className="ls-aurora-send-btn w-[34px] h-[34px] rounded-[10px] flex items-center justify-center flex-shrink-0"
                  aria-label="发送"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.3]" />
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* 移动端暗黑毛玻璃侧滑抽屉 */}
        {drawerOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          >
            <div
              className="w-[292px] max-w-[82vw] h-full bg-[#0f1119]/96 border-r border-white/[0.14] p-4 flex flex-col gap-3.5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="ls-aurora-jewel-sm w-8 h-8 rounded-[10px] flex items-center justify-center">
                    <BrandLogo variant="aurora" className="w-5 h-5" />
                  </div>
                  <span className="font-semibold text-[14px] text-white">LanShare</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="w-8 h-8 rounded-lg bg-white/[0.06] text-slate-300 flex items-center justify-center"
                  aria-label="关闭菜单"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false)
                  setChannelModal({ open: true, mode: 'create', target: '' })
                }}
                className="w-full py-2 px-3 rounded-[11px] text-[12px] font-semibold text-white border border-white/[0.16] bg-gradient-to-r from-[#eab308]/15 via-[#6366f1]/22 to-[#3b82f6]/20 flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>新建传输频道</span>
              </button>

              <div className="space-y-1 max-h-48 overflow-y-auto ls-scroll">
                {channels.map((ch) => {
                  const active = ch === currentChannel
                  return (
                    <div
                      key={ch}
                      onClick={() => {
                        joinChannel(ch)
                        setDrawerOpen(false)
                      }}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] text-[12.5px] cursor-pointer ${
                        active ? 'ls-aurora-grad-pill' : 'text-[#949db3] hover:bg-white/[0.05]'
                      }`}
                    >
                      <span className="truncate"># {ch === 'default' ? '默认共享' : ch}</span>
                      {ch !== 'default' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setDrawerOpen(false)
                              setChannelModal({ open: true, mode: 'rename', target: ch })
                            }}
                            className="p-1"
                            aria-label="重命名"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setDrawerOpen(false)
                              setDeleteTarget({
                                type: 'channel',
                                name: ch,
                                title: `删除频道「${ch}」`,
                                desc: '频道内文件和留言将被清理，确定继续吗？'
                              })
                            }}
                            className="p-1"
                            aria-label="删除"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              <div className="flex-1 min-h-0 flex flex-col pt-2 border-t border-white/[0.08]">
                <div className="text-[11px] text-[#646c80] mb-2">互联节点</div>
                <div className="flex-1 overflow-y-auto ls-scroll space-y-1.5">
                  {availableIPs.map((item) => {
                    const active = selectedIP === item.ip
                    const { tag, value } = getCompactNodeLabel(item)
                    return (
                      <button
                        key={item.ip}
                        type="button"
                        onClick={() => selectIP(item.ip, { copy: true })}
                        className={`w-full text-left flex items-center gap-2 px-2.5 py-2 rounded-[10px] border text-[11.5px] ${
                          active
                            ? 'bg-blue-500/[0.12] border-blue-500/50 text-white'
                            : 'bg-white/[0.03] border-white/[0.08] text-[#949db3]'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${getNodeDotClass(item.type)}`} />
                        <span className="font-semibold text-[#cbd5e1] flex-shrink-0">{tag}</span>
                        <span className="font-mono truncate">{value}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="rounded-[14px] p-3 border border-white/[0.12] bg-gradient-to-br from-blue-500/[0.14] to-white/[0.03] flex items-center justify-between">
                <div>
                  <div className="font-mono text-[12px] font-semibold text-white">{totalFormatted}</div>
                  <div className="font-mono text-[10px] text-[#646c80]">{files.length} 文件 · {clampedStoragePct}%</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false)
                    onSettingsClick()
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.08] text-[11.5px] text-white inline-flex items-center gap-1"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>设置</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {renderModals()}
    </div>
  )
}

export default AuroraLayout
