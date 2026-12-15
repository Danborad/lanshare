import React, { useState, useEffect } from 'react'
import { X, Copy, Send, Trash2, Check, Globe, Wifi, Monitor, Network, Radio, Plus } from 'lucide-react'
import { fileAPI } from '../../utils/api'

export const getFileExtLabel = (file) => {
  const name = file?.filename || file?.file_name || ''
  const parts = name.split('.')
  if (parts.length > 1) {
    return parts.pop().toUpperCase().slice(0, 4)
  }
  const typeMap = {
    image: 'IMG',
    video: 'VID',
    audio: 'AUD',
    pdf: 'PDF',
    text: 'TXT',
    document: 'DOC',
    spreadsheet: 'XLS',
    presentation: 'PPT',
    archive: 'ZIP'
  }
  return typeMap[file?.file_type] || 'FILE'
}

export const getSunlitBadgeTone = (fileType) => {
  if (fileType === 'pdf' || fileType === 'document') return 'bg-[#ede9fe] text-[#6d28d9]'
  if (fileType === 'image' || fileType === 'spreadsheet') return 'bg-[#dcfce7] text-[#15803d]'
  if (fileType === 'text' || fileType === 'archive') return 'bg-[#fef3c7] text-[#b45309]'
  return 'bg-[#e0f2fe] text-[#0369a1]'
}

export const getSunlitTtlTone = (file) => {
  if (file?.is_expired) return 'bg-red-100 text-red-700'
  if (file?.file_type === 'image') return 'bg-[#dcfce7] text-[#166534]'
  if (file?.file_type === 'text') return 'bg-[#fef3c7] text-[#92400e]'
  return 'bg-[#ede9fe] text-[#5b21b6]'
}

export const getAuroraBadgeTone = (fileType) => {
  if (fileType === 'pdf' || fileType === 'document') {
    return 'bg-red-500/15 text-red-300 border border-red-500/30'
  }
  if (fileType === 'image' || fileType === 'spreadsheet') {
    return 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
  }
  if (fileType === 'text' || fileType === 'archive') {
    return 'bg-yellow-500/15 text-yellow-200 border border-yellow-500/30'
  }
  return 'bg-blue-500/18 text-blue-300 border border-blue-500/30'
}

export const FileVisualBadge = ({ file, variant = 'sunlit', onPreview, sizeClass = 'w-10 h-10' }) => {
  const [thumbFailed, setThumbFailed] = useState(false)
  const toneClass = variant === 'aurora' ? getAuroraBadgeTone(file?.file_type) : getSunlitBadgeTone(file?.file_type)
  const radiusClass = variant === 'aurora' ? 'rounded-[11px]' : 'rounded-[13px]'

  if (file?.file_type === 'image' && !thumbFailed && file?.id) {
    return (
      <button
        type="button"
        onClick={() => onPreview && onPreview(file)}
        className={`${sizeClass} ${radiusClass} overflow-hidden flex-shrink-0 border ${
          variant === 'aurora' ? 'border-emerald-400/30' : 'border-emerald-700/20'
        } cursor-pointer`}
        title="点击预览"
      >
        <img
          src={fileAPI.previewFile(file.id)}
          alt={file.filename}
          loading="lazy"
          className="w-full h-full object-cover"
          onError={() => setThumbFailed(true)}
        />
      </button>
    )
  }

  return (
    <div
      className={`${sizeClass} ${radiusClass} flex items-center justify-center font-mono text-[10.5px] font-bold flex-shrink-0 ${toneClass}`}
    >
      {getFileExtLabel(file)}
    </div>
  )
}

export const renderMessageLinks = (text, variant = 'sunlit', isMine = false) => {
  if (!text) return null
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const parts = String(text).split(urlRegex)
  const linkClass =
    variant === 'aurora'
      ? 'text-[#93c5fd] underline underline-offset-2 break-all hover:opacity-80'
      : isMine
        ? 'text-[#fcd34d] underline underline-offset-2 break-all'
        : 'text-[#b45309] underline underline-offset-2 break-all'

  return parts.map((part, idx) =>
    /^https?:\/\//.test(part) ? (
      <a key={idx} href={part} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {part}
      </a>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  )
}

export const renderNodeIcon = (type) => {
  switch (type) {
    case 'ipv6':
      return <Globe className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
    case 'lan':
    case 'interface':
      return <Wifi className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
    case 'host':
      return <Monitor className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
    case 'docker':
      return <Network className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
    default:
      return <Radio className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
  }
}

