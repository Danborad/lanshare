import React, { useState, useRef, useMemo } from 'react'
import { useDropzone } from 'react-dropzone'
import {
  Eye,
  Download,
  Trash2,
  Copy,
  Send,
  ArrowUp,
  Paperclip,
  Shield,
  QrCode,
  Upload,
  Plus,
  RefreshCw,
  ArrowLeftRight,
  Search,
  Menu,
  X,
  Folder,
  MessageSquare,
  CalendarPlus,
  Users,
  FileText,
  Database,
  ArrowUpRight,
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

const DOT_PATTERN = [
  0, 0, 1, 0, 1, 1, 0, 1, 1, 1,
  0, 1, 1, 1, 0, 1, 1, 1, 0, 1,
  1, 1, 0, 1, 1, 1, 1, 0, 1, 1,
  1, 1, 1, 1, 0, 1, 1, 1, 1, 1,
  0, 1, 1, 0, 1, 0, 1, 1, 1, 0
]

const MOBILE_DOT_PATTERN = [0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1]

const PREVIEWABLE_TYPES = new Set(['image', 'video', 'audio', 'pdf', 'text'])

const formatClockHHMM = (ts) => {
  if (!ts) return '--:--'
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return '--:--'
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const SunlitLayout = ({ onSettingsClick }) => {
  const [activeTab, setActiveTab] = useState('files')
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
    refreshNetwork,
    connected,
    onlineCount,
    totalBytes,
    storagePercent,
    mediaPct,
    docPct
  } = ws

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    multiple: true,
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
  const [totalNum, totalUnit] = totalFormatted.split(' ')
  const latestNodeText = (selectedIP || currentURL || '').replace(/^https?:\/\//, '')

  const handleChatSubmit = async (e) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    const ok = await sendMessage(chatInput)
    if (ok) {
      setChatInput('')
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

  const clipSnippet = latestClip?.content || currentURL || 'Ctrl+V 粘贴文本或截图'

  // 共享模态框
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
        variant="sunlit"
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
        variant="sunlit"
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
        variant="sunlit"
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
        variant="sunlit"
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
        variant="sunlit"
      />
    </>
  )

  return (
    <div className="ls-sunlit w-full flex flex-col overflow-hidden">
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
      <div className="hidden lg:flex flex-col h-full w-full max-w-[1440px] mx-auto px-6 py-[18px] gap-[14px]">
        {/* Topbar */}
        <header className="flex items-center justify-between gap-3 flex-shrink-0">
          <div className="inline-flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-full border border-[#1e1f23]/15 bg-white/70 backdrop-blur-md shadow-sm">
            <BrandLogo className="w-[26px] h-[26px] rounded-[7px]" />
            <span className="text-[15.5px] font-semibold tracking-tight text-[#1e1f23]">LanShare</span>
          </div>

          <nav className="ls-sunlit-pill-bar inline-flex items-center gap-1 p-[5px] rounded-full max-w-[66vw] overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`border-none rounded-full px-[15px] py-[7px] text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-all flex-shrink-0 ${
                activeTab === 'files'
                  ? 'bg-[#1e1f23] text-white shadow-md'
                  : 'text-[#5c5e66] hover:text-[#1e1f23] hover:bg-[#1e1f23]/5'
              }`}
            >
              <span>文件</span>
              <span
                className={`font-mono text-[11px] px-1.5 py-0.5 rounded-full ${
                  activeTab === 'files' ? 'bg-white/20 text-white' : 'bg-[#1e1f23]/8 text-[#5c5e66]'
                }`}
              >
                {files.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('messages')}
              className={`border-none rounded-full px-[15px] py-[7px] text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-all flex-shrink-0 ${
                activeTab === 'messages'
                  ? 'bg-[#1e1f23] text-white shadow-md'
                  : 'text-[#5c5e66] hover:text-[#1e1f23] hover:bg-[#1e1f23]/5'
              }`}
            >
              <span>留言</span>
              <span
                className={`font-mono text-[11px] px-1.5 py-0.5 rounded-full ${
                  activeTab === 'messages' ? 'bg-white/20 text-white' : 'bg-[#1e1f23]/8 text-[#5c5e66]'
                }`}
              >
                {messages.length}
              </span>
            </button>

            <div className="w-[1px] h-4 bg-[#1e1f23]/15 mx-1 flex-shrink-0" />

            {channels.map((ch) => {
              const active = currentChannel === ch
              const label = ch === 'default' ? '默认共享' : ch
              return (
                <div key={ch} className="inline-flex items-center flex-shrink-0 group">
                  <button
                    type="button"
                    onClick={() => joinChannel(ch)}
                    className={`border-none rounded-full px-[13px] py-[7px] text-[12.5px] font-medium cursor-pointer transition-all ${
                      active
                        ? 'bg-[#fef3c7] text-[#78350f] font-semibold'
                        : 'text-[#5c5e66] hover:text-[#1e1f23] hover:bg-[#1e1f23]/5'
                    }`}
                  >
                    {label}
                  </button>
                  {ch !== 'default' && active && (
                    <button
                      type="button"
                      onClick={() => setChannelModal({ open: true, mode: 'rename', target: ch })}
                      data-tip="重命名"
                      className="w-6 h-6 -ml-1 rounded-full text-[#78350f]/70 hover:text-[#1e1f23] hover:bg-[#fef3c7] flex items-center justify-center"
                      aria-label="重命名频道"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )
            })}

            <button
              type="button"
              onClick={() => setChannelModal({ open: true, mode: 'create', target: '' })}
              data-tip="新建频道"
              className="w-7 h-7 rounded-full border border-dashed border-[#1e1f23]/20 text-[#5c5e66] hover:text-[#1e1f23] hover:border-[#1e1f23]/40 flex items-center justify-center flex-shrink-0 ml-0.5"
              aria-label="新建频道"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeStylePopoverButton
              align="bottom-right"
              variant="sunlit"
              tip="界面风格"
              className="w-9 h-9 rounded-full border border-[#1e1f23]/10 bg-white/85 backdrop-blur-md text-[#1e1f23] flex items-center justify-center hover:bg-white hover:-translate-y-0.5 transition-all"
            />
            <button
              type="button"
              onClick={onSettingsClick}
              data-tip="安全设置"
              className="w-9 h-9 rounded-full border border-[#1e1f23]/10 bg-white/85 backdrop-blur-md text-[#1e1f23] flex items-center justify-center hover:bg-white hover:-translate-y-0.5 transition-all"
              aria-label="安全设置"
            >
              <Shield className="w-[15px] h-[15px]" />
            </button>
            <button
              type="button"
              onClick={() => setClipModalOpen(true)}
              data-tip="剪贴板"
              className="w-9 h-9 rounded-full border border-[#1e1f23]/10 bg-white/85 backdrop-blur-md text-[#1e1f23] flex items-center justify-center hover:bg-white hover:-translate-y-0.5 transition-all"
              aria-label="剪贴板"
            >
              <Copy className="w-[15px] h-[15px]" />
            </button>
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              data-tip="扫码连接"
              className="w-9 h-9 rounded-full border border-[#1e1f23]/10 bg-white/85 backdrop-blur-md text-[#1e1f23] flex items-center justify-center relative hover:bg-white hover:-translate-y-0.5 transition-all"
              aria-label="扫码连接"
            >
              <span
                className={`w-[7px] h-[7px] rounded-full absolute top-1.5 right-1.5 border-[1.5px] border-white ${
                  connected ? 'bg-[#10b981]' : 'bg-red-500'
                }`}
              />
              <QrCode className="w-[15px] h-[15px]" />
            </button>
          </div>
        </header>

        {/* Hero Band */}
        <section className="flex items-end justify-between gap-6 px-1 py-0.5 flex-shrink-0">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-3">
              <h1 className="text-[34px] font-light tracking-tight leading-none text-[#1e1f23] truncate">
                {currentChannelLabel}
              </h1>
              {currentChannel !== 'default' && (
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({
                      type: 'channel',
                      name: currentChannel,
                      title: `删除频道「${currentChannelLabel}」`,
                      desc: '该频道下的所有共享文件与留言将一并移除。'
                    })
                  }
                  data-tip="删除当前频道"
                  className="w-7 h-7 rounded-full border border-[#1e1f23]/10 bg-white/60 text-[#8c8f98] hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                  aria-label="删除频道"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-[2.8fr_1.4fr_1.4fr_1fr] gap-2 max-w-[600px]">
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-[#5c5e66] font-medium pl-1.5">链路</span>
                <div className="h-[30px] rounded-full bg-[#1e1f23] text-white px-3.5 flex items-center text-[11.5px] font-semibold font-mono">
                  {connected ? '1000M' : 'OFFLINE'}
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-[#5c5e66] font-medium pl-1.5">媒体</span>
                <div className="h-[30px] rounded-full bg-[#fcd34d] text-[#1e1f23] px-3.5 flex items-center text-[11.5px] font-semibold font-mono">
                  {mediaPct}%
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-[#5c5e66] font-medium pl-1.5">文档</span>
                <div className="ls-sunlit-stripe h-[30px] rounded-full text-[#1e1f23] px-3.5 flex items-center text-[11.5px] font-semibold font-mono">
                  {docPct}%
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-[#5c5e66] font-medium pl-1.5">剪贴</span>
                <div className="h-[30px] rounded-full bg-white/60 border border-[#1e1f23]/15 text-[#1e1f23] px-3.5 flex items-center text-[11.5px] font-semibold font-mono">
                  {pastedMessages.length}
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-end gap-8 flex-shrink-0">
            <div className="flex flex-col items-start">
              <div className="flex items-baseline gap-1.5">
                <Users className="w-[15px] h-[15px] text-[#8c8f98]" />
                <span className="text-[40px] font-light leading-none tracking-tight tabular-nums">{onlineCount}</span>
              </div>
              <span className="text-[11.5px] text-[#5c5e66] mt-1">在线</span>
            </div>
            <div className="flex flex-col items-start">
              <div className="flex items-baseline gap-1.5">
                <FileText className="w-[15px] h-[15px] text-[#8c8f98]" />
                <span className="text-[40px] font-light leading-none tracking-tight tabular-nums">{files.length}</span>
              </div>
              <span className="text-[11.5px] text-[#5c5e66] mt-1">文件</span>
            </div>
            <div className="flex flex-col items-start">
              <div className="flex items-baseline gap-1.5">
                <Database className="w-[15px] h-[15px] text-[#8c8f98]" />
                <span className="text-[40px] font-light leading-none tracking-tight tabular-nums">
                  {totalNum}
                  <span className="text-[15px] font-normal text-[#5c5e66] ml-0.5">{totalUnit || 'B'}</span>
                </span>
              </div>
              <span className="text-[11.5px] text-[#5c5e66] mt-1">归档</span>
            </div>
          </div>
        </section>

        {/* Three-Column Bento Grid */}
        <main className="flex-1 min-h-0 grid grid-cols-[278px_minmax(0,1fr)_288px] gap-4">
          {/* Left Bento: Dropzone & Timeline */}
          <aside className="ls-sunlit-card p-[18px] flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3 flex-shrink-0">
              <span className="text-[15.5px] font-medium">投递</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                data-tip="选择文件"
                className="w-[30px] h-[30px] rounded-full border border-[#1e1f23]/10 bg-white text-[#1e1f23] hover:bg-[#1e1f23] hover:text-white flex items-center justify-center transition-colors"
                aria-label="选择文件"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div
              {...getRootProps()}
              className={`border-[1.5px] border-dashed rounded-[18px] p-5 text-center cursor-pointer transition-all mb-3.5 flex-shrink-0 ${
                isDragActive
                  ? 'border-[#1e1f23] bg-white shadow-md scale-[1.01]'
                  : 'border-[#1e1f23]/20 bg-white/65 hover:border-[#1e1f23] hover:bg-white'
              }`}
            >
              <input {...getInputProps()} />
              <div className="w-[38px] h-[38px] rounded-[12px] bg-[#1e1f23] text-[#fcd34d] inline-flex items-center justify-center mb-2">
                <Upload className="w-[18px] h-[18px]" />
              </div>
              <div className="text-[13px] font-semibold mb-0.5">拖放或点击上传</div>
              <div className="text-[11px] text-[#8c8f98] font-mono">Ctrl+V</div>

              {uploadState.uploading && (
                <div
                  className="mt-3 text-left bg-white p-2.5 rounded-xl border border-[#1e1f23]/10"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1.5 gap-2">
                    <span className="truncate">{uploadState.filename}</span>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span>{uploadState.percent}%</span>
                      <button
                        type="button"
                        onClick={cancelUpload}
                        className="text-red-600 hover:underline"
                        title="取消"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="h-[5px] rounded-full bg-[#eceae2] overflow-hidden">
                    <div
                      className="h-full bg-[#1e1f23] rounded-full transition-all duration-150"
                      style={{ width: `${uploadState.percent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Real Recent Activity Timeline */}
            <div className="ls-scroll flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 pr-0.5">
              {files.slice(0, 4).map((f, idx) => {
                const isDarkCard = idx === 1
                const badgeClass =
                  idx === 0
                    ? 'bg-white text-[#5c5e66] border border-[#1e1f23]/10'
                    : idx === 1
                      ? 'bg-[#1e1f23] text-white'
                      : 'bg-[#fcd34d] text-[#1e1f23] font-semibold'
                return (
                  <div key={f.id} className="flex items-stretch gap-2.5">
                    <div className="flex flex-col items-center w-11 flex-shrink-0">
                      <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${badgeClass}`}>
                        {formatClockHHMM(f.upload_time)}
                      </span>
                      {idx < Math.min(files.length, 4) - 1 && (
                        <div className="flex-1 w-[1px] border-l border-dashed border-[#1e1f23]/20 mt-1" />
                      )}
                    </div>
                    <div
                      onClick={() => PREVIEWABLE_TYPES.has(f.file_type) && setPreviewFile(f)}
                      className={`flex-1 min-w-0 rounded-[15px] px-3 py-2.5 border transition-colors ${
                        PREVIEWABLE_TYPES.has(f.file_type) ? 'cursor-pointer' : ''
                      } ${
                        isDarkCard
                          ? 'bg-[#1e1f23] text-white border-[#1e1f23]'
                          : 'bg-white/80 text-[#1e1f23] border-[#1e1f23]/8 hover:bg-white'
                      }`}
                    >
                      <div className="text-[12.5px] font-semibold flex items-center justify-between mb-0.5">
                        <span className="truncate">{f.uploader_name || '局域网设备'}</span>
                        {idx === 0 && <span className="text-[9px] text-[#10b981]">●</span>}
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          isDarkCard ? 'text-white/65' : 'text-[#5c5e66]'
                        }`}
                      >
                        {f.filename}
                      </div>
                    </div>
                  </div>
                )
              })}

              {files.length === 0 && (
                <div className="text-center py-6 text-xs text-[#8c8f98]">暂无传输记录</div>
              )}
            </div>
            <div className="ls-sunlit-stripe-footer h-[22px] rounded-xl mt-2 flex-shrink-0" />
          </aside>

          {/* Center Bento: Pure-Icon Files List or Chat */}
          <section className="ls-sunlit-card p-[18px] flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3 flex-shrink-0">
              <span className="text-[15.5px] font-medium">{activeTab === 'files' ? '文件' : '留言'}</span>
              <div className="flex items-center gap-2">
                {activeTab === 'files' && (
                  <div className="flex items-center gap-1.5 bg-white border border-[#1e1f23]/10 rounded-full px-3 py-1.5 w-[200px]">
                    <Search className="w-3.5 h-3.5 text-[#8c8f98] flex-shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="搜索..."
                      className="border-none outline-none bg-transparent text-xs text-[#1e1f23] w-full"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab((t) => (t === 'files' ? 'messages' : 'files'))}
                  data-tip="切换视图"
                  className="w-[30px] h-[30px] rounded-full border border-[#1e1f23]/10 bg-white text-[#1e1f23] hover:bg-[#1e1f23] hover:text-white flex items-center justify-center transition-colors"
                  aria-label="切换视图"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {activeTab === 'files' ? (
              <div className="flex-1 min-h-0 flex flex-col gap-2">
                {/* 1-Line Clipboard Bar */}
                <div
                  className="rounded-2xl px-3 py-2 flex items-center justify-between gap-2.5 border border-amber-500/25 flex-shrink-0"
                  style={{
                    background: 'linear-gradient(90deg, rgba(254, 243, 199, 0.5), rgba(255, 255, 255, 0.92))'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setClipModalOpen(true)}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                    title="打开剪贴板"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#92400e] flex-shrink-0" />
                    <span className="font-mono text-[11.5px] text-[#1e1f23] truncate">{clipSnippet}</span>
                  </button>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => copyText(clipSnippet)}
                      data-tip="复制"
                      className="w-8 h-8 rounded-full border border-[#1e1f23]/10 bg-white text-[#5c5e66] hover:text-[#1e1f23] hover:bg-[#1e1f23]/5 flex items-center justify-center transition-all"
                      aria-label="复制"
                    >
                      <Copy className="w-[13px] h-[13px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => syncClipToChat(clipSnippet)}
                      data-tip="同步到留言"
                      className="w-8 h-8 rounded-full bg-[#1e1f23] text-white hover:bg-[#33353c] flex items-center justify-center transition-all"
                      aria-label="同步到留言"
                    >
                      <Send className="w-[13px] h-[13px]" />
                    </button>
                  </div>
                </div>

                {/* Files List */}
                <div className="ls-scroll flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 pr-1">
                  {loadingFiles ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-[#8c8f98] font-mono">
                      加载中...
                    </div>
                  ) : filteredFiles.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-12 text-[#8c8f98]">
                      <Folder className="w-8 h-8 mb-2 opacity-40" />
                      <p className="text-xs">暂无共享文件</p>
                    </div>
                  ) : (
                    filteredFiles.map((file) => {
                      const canPreview = PREVIEWABLE_TYPES.has(file.file_type)
                      return (
                        <div
                          key={file.id}
                          className="bg-white/90 hover:bg-white border border-[#1e1f23]/8 hover:border-[#1e1f23]/20 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all hover:-translate-y-[1px]"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <FileVisualBadge
                              file={file}
                              variant="sunlit"
                              onPreview={() => setPreviewFile(file)}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-[13.5px] font-semibold text-[#1e1f23] truncate">
                                {file.filename}
                              </div>
                              <div className="flex items-center gap-2 text-[11.5px] text-[#5c5e66] mt-0.5 font-mono">
                                <span>{formatFileSize(file.file_size)}</span>
                                <span>·</span>
                                <span className="truncate max-w-[120px]">{file.uploader_name || '匿名'}</span>
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                                    file.is_expired
                                      ? 'bg-red-100 text-red-700'
                                      : file.file_type === 'image'
                                        ? 'bg-[#dcfce7] text-[#166534]'
                                        : file.file_type === 'text'
                                          ? 'bg-[#fef3c7] text-[#92400e]'
                                          : 'bg-[#ede9fe] text-[#5b21b6]'
                                  }`}
                                >
                                  {getCompactTTL(file)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {canPreview && (
                              <button
                                type="button"
                                onClick={() => setPreviewFile(file)}
                                data-tip="预览"
                                className="w-8 h-8 rounded-full border border-[#1e1f23]/10 bg-white text-[#5c5e66] hover:text-[#1e1f23] hover:bg-[#1e1f23]/5 flex items-center justify-center transition-all"
                                aria-label="预览"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setExtendFileId(file.id)}
                              data-tip="续期"
                              className="w-8 h-8 rounded-full border border-[#1e1f23]/10 bg-white text-[#5c5e66] hover:text-[#1e1f23] hover:bg-[#1e1f23]/5 flex items-center justify-center transition-all"
                              aria-label="延长过期时间"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadFile(file)}
                              data-tip="下载"
                              className="w-8 h-8 rounded-full bg-[#1e1f23] text-white hover:bg-[#33353c] flex items-center justify-center transition-all"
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
                                  desc: `确定删除「${file.filename}」？`
                                })
                              }
                              data-tip="删除"
                              className="w-8 h-8 rounded-full border border-[#1e1f23]/10 bg-white text-[#5c5e66] hover:bg-red-500/12 hover:border-red-500/35 hover:text-red-600 flex items-center justify-center transition-all"
                              aria-label="删除"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            ) : (
              /* Chat Mode */
              <div className="flex-1 min-h-0 flex flex-col gap-2.5">
                <div ref={chatScrollRef} className="ls-scroll flex-1 min-h-0 overflow-y-auto flex flex-col gap-2.5 pr-1">
                  {messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-[#8c8f98] py-12">
                      <MessageSquare className="w-8 h-8 mb-2 opacity-40" />
                      <p className="text-xs">暂无即时留言</p>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.sender_name === ws.senderName
                      return (
                        <div
                          key={m.id}
                          className={`rounded-2xl px-3.5 py-2.5 border flex gap-2.5 group ${
                            isMine
                              ? 'bg-[#fefce8] border-amber-500/30'
                              : 'bg-white/90 border-[#1e1f23]/10'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                              isMine ? 'bg-[#fcd34d] text-[#1e1f23]' : 'bg-[#1e1f23] text-[#fcd34d]'
                            }`}
                          >
                            {(m.sender_name || '匿').slice(0, 1)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <div className="flex items-center gap-2">
                                <strong className="text-[12.5px]">{m.sender_name || '匿名用户'}</strong>
                                <span className="text-[11px] text-[#8c8f98] font-mono">
                                  {formatTime(m.send_time)}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => copyText(m.content)}
                                  className="p-1 rounded-md text-[#5c5e66] hover:text-[#1e1f23]"
                                  title="复制"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteTarget({
                                      type: 'message',
                                      id: m.id,
                                      title: '删除留言',
                                      desc: '确定删除这条留言？'
                                    })
                                  }
                                  className="p-1 rounded-md text-[#5c5e66] hover:text-red-600"
                                  title="删除"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <div className="text-[13px] leading-relaxed text-[#1e1f23] break-words">
                              {renderMessageLinks(m.content, 'sunlit', false)}
                            </div>
                            {m.message_type === 'file' && m.file_name && (
                              <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-[#1e1f23]/10 text-xs">
                                <button
                                  type="button"
                                  onClick={() => openChatAttachmentPreview(m)}
                                  className="inline-flex items-center gap-1.5 hover:underline font-medium"
                                >
                                  <Eye className="w-3.5 h-3.5 text-[#5c5e66]" />
                                  <span>{m.file_name}</span>
                                </button>
                                <a
                                  href={withAuthToken(`/api/messages/${m.id}/file/download`)}
                                  download={m.file_name}
                                  className="p-1 rounded-full bg-[#1e1f23] text-white"
                                  title="下载"
                                >
                                  <Download className="w-3 h-3" />
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                <form
                  onSubmit={handleChatSubmit}
                  className="flex items-center gap-2 bg-white border border-[#1e1f23]/15 rounded-full pl-3.5 pr-1.5 py-1.5 flex-shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => chatAttachRef.current?.click()}
                    className="text-[#5c5e66] hover:text-[#1e1f23] transition-colors"
                    title="发送附件"
                    aria-label="发送附件"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="输入留言..."
                    className="flex-1 border-none outline-none bg-transparent text-[13px] text-[#1e1f23]"
                  />
                  <button
                    type="submit"
                    className="w-[34px] h-[34px] rounded-full bg-[#1e1f23] text-white flex items-center justify-center flex-shrink-0 hover:bg-[#33353c] transition-colors"
                    aria-label="发送"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </section>

          {/* Right Column: Obsidian Dark Node Bento & QR Storage Card */}
          <aside className="flex flex-col gap-4 min-h-0">
            <div className="ls-sunlit-dark p-[18px] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[15px] font-medium">节点</span>
                <button
                  type="button"
                  onClick={refreshNetwork}
                  data-tip="刷新探测"
                  className="w-7 h-7 rounded-full bg-white/12 text-white flex items-center justify-center hover:bg-white/20 transition-colors"
                  aria-label="刷新节点"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${ws.networkLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className="flex items-baseline gap-6">
                <div>
                  <span className="text-[32px] font-light tracking-tight leading-none">{onlineCount}</span>
                  <span className="text-xs text-[#fcd34d] ml-0.5">↗</span>
                  <div className="text-[11px] text-white/55 mt-0.5">连接</div>
                </div>
                <div>
                  <span className="text-[32px] font-light tracking-tight leading-none">{serverPort}</span>
                  <div className="text-[11px] text-white/55 mt-0.5">端口</div>
                </div>
              </div>

              <select
                value={selectedIP}
                onChange={(e) => selectIP(e.target.value)}
                className="w-full bg-white/10 border border-white/12 rounded-xl px-2.5 py-2 text-white font-mono text-[11.5px] outline-none cursor-pointer"
              >
                {availableIPs.map((item) => {
                  const { tag } = getCompactNodeLabel(item)
                  return (
                    <option key={item.ip} value={item.ip} className="bg-[#1e1f23] text-white">
                      {tag} · {item.ip}
                    </option>
                  )
                })}
                {availableIPs.length === 0 && (
                  <option value={selectedIP} className="bg-[#1e1f23] text-white">
                    {latestNodeText || 'localhost'}
                  </option>
                )}
              </select>

              <div className="flex items-center justify-between gap-2 bg-white/8 rounded-full pl-3 pr-1.5 py-1 font-mono text-[11px] text-white/90">
                <span className="truncate">{currentURL}</span>
                <button
                  type="button"
                  onClick={() => copyText(currentURL, '访问链接已复制')}
                  className="w-[26px] h-[26px] rounded-full bg-[#fcd34d] text-[#1e1f23] flex items-center justify-center flex-shrink-0"
                  title="复制链接"
                  aria-label="复制链接"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>

              <div className="grid grid-cols-10 gap-[5px] pt-0.5">
                {DOT_PATTERN.map((lit, i) => (
                  <span key={i} className={`ls-sunlit-dot ${lit ? 'lit' : ''}`} />
                ))}
              </div>
            </div>

            <div className="ls-sunlit-card flex-1 min-h-0 p-[18px] flex flex-col">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[14.5px] font-medium">扫码</span>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  data-tip="放大"
                  className="w-[30px] h-[30px] rounded-full border border-[#1e1f23]/10 bg-white text-[#1e1f23] hover:bg-[#1e1f23] hover:text-white flex items-center justify-center transition-colors"
                  aria-label="放大二维码"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex-1 flex items-center justify-between gap-3.5">
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="w-[112px] h-[112px] bg-white rounded-2xl p-2 border border-[#1e1f23]/10 flex items-center justify-center flex-shrink-0 hover:scale-[1.04] transition-transform"
                  title="点击放大"
                >
                  {currentQRCode ? (
                    <img src={currentQRCode} alt="扫码访问" className="w-full h-full object-contain rounded-lg" />
                  ) : (
                    <QrCode className="w-10 h-10 text-[#1e1f23]/30" />
                  )}
                </button>

                <div className="flex-1 flex flex-col items-center text-center">
                  <svg className="w-[92px] h-[92px]" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#eceae2" strokeWidth="10" />
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#1e1f23"
                      strokeWidth="10"
                      strokeDasharray={`${Math.round((storagePercent / 100) * 238)} 240`}
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke="#fcd34d"
                      strokeWidth="10"
                      strokeDasharray={`${Math.round((mediaPct / 100) * 60)} 240`}
                      strokeDashoffset="-152"
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                    />
                    <text x="50" y="48" textAnchor="middle" fontSize="17" fontWeight="600" fill="#1e1f23">
                      {storagePercent}%
                    </text>
                    <text x="50" y="63" textAnchor="middle" fontSize="9" fill="#5c5e66">
                      {totalFormatted}
                    </text>
                  </svg>
                  <div className="text-[11px] font-mono text-[#8c8f98] mt-1">5.0 GB</div>
                </div>
              </div>
            </div>
          </aside>
        </main>
      </div>

      {/* ==================== 手机端 (< lg, 390×844 适配) ==================== */}
      <div className="flex lg:hidden flex-col h-full w-full max-w-[100vw] overflow-hidden relative">
        {/* Topbar */}
        <header className="flex-shrink-0 px-3.5 pt-3 pb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-9 h-9 rounded-full border border-[#1e1f23]/15 bg-white/85 backdrop-blur-md text-[#1e1f23] flex items-center justify-center flex-shrink-0"
              aria-label="打开频道抽屉"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-white/80 border border-[#1e1f23]/10">
              <BrandLogo className="w-[22px] h-[22px] rounded-md" />
              <span className="text-sm font-bold tracking-tight">LanShare</span>
              <span className={`w-[7px] h-[7px] rounded-full ${connected ? 'bg-[#10b981]' : 'bg-red-500'}`} />
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <ThemeStylePopoverButton
              align="bottom-right"
              variant="sunlit"
              className="w-9 h-9 rounded-full border border-[#1e1f23]/15 bg-white/85 text-[#1e1f23] flex items-center justify-center"
            />
            <button
              type="button"
              onClick={() => setQrModalOpen(true)}
              className="w-9 h-9 rounded-full bg-[#1e1f23] text-[#fcd34d] flex items-center justify-center"
              aria-label="扫码"
            >
              <QrCode className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSettingsClick}
              className="w-9 h-9 rounded-full border border-[#1e1f23]/15 bg-white/85 text-[#1e1f23] flex items-center justify-center"
              aria-label="安全设置"
            >
              <Shield className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* 横向频道条（外层无 padding 避免阴影裁切） */}
        <div className="flex-shrink-0">
          <div className="flex items-center gap-1.5 px-3.5 pt-0.5 pb-2.5 overflow-x-auto no-scrollbar">
            {channels.map((ch) => {
              const active = currentChannel === ch
              const label = ch === 'default' ? '默认共享' : ch
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => joinChannel(ch)}
                  className={`flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 border transition-all ${
                    active
                      ? 'bg-[#fcd34d] border-amber-500/45 text-[#5c3204] font-bold shadow-sm'
                      : 'bg-white/75 border-[#1e1f23]/10 text-[#5c5e66]'
                  }`}
                >
                  <span>{label}</span>
                  {active && (
                    <span className="font-mono text-[10.5px] px-1.5 py-0.2 rounded-full bg-[#1e1f23]/15 text-[#1e1f23]">
                      {files.length}
                    </span>
                  )}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => setChannelModal({ open: true, mode: 'create', target: '' })}
              className="w-[30px] h-[30px] rounded-full border border-dashed border-[#1e1f23]/25 bg-white/60 text-[#1e1f23] flex items-center justify-center flex-shrink-0"
              aria-label="新建频道"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 分段模式切换 */}
        <div className="flex-shrink-0 mx-3.5 mb-2.5 p-1 rounded-full bg-white/85 border border-[#1e1f23]/10 grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className={`border-none rounded-full py-[7px] px-2.5 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'files' ? 'bg-[#1e1f23] text-white shadow-sm' : 'text-[#5c5e66]'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span>文件</span>
            <span
              className={`font-mono text-[10.5px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'files' ? 'bg-[#fcd34d]/25 text-[#fcd34d]' : 'bg-[#1e1f23]/8 text-[#5c5e66]'
              }`}
            >
              {files.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className={`border-none rounded-full py-[7px] px-2.5 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'messages' ? 'bg-[#1e1f23] text-white shadow-sm' : 'text-[#5c5e66]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>留言</span>
            <span
              className={`font-mono text-[10.5px] px-1.5 py-0.2 rounded-full ${
                activeTab === 'messages' ? 'bg-[#fcd34d]/25 text-[#fcd34d]' : 'bg-[#1e1f23]/8 text-[#5c5e66]'
              }`}
            >
              {messages.length}
            </span>
          </button>
        </div>

        {/* Mobile Body */}
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {activeTab === 'files' ? (
            <div className="ls-scroll flex-1 min-h-0 overflow-y-auto px-3.5 pb-4 flex flex-col gap-2.5">
              {/* 搜索 + 剪贴 + 上传 */}
              <div className="flex items-center gap-1.5">
                <div className="flex-1 min-w-0 flex items-center gap-1.5 bg-white/90 border border-[#1e1f23]/10 rounded-full px-3 py-2">
                  <Search className="w-3.5 h-3.5 text-[#8c8f98] flex-shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索..."
                    className="border-none outline-none bg-transparent w-full text-xs text-[#1e1f23]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setClipModalOpen(true)}
                  className="w-[34px] h-[34px] rounded-full border border-[#1e1f23]/15 bg-white/90 text-[#1e1f23] flex items-center justify-center flex-shrink-0"
                  aria-label="剪贴板"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-shrink-0 rounded-full bg-[#1e1f23] text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>上传</span>
                </button>
              </div>

              {uploadState.uploading && (
                <div className="bg-white border border-[#1e1f23]/10 rounded-2xl p-2.5">
                  <div className="flex justify-between text-[11px] font-mono mb-1.5">
                    <span className="truncate pr-2">{uploadState.filename}</span>
                    <span>{uploadState.percent}%</span>
                  </div>
                  <div className="h-[5px] bg-[#eceae2] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1e1f23] rounded-full transition-all"
                      style={{ width: `${uploadState.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* 超薄剪贴条 */}
              <div
                className="rounded-full py-1.5 pr-1.5 pl-3 border border-amber-500/25 flex items-center justify-between gap-2"
                style={{
                  background: 'linear-gradient(90deg, rgba(254, 243, 199, 0.65), rgba(255, 255, 255, 0.92))'
                }}
              >
                <Copy className="w-3.5 h-3.5 text-[#92400e] flex-shrink-0" />
                <span
                  onClick={() => setClipModalOpen(true)}
                  className="font-mono text-[11px] text-[#1e1f23] truncate flex-1 cursor-pointer"
                >
                  {clipSnippet}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(clipSnippet)}
                  className="w-[26px] h-[26px] rounded-full border border-[#1e1f23]/15 bg-white text-[#1e1f23] flex items-center justify-center flex-shrink-0"
                  aria-label="复制"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>

              {/* Touch File Cards */}
              {filteredFiles.map((file) => {
                const canPreview = PREVIEWABLE_TYPES.has(file.file_type)
                return (
                  <article
                    key={file.id}
                    className="bg-white/88 backdrop-blur-md border border-white rounded-[18px] p-3 shadow-sm flex flex-col gap-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileVisualBadge
                        file={file}
                        variant="sunlit"
                        sizeClass="w-[42px] h-[42px]"
                        onPreview={() => setPreviewFile(file)}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-[13.5px] font-semibold text-[#1e1f23] truncate">
                          {file.filename}
                        </div>
                        <div className="text-[11px] text-[#5c5e66] font-mono mt-0.5">
                          {formatFileSize(file.file_size)} · {file.uploader_name || '匿名'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1e1f23]/8">
                      <span
                        className={`text-[10.5px] font-mono font-semibold px-2.5 py-0.5 rounded-full ${
                          file.is_expired
                            ? 'bg-red-100 text-red-700'
                            : file.file_type === 'image'
                              ? 'bg-[#dcfce7] text-[#166534]'
                              : file.file_type === 'text'
                                ? 'bg-[#fef3c7] text-[#92400e]'
                                : 'bg-[#ede9fe] text-[#5b21b6]'
                        }`}
                      >
                        {getCompactTTL(file)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {canPreview && (
                          <button
                            type="button"
                            onClick={() => setPreviewFile(file)}
                            className="w-8 h-8 rounded-full border border-[#1e1f23]/15 bg-white text-[#5c5e66] flex items-center justify-center"
                            aria-label="预览"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => downloadFile(file)}
                          className="w-8 h-8 rounded-full bg-[#1e1f23] text-white flex items-center justify-center"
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
                              desc: `确定删除「${file.filename}」？`
                            })
                          }
                          className="w-8 h-8 rounded-full border border-red-500/25 bg-red-50 text-red-600 flex items-center justify-center"
                          aria-label="删除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}

              {filteredFiles.length === 0 && !loadingFiles && (
                <div className="text-center py-8 text-xs text-[#8c8f98]">暂无共享文件</div>
              )}

              {/* Bottom Obsidian Dark Mini QR Card */}
              <div className="bg-[#1e1f23] text-white rounded-[20px] p-3.5 flex items-center justify-between gap-3 shadow-md">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold text-white">
                    <span className="text-[#10b981]">● {onlineCount}</span>
                    <span className="truncate">{latestNodeText || 'LAN'}</span>
                  </div>
                  <div className="grid grid-cols-8 gap-1 mt-2 max-w-[110px]">
                    {MOBILE_DOT_PATTERN.map((lit, i) => (
                      <span
                        key={i}
                        className={`w-[7px] h-[7px] rounded-full ${
                          lit ? 'bg-[#fcd34d] shadow-[0_0_6px_rgba(252,211,77,0.45)]' : 'bg-white/15'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="w-10 h-10 rounded-full bg-[#fcd34d] text-[#1e1f23] flex items-center justify-center flex-shrink-0"
                  aria-label="扫码"
                >
                  <QrCode className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col">
              <div ref={chatScrollRef} className="ls-scroll flex-1 min-h-0 overflow-y-auto px-3.5 pb-3 flex flex-col gap-2">
                {messages.map((m) => {
                  const isMine = m.sender_name === ws.senderName
                  return (
                    <div
                      key={m.id}
                      className={`rounded-2xl p-3 border flex gap-2.5 ${
                        isMine ? 'bg-[#1e1f23] border-[#1e1f23] text-white' : 'bg-white/90 border-[#1e1f23]/10'
                      }`}
                    >
                      <div
                        className={`w-[30px] h-[30px] rounded-full flex items-center justify-center text-[11.5px] font-bold flex-shrink-0 ${
                          isMine ? 'bg-[#fcd34d] text-[#1e1f23]' : 'bg-[#1e1f23] text-[#fcd34d]'
                        }`}
                      >
                        {(m.sender_name || '匿').slice(0, 1)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <strong className="text-xs">{m.sender_name || '匿名用户'}</strong>
                          <span className={`text-[10.5px] font-mono ${isMine ? 'text-[#fcd34d]' : 'text-[#8c8f98]'}`}>
                            {formatTime(m.send_time)}
                          </span>
                        </div>
                        <div className={`text-xs leading-relaxed break-words ${isMine ? 'text-[#f4f3ee]' : 'text-[#1e1f23]'}`}>
                          {renderMessageLinks(m.content, 'sunlit', isMine)}
                        </div>
                        {m.message_type === 'file' && m.file_name && (
                          <button
                            type="button"
                            onClick={() => openChatAttachmentPreview(m)}
                            className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11.5px] ${
                              isMine ? 'bg-white/15 text-white' : 'bg-[#f4f3ee] text-[#1e1f23]'
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            <span>{m.file_name}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
                {messages.length === 0 && (
                  <div className="text-center py-8 text-xs text-[#8c8f98]">暂无即时留言</div>
                )}
              </div>

              <form
                onSubmit={handleChatSubmit}
                className="flex-shrink-0 px-3.5 pt-2 pb-3 bg-[#f4f3ee]/90 backdrop-blur-md border-t border-[#1e1f23]/8"
              >
                <div className="flex items-center gap-2 bg-white border border-[#1e1f23]/15 rounded-full py-1.5 pr-1.5 pl-3 shadow-sm">
                  <button
                    type="button"
                    onClick={() => chatAttachRef.current?.click()}
                    className="text-[#5c5e66]"
                    aria-label="发送附件"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="输入留言..."
                    className="flex-1 min-w-0 border-none outline-none bg-transparent text-[13px] text-[#1e1f23]"
                  />
                  <button
                    type="submit"
                    className="w-8 h-8 rounded-full bg-[#1e1f23] text-white flex items-center justify-center flex-shrink-0"
                    aria-label="发送"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-40" onClick={() => setDrawerOpen(false)} />
        )}
        <aside
          className={`fixed top-0 left-0 bottom-0 w-[284px] max-w-[82vw] bg-[#f6f4ec] border-r border-[#1e1f23]/15 p-4 flex flex-col gap-3.5 z-50 transition-transform duration-200 ${
            drawerOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrandLogo className="w-[22px] h-[22px] rounded-md" />
              <strong className="text-[15px]">频道</strong>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="w-[30px] h-[30px] rounded-full bg-white border border-[#1e1f23]/10 flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white/85 border border-[#1e1f23]/10 rounded-[18px] p-3 flex flex-col gap-1.5">
            {channels.map((ch) => {
              const active = currentChannel === ch
              const label = ch === 'default' ? '默认共享' : ch
              return (
                <div key={ch} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      joinChannel(ch)
                      setDrawerOpen(false)
                    }}
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs font-medium flex items-center justify-between border ${
                      active
                        ? 'bg-[#fcd34d] border-amber-500/45 text-[#5c3204] font-bold'
                        : 'bg-white/75 border-[#1e1f23]/10 text-[#5c5e66]'
                    }`}
                  >
                    <span className="truncate">{label}</span>
                  </button>
                  {ch !== 'default' && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false)
                        setDeleteTarget({
                          type: 'channel',
                          name: ch,
                          title: `删除频道「${label}」`,
                          desc: '该频道下文件与留言将被清理。'
                        })
                      }}
                      className="w-7 h-7 rounded-full text-red-500 hover:bg-red-50 flex items-center justify-center flex-shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )
            })}
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false)
                setChannelModal({ open: true, mode: 'create', target: '' })
              }}
              className="mt-1 rounded-full bg-[#1e1f23] text-white py-2 text-xs font-semibold flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新建</span>
            </button>
          </div>

          <div className="mt-auto bg-[#1e1f23] text-white rounded-[18px] p-3">
            <div className="flex justify-between text-xs font-semibold">
              <span>存储</span>
              <span className="font-mono text-[#fcd34d]">{storagePercent}%</span>
            </div>
            <div className="h-1.5 bg-white/15 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#fcd34d] rounded-full" style={{ width: `${storagePercent}%` }} />
            </div>
            <div className="text-[11px] font-mono text-white/60 mt-1.5">
              {totalFormatted} / 5.0 GB
            </div>
          </div>
        </aside>
      </div>

      {renderModals()}
    </div>
  )
}

export default SunlitLayout
