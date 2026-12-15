import React from 'react'
import { motion } from 'framer-motion'
import {
  Menu,
  Info,
  Moon,
  Sun
} from 'lucide-react'
import BrandLogo from './BrandLogo'
import { ThemeStylePopoverButton } from './ThemeStyleSwitcher'
import { useSocket } from '../contexts/SocketContext'
import { useTheme } from '../contexts/ThemeContext'

const MobileNav = ({ onToggleSidebar, onToggleConnectionInfo }) => {
  const { connected } = useSocket()
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="bg-card/80 backdrop-blur-md border-b border-border/70 px-3 py-2.5 flex items-center justify-between md:hidden flex-shrink-0">
      {/* 左侧：菜单和品牌状态 */}
      <div className="flex items-center space-x-2.5">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={onToggleSidebar}
          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          aria-label="打开频道侧边栏"
        >
          <Menu className="w-5 h-5" />
        </motion.button>

        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 rounded-md overflow-hidden flex items-center justify-center flex-shrink-0">
            <BrandLogo className="w-6 h-6" />
          </div>
          <h1 className="font-bold text-sm text-foreground tracking-tight">LanShare</h1>
        </div>

        {/* 连接状态指示器 */}
        <div className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-muted/60">
          <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-500' : 'bg-destructive'}`} />
          <span className="text-[11px] text-muted-foreground">
            {connected ? '在线' : '重连中'}
          </span>
        </div>
      </div>

      {/* 右侧：主题与连接信息 */}
      <div className="flex items-center space-x-1">
        <ThemeStylePopoverButton
          align="bottom-right"
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        />

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={toggleTheme}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="切换主题"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={onToggleConnectionInfo}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="查看连接与二维码"
        >
          <Info className="w-4 h-4" />
        </motion.button>
      </div>
    </div>
  )
}

export default MobileNav