export const getCompactNodeLabel = (item) => {
  if (!item) return { tag: 'LAN', value: '' }
  if (item.type === 'ipv6') return { tag: 'IPv6', value: item.ip }
  if (item.type === 'external') return { tag: 'HTTPS', value: item.ip }
  if (item.type === 'docker') return { tag: '容器', value: item.ip }
  return { tag: 'LAN', value: item.ip }
}

const ModalFrame = ({ open, onClose, title, variant = 'sunlit', darkQr = false, children }) => {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const isDark = variant === 'aurora' || darkQr
  const boxClass = isDark
    ? 'bg-[#141722] text-[#f3f5fa] border border-white/15'
    : 'bg-white text-[#1e1f23] border border-[#1e1f23]/10'

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className={`${boxClass} rounded-[22px] p-5 w-full max-w-md shadow-2xl max-h-[85vh] overflow-y-auto`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[15.5px] font-semibold">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
              isDark ? 'bg-white/10 hover:bg-white/20 text-slate-300' : 'bg-[#f4f3ee] hover:bg-[#e7e5dc] text-[#1e1f23]'
            }`}
            aria-label="关闭"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export const QrNodeModal = ({
  open,
  onClose,
  variant = 'sunlit',
  availableIPs = [],
  selectedIP,
  selectIP,
  currentQRCode,
  currentURL,
  onCopyUrl
}) => {
  const isSunlitDark = variant === 'sunlit'
  return (
    <ModalFrame open={open} onClose={onClose} title="扫码直连" variant={variant} darkQr={isSunlitDark}>
      {availableIPs.length > 1 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {availableIPs.map((item) => {
            const active = selectedIP === item.ip
            const { tag } = getCompactNodeLabel(item)
            return (
              <button
                key={item.ip}
                type="button"
                onClick={() => selectIP(item.ip)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-medium border transition-colors ${
                  active
                    ? variant === 'sunlit'
                      ? 'bg-[#fcd34d] text-[#1e1f23] border-[#fcd34d] font-bold'
                      : 'bg-[#3b82f6] text-white border-[#3b82f6] font-bold'
                    : 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                }`}
              >
                {tag} · {item.ip}
              </button>
            )
          })}
        </div>
      )}

      <div className="text-center bg-white/5 rounded-2xl p-4 border border-white/10">
        {currentQRCode ? (
          <div className="inline-block p-3 bg-white rounded-2xl">
            <img src={currentQRCode} alt="扫码访问" className="w-44 h-44 block rounded-lg" />
          </div>
        ) : (
          <div className="py-10 text-xs text-slate-400">二维码加载中...</div>
        )}
        <div className="mt-3 font-mono text-xs text-[#93c5fd] break-all">{currentURL}</div>
        <button
          type="button"
          onClick={() => onCopyUrl(currentURL)}
          className={`mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold ${
            variant === 'sunlit' ? 'bg-[#fcd34d] text-[#1e1f23]' : 'ls-aurora-send-btn'
          }`}
        >
          <Copy className="w-3.5 h-3.5" />
          <span>复制</span>
        </button>
      </div>
    </ModalFrame>
  )
}

