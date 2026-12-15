import React, { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext()

export const UI_STYLES = [
  { id: 'default', name: '经典默认', desc: '双栏工作台 · 明暗切换' },
  { id: 'sunlit', name: '暖阳便当', desc: '米金轻盈 · 纯图标极简' },
  { id: 'aurora', name: '曜石星云', desc: '暗黑星云 · 蓝靛金渐变' }
]

const VALID_STYLES = new Set(UI_STYLES.map((s) => s.id))

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('theme')
      return saved === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  const [uiStyle, setUiStyleState] = useState(() => {
    try {
      const saved = localStorage.getItem('lanshare_ui_style')
      return VALID_STYLES.has(saved) ? saved : 'default'
    } catch {
      return 'default'
    }
  })

  const setUiStyle = (nextStyle) => {
    if (VALID_STYLES.has(nextStyle)) {
      setUiStyleState(nextStyle)
    }
  }

  useEffect(() => {
    try {
      localStorage.setItem('theme', theme)
      localStorage.setItem('lanshare_ui_style', uiStyle)
    } catch {
      // 忽略存储限制
    }

    const root = document.documentElement
    root.dataset.uiStyle = uiStyle

    // 曜石星云固定配合暗色模态框，暖阳便当固定配合亮色模态框，经典默认跟随明暗开关
    const useDarkClass = uiStyle === 'aurora' || (uiStyle === 'default' && theme === 'dark')
    if (useDarkClass) {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme, uiStyle])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, uiStyle, setUiStyle, UI_STYLES }}>
      {children}
    </ThemeContext.Provider>
  )
}
