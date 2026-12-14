import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Shield, Lock, Unlock, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { setAuthToken } from '../utils/api'

const FirstTimeSetup = ({ onComplete }) => {
  const [step, setStep] = useState(1) // 1: 选择模式, 2: 设置密码
  const [usePassword, setUsePassword] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleModeSelection = (usePwd) => {
    setUsePassword(usePwd)
    if (usePwd) {
      setStep(2)
    } else {
      handleComplete(false)
    }
  }

  const handleComplete = async (enablePwd = usePassword) => {
    if (enablePwd && password !== confirmPassword) {
      toast.error('两次输入的密码不一致')
      return
    }

    if (enablePwd && password.length < 4) {
      toast.error('密码长度至少为4位')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/settings/first-setup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          usePassword: enablePwd,
          password: enablePwd ? password : null
        })
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('设置完成！欢迎使用 LanShare')

        // 使用统一的 sessionStorage token 工具，避免首设后二次弹窗验证
        if (enablePwd && data.token) {
          setAuthToken(data.token)
        }

        onComplete()
      } else {
        toast.error(data.error || '设置失败')
      }
    } catch (error) {
      console.error('首次设置失败:', error)
      toast.error('设置失败')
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
        {step === 1 ? (
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25">
                <Shield className="w-7 h-7" />
              </div>
            </div>

            <div>
              <h1 className="text-xl font-bold text-foreground tracking-tight mb-1.5">
                欢迎使用 LanShare
              </h1>
              <p className="text-xs text-muted-foreground">
                首次启动，请选择局域网共享空间的访问模式
              </p>
            </div>

            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handleModeSelection(false)}
                disabled={loading}
                className="w-full p-4 border border-border rounded-xl bg-muted/30 hover:bg-muted/60 hover:border-primary/50 transition-all text-left"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center flex-shrink-0">
                    <Unlock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-foreground">无需密码（开放访问）</div>
                    <div className="text-xs text-muted-foreground mt-0.5">同局域网设备打开即用，适合家庭或信任网络</div>
                  </div>
                </div>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => handleModeSelection(true)}
                disabled={loading}
                className="w-full p-4 border border-border rounded-xl bg-muted/30 hover:bg-muted/60 hover:border-primary/50 transition-all text-left"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-foreground">设置访问密码（推荐）</div>
                    <div className="text-xs text-muted-foreground mt-0.5">需要验证密码才能查看、上传或下载文件</div>
                  </div>
                </div>
              </motion.button>
            </div>

            <p className="text-[11px] text-muted-foreground">
              之后可随时在左下角「安全设置」中修改
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleComplete(true)
            }}
            className="space-y-5"
          >
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-indigo-600 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/25">
                  <Lock className="w-7 h-7" />
                </div>
              </div>
              <h2 className="text-xl font-bold text-foreground tracking-tight mb-1">
                设置访问密码
              </h2>
              <p className="text-xs text-muted-foreground">
                请输入至少 4 位密码以保护共享内容
              </p>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  密码
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="至少 4 位字符"
                    autoFocus
                    className="w-full px-3.5 py-2.5 pr-10 border border-border rounded-xl bg-muted/40 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">
                  确认密码
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再次输入密码"
                    className="w-full px-3.5 py-2.5 pr-10 border border-border rounded-xl bg-muted/40 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-muted-foreground border border-border rounded-xl hover:bg-muted hover:text-foreground transition-colors"
              >
                返回
              </button>
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit"
                disabled={loading || !password || !confirmPassword}
                className="flex-1 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm shadow-primary/20 transition-all"
              >
                {loading ? '设置中...' : (
                  <>
                    <span>完成</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  )
}

export default FirstTimeSetup