export const ClipboardModal = ({
  open,
  onClose,
  variant = 'sunlit',
  pastedMessages = [],
  onSaveClip,
  onCopy,
  onSyncChat,
  onDeleteClip
}) => {
  const [draft, setDraft] = useState('')
  const isDark = variant === 'aurora'

  const handleSave = (e) => {
    e.preventDefault()
    if (!draft.trim()) return
    onSaveClip(draft)
    setDraft('')
  }

  return (
    <ModalFrame open={open} onClose={onClose} title="剪贴板" variant={variant}>
      <form onSubmit={handleSave} className="flex gap-2 mb-3">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="粘贴或输入文本片段暂存..."
          className={`flex-1 px-3 py-2 rounded-xl text-xs outline-none border ${
            isDark
              ? 'bg-[#0a0b10] border-white/15 text-white placeholder:text-slate-500'
              : 'bg-[#f4f3ee] border-[#1e1f23]/15 text-[#1e1f23]'
          }`}
          autoFocus
        />
        <button
          type="submit"
          className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${
            isDark ? 'ls-aurora-send-btn' : 'bg-[#1e1f23] text-white'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>暂存</span>
        </button>
      </form>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {pastedMessages.length === 0 ? (
          <div className="text-center py-6 text-xs opacity-60">暂无剪贴板暂存，页面任意位置 Ctrl+V 可快速捕获</div>
        ) : (
          pastedMessages.map((item) => (
            <div
              key={item.id}
              className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                isDark ? 'bg-white/5 border-white/10' : 'bg-[#f4f3ee] border-[#1e1f23]/10'
              }`}
            >
              <pre className="font-mono text-[11.5px] whitespace-pre-wrap break-all flex-1 max-h-20 overflow-y-auto">
                {item.content}
              </pre>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => onCopy(item.content)}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    isDark ? 'bg-white/10 text-slate-200 hover:bg-white/20' : 'bg-white text-[#1e1f23] border border-black/10'
                  }`}
                  title="复制"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSyncChat(item.content)
                    onClose()
                  }}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    isDark ? 'bg-blue-500/25 text-blue-200 hover:bg-blue-500/40' : 'bg-[#1e1f23] text-white'
                  }`}
                  title="同步至留言"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteClip(item.id)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-red-400 hover:bg-red-500/15"
                  title="删除"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </ModalFrame>
  )
}

export const ExtendExpiryModal = ({ fileId, onClose, onConfirm, variant = 'sunlit' }) => {
  const [days, setDays] = useState(15)
  const isDark = variant === 'aurora'

  return (
    <ModalFrame open={Boolean(fileId)} onClose={onClose} title="延长保存时间" variant={variant}>
      <div className="flex gap-2 mb-4">
        {[7, 15, 30].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              days === d
                ? isDark
                  ? 'bg-blue-500/25 border-blue-400 text-blue-200'
                  : 'bg-[#1e1f23] text-white border-[#1e1f23]'
                : isDark
                  ? 'bg-white/5 border-white/10 text-slate-300'
                  : 'bg-[#f4f3ee] border-transparent text-[#5c5e66]'
            }`}
          >
            +{d} 天
          </button>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className={`px-4 py-1.5 rounded-xl text-xs font-medium ${
            isDark ? 'bg-white/10 text-slate-300' : 'bg-[#f4f3ee] text-[#5c5e66]'
          }`}
        >
          取消
        </button>
        <button
          type="button"
          onClick={async () => {
            await onConfirm(fileId, days)
            onClose()
          }}
          className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${
            isDark ? 'ls-aurora-send-btn' : 'bg-[#1e1f23] text-white'
          }`}
        >
          确认延长
        </button>
      </div>
    </ModalFrame>
  )
}

export const ChannelModal = ({ open, onClose, initialValue = '', mode = 'create', onSubmit, variant = 'sunlit' }) => {
  const [name, setName] = useState(initialValue)
  const isDark = variant === 'aurora'

  useEffect(() => {
    setName(initialValue)
  }, [initialValue, open])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const ok = await onSubmit(name.trim())
    if (ok) onClose()
  }

  return (
    <ModalFrame open={open} onClose={onClose} title={mode === 'rename' ? '重命名频道' : '新建频道'} variant={variant}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={50}
          placeholder="输入频道名称..."
          autoFocus
          className={`w-full px-3.5 py-2.5 rounded-xl text-sm outline-none border ${
            isDark
              ? 'bg-[#0a0b10] border-white/15 text-white placeholder:text-slate-500'
              : 'bg-[#f4f3ee] border-[#1e1f23]/15 text-[#1e1f23]'
          }`}
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-1.5 rounded-xl text-xs font-medium ${
              isDark ? 'bg-white/10 text-slate-300' : 'bg-[#f4f3ee] text-[#5c5e66]'
            }`}
          >
            取消
          </button>
          <button
            type="submit"
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${
              isDark ? 'ls-aurora-send-btn' : 'bg-[#1e1f23] text-white'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>确定</span>
            </span>
          </button>
        </div>
      </form>
    </ModalFrame>
  )
}

export const ConfirmDeleteModal = ({ open, onClose, title = '确认删除', desc = '删除后无法恢复', onConfirm, variant = 'sunlit' }) => {
  const isDark = variant === 'aurora'
  return (
    <ModalFrame open={open} onClose={onClose} title={title} variant={variant}>
      <p className={`text-xs mb-4 leading-relaxed ${isDark ? 'text-slate-400' : 'text-[#5c5e66]'}`}>{desc}</p>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className={`px-4 py-1.5 rounded-xl text-xs font-medium ${
            isDark ? 'bg-white/10 text-slate-300' : 'bg-[#f4f3ee] text-[#5c5e66]'
          }`}
        >
          取消
        </button>
        <button
          type="button"
          onClick={async () => {
            await onConfirm()
            onClose()
          }}
          className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700"
        >
          删除
        </button>
      </div>
    </ModalFrame>
  )
}
