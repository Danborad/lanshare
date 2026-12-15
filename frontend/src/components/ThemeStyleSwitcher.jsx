import React, { useState, useRef, useEffect } from 'react'
import { Palette, Check } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'

const StyleSwatch = ({ id }) => {
  if (id === 'sunlit') {
    return (
      <span
        className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 border border-amber-400/50"
        style={{ background: 'linear-gradient(135deg, #f4f3ee 0%, #f4e2a4 100%)' }}
      >
        <span className="w-2.5 h-2.5 rounded-full bg-[#1e1f23] shadow-sm" />
      </span>
    )
  }
  if (id === 'aurora') {
    return (
      <span
        className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 border border-indigo-400/40"
        style={{ background: 'radial-gradient(circle at 25% 25%, #1e293b, #0a0b10 75%)' }}
      >
        <span
          className="w-3 h-1.5 rounded-full"
          style={{ background: 'linear-gradient(90deg, #60a5fa, #a5b4fc, #fde047)' }}
        />
      </span>
    )
  }
  return (
    <span
      className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 border border-slate-300 dark:border-slate-700"
      style={{ background: 'linear-gradient(135deg, #f8fafc 50%, #0f172a 50%)' }}
    >
      <span className="w-2 h-2 rounded-full bg-blue-500" />
    </span>
  )
}

export const ThemeStylePopoverButton = ({
  className = '',
  align = 'bottom-right',
  tip,
  variant = 'default',
  buttonTitle = '切换界面风格'
}) => {
  const { uiStyle, setUiStyle, UI_STYLES } = useTheme()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDocDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const posClass =
    align === 'top-left'
      ? 'bottom-full left-0 mb-2'
      : align === 'right-bottom'
        ? 'left-full bottom-0 ml-2.5'
        : align === 'bottom-left'
          ? 'top-full left-0 mt-2'
          : 'top-full right-0 mt-2'

  const menuSurface =
    variant === 'aurora'
      ? 'bg-[#141722]/95 border-white/15 text-[#f3f5fa]'
      : variant === 'sunlit'
        ? 'bg-white/95 border-[#1e1f23]/15 text-[#1e1f23]'
        : 'bg-popover/95 border-border/80 text-popover-foreground'

  return (
    <div ref={wrapRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={className || 'p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors'}
        title={buttonTitle}
        aria-label={buttonTitle}
        {...(tip && !open ? { 'data-tip': tip } : {})}
      >
        <Palette className="w-4 h-4" />
      </button>

      {open && (
        <div
          className={`absolute ${posClass} w-56 rounded-2xl border backdrop-blur-xl shadow-2xl p-1.5 z-50 ${menuSurface}`}
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold opacity-60">界面风格</div>
          <div className="space-y-1">
            {UI_STYLES.map((item) => {
              const active = uiStyle === item.id
              const rowClass =
                variant === 'aurora'
                  ? active
                    ? 'bg-white/12 text-white'
                    : 'hover:bg-white/6 text-slate-300'
                  : variant === 'sunlit'
                    ? active
                      ? 'bg-[#fef3c7] text-[#1e1f23]'
                      : 'hover:bg-black/5 text-[#5c5e66]'
                    : active
                      ? 'bg-primary/10 text-primary'
                      : 'hover:bg-muted/70 text-foreground'
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setUiStyle(item.id)
                    setOpen(false)
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${rowClass}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StyleSwatch id={item.id} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.name}</div>
                      <div className="text-[10px] opacity-70 truncate">{item.desc}</div>
                    </div>
                  </div>
                  {active && <Check className="w-3.5 h-3.5 flex-shrink-0" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export const ThemeStyleInlinePicker = () => {
  const { uiStyle, setUiStyle, UI_STYLES } = useTheme()

  return (
    <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">界面风格</span>
        <span className="text-[11px] text-muted-foreground">默认保留经典布局</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {UI_STYLES.map((item) => {
          const active = uiStyle === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setUiStyle(item.id)}
              className={`p-2 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                active
                  ? 'border-primary bg-primary/10 shadow-sm'
                  : 'border-border/70 bg-card/60 hover:bg-muted/60'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <StyleSwatch id={item.id} />
                {active && <Check className="w-3.5 h-3.5 text-primary" />}
              </div>
              <div className="text-xs font-semibold text-foreground truncate">{item.name}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
