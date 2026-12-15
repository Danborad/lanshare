import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Lock, Eye, EyeOff } from 'lucide-react'
import BrandLogo from './BrandLogo'
import { toast } from 'react-hot-toast'
import { setAuthToken } from '../utils/api'

const PasswordAuth = ({ onAuthenticated, refreshLockEnabled = false }) => {
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberBrowser, setRememberBrowser] = useState(true)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!password.trim()) {
      toast.error('请输入密码')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/settings/verify-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      })

      const data = await response.json()

      if (response.ok && data.valid) {
        if (data.token) {
          setAuthToken(data.token, { persist: !refreshLockEnabled && rememberBrowser })
        }
        onAuthenticated()
        toast.success('验证成功')
      } else {
        toast.error(data.error || '密码错误')
      }
    } catch (error) {
      console.error('验证密码失败:', error)
      toast.error('验证失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 bg-background/95 backdrop-blur-md flex items-center justify-center z-50 p-4"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="bg-card border border-border/80 rounded-2xl shadow-2xl p-7 w-full max-w-md"
      >
        <div className="text-center space-y-6">
          <div className="flex flex-col items-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25">
              <Lock className="w-7 h-7" />
            </div>
            <div className="inline-flex items-center space-x-1.5 text-xs font-medium text-muted-foreground">
              <BrandLogo className="w-4 h-4 rounded-sm" />
              <span>LanShare 局域网互传</span>
            </div>
          </div>

          <div>
            <h1 className="text-xl font-bold text-foreground tracking-tight mb-1.5">
              需要密码验证
            </h1>
            <p className="text-xs text-muted-foreground">
              请输入访问密码以进入共享空间
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                className="w-full px-4 py-2.5 pr-11 border border-border rounded-xl bg-muted/40 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label={showPassword ? '隐藏密码' : '显示密码'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {!refreshLockEnabled ? (
              <label className="flex items-center justify-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberBrowser}
                  onChange={(e) => setRememberBrowser(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary/30 cursor-pointer"
                />
                <span>记住此浏览器（新设备访问仍需密码）</span>
              </label>
            ) : (
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                已开启刷新锁定，本次登录仅当前页面有效
              </p>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading || !password.trim()}
              className="w-full py-2.5 bg-primary text-primary-foreground rounded-xl font-medium text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm shadow-primary/20"
            >
              {loading ? '验证中...' : '解锁进入'}
            </motion.button>
          </form>

          <p className="text-[11px] text-muted-foreground">
            忘记密码？请联系管理员重置 data/settings.json
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}

export default PasswordAuth