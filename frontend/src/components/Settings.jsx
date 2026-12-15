import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Shield, Save, Eye, EyeOff, LogOut, X, KeyRound } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { clearAuthToken, setAuthToken } from '../utils/api'
import { ThemeStyleInlinePicker } from './ThemeStyleSwitcher'

const Settings = ({ onClose }) => {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isPasswordMode, setIsPasswordMode] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPasswordVerify, setShowPasswordVerify] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [isModifyingPassword, setIsModifyingPassword] = useState(false)
  const [refreshLockEnabled, setRefreshLockEnabled] = useState(false)
  const [showRefreshLockVerify, setShowRefreshLockVerify] = useState(false)
  const [hasPasswordSet, setHasPasswordSet] = useState(false)

  // 加载当前密码设置
  useEffect(() => {
    const loadPasswordSettings = async () => {
      try {
        const response = await fetch('/api/settings')
        const data = await response.json()
        setIsPasswordMode(data.passwordEnabled || false)
        setRefreshLockEnabled(data.refreshLockEnabled || false)
        setHasPasswordSet(data.passwordEnabled || false)
      } catch (error) {
        console.error('加载密码设置失败:', error)
      }
    }
    loadPasswordSettings()
  }, [])

  // ESC 关闭弹窗（优先关闭二级验证框）
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showPasswordVerify) setShowPasswordVerify(false)
        else if (showRefreshLockVerify) setShowRefreshLockVerify(false)
        else onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showPasswordVerify, showRefreshLockVerify, onClose])

  // 处理密码模式切换
  const handlePasswordModeToggle = (newMode) => {
    if (!newMode && isPasswordMode) {
      if (hasPasswordSet) {
        setShowPasswordVerify(true)
        setCurrentPassword('')
      } else {
        setIsPasswordMode(false)
      }
    } else if (newMode && !isPasswordMode) {
      setIsPasswordMode(true)
    }
    setPassword('')
    setConfirmPassword('')
  }

  // 处理刷新锁定设置修改
  const handleRefreshLockToggle = (newValue) => {
    if (isPasswordMode && hasPasswordSet) {
      setShowRefreshLockVerify(true)
      setCurrentPassword('')
    } else {
      setRefreshLockEnabled(newValue)
    }
  }

  // 验证当前密码并关闭密码保护
  const handleVerifyAndDisable = async () => {
    if (!currentPassword) {
      toast.error('请输入当前密码')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/settings/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passwordEnabled: false,
          password: null,
          currentPassword
        })
      })

      const data = await response.json()

      if (response.ok) {
        clearAuthToken()
        toast.success('密码保护已关闭')
        setIsPasswordMode(false)
        setRefreshLockEnabled(false)
        setShowPasswordVerify(false)
        setCurrentPassword('')
        setPassword('')
        setConfirmPassword('')
        setHasPasswordSet(false)
        onClose()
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

  // 修改密码
  const handleModifyPassword = async () => {
    if (!currentPassword) {
      toast.error('请输入当前密码')
      return
    }

    if (password !== confirmPassword) {
      toast.error('两次输入的密码不一致')
      return
    }

    if (password.length < 4) {
      toast.error('密码长度至少为4位')
      return
    }

    setLoading(true)
    try {
      const modifyResponse = await fetch('/api/settings/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passwordEnabled: true,
          password,
          refreshLockEnabled,
          currentPassword
        })
      })

      const modifyData = await modifyResponse.json()

      if (modifyResponse.ok) {
        if (modifyData.token) {
          setAuthToken(modifyData.token, { persist: !refreshLockEnabled })
        }
        toast.success('密码已修改，其他设备需重新验证')
        setPassword('')
        setConfirmPassword('')
        setCurrentPassword('')
        setIsModifyingPassword(false)
        setHasPasswordSet(true)
        onClose()
      } else {
        toast.error(modifyData.error || '修改密码失败')
      }
    } catch (error) {
      console.error('修改密码失败:', error)
      toast.error('修改密码失败')
    } finally {
      setLoading(false)
    }
  }

  // 验证密码并更新刷新锁定设置（后端已保留原密码）
  const handleVerifyAndUpdateRefreshLock = async () => {
    if (!currentPassword) {
      toast.error('请输入当前密码')
      return
    }

    setLoading(true)
    try {
      const nextValue = !refreshLockEnabled
      const response = await fetch('/api/settings/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passwordEnabled: true,
          password: null,
          refreshLockEnabled: nextValue,
          currentPassword
        })
      })

      const data = await response.json()

      if (response.ok) {
        setRefreshLockEnabled(nextValue)
        setCurrentPassword('')
        setShowRefreshLockVerify(false)
        toast.success(nextValue ? '已开启刷新立即锁定' : '已关闭刷新立即锁定')
      } else {
        toast.error(data.error || '更新失败')
      }
    } catch (error) {
      console.error('更新刷新锁定设置失败:', error)
      toast.error('更新失败')
    } finally {
      setLoading(false)
    }
  }

  // 首次开启密码保护并保存
  const handleSavePassword = async () => {
    if (isPasswordMode && password !== confirmPassword) {
      toast.error('两次输入的密码不一致')
      return
    }

    if (isPasswordMode && password.length < 4) {
      toast.error('密码长度至少为4位')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/settings/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passwordEnabled: isPasswordMode,
          password: isPasswordMode ? password : null,
          refreshLockEnabled,
          currentPassword: currentPassword || undefined
        })
      })

      const data = await response.json()

      if (response.ok) {
        if (isPasswordMode && data.token) {
          setAuthToken(data.token, { persist: !refreshLockEnabled })
        } else if (!isPasswordMode) {
          clearAuthToken()
        }
        toast.success('安全设置已保存')
        setPassword('')
        setConfirmPassword('')
        setHasPasswordSet(isPasswordMode)
        onClose()
      } else {
        toast.error(data.error || '保存失败')
      }
    } catch (error) {
      console.error('保存密码设置失败:', error)
      toast.error('保存失败')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full px-3.5 py-2 pr-10 border border-border rounded-xl bg-muted/40 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5 pb-3 border-b border-border/70">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <span>安全设置</span>
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label="关闭设置"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
          {/* 界面风格选择器 */}
          <ThemeStyleInlinePicker />

          {/* 密码保护开关 */}
          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
            <label className="flex items-center justify-between cursor-pointer gap-3">
              <div className="flex flex-col">
                <span className="text-sm font-medium text-foreground">启用密码保护</span>
                <span className="text-[11px] text-muted-foreground mt-0.5">开启后所有访问、预览和下载都需要验证密码</span>
              </div>
              <div className="relative flex items-center flex-shrink-0">
                <input
                  type="checkbox"
                  checked={isPasswordMode}
                  onChange={(e) => handlePasswordModeToggle(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-11 h-6 rounded-full transition-colors ${
                  isPasswordMode ? 'bg-primary' : 'bg-muted-foreground/30'
                }`}>
                  <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform transform ${
                    isPasswordMode ? 'translate-x-5' : 'translate-x-0.5'
                  } mt-0.5`} />
                </div>
              </div>
            </label>
          </div>

          {/* 刷新立即锁定开关 */}
          {isPasswordMode && (
            <div className="p-3.5 rounded-xl bg-muted/30 border border-border/60">
              <label className="flex items-center justify-between cursor-pointer gap-3">
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-foreground">刷新立即锁定</span>
                  <span className="text-[11px] text-muted-foreground mt-0.5">启用后，每次刷新浏览器都需要重新输入密码</span>
                </div>
                <div className="relative flex items-center flex-shrink-0">
                  <input
                    type="checkbox"
                    checked={refreshLockEnabled}
                    onChange={(e) => handleRefreshLockToggle(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-11 h-6 rounded-full transition-colors ${
                    refreshLockEnabled ? 'bg-primary' : 'bg-muted-foreground/30'
                  }`}>
                    <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform transform ${
                      refreshLockEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    } mt-0.5`} />
                  </div>
                </div>
              </label>
            </div>
          )}

          {/* 已设置密码时：仅展示「修改密码」入口，不再裸露空密码框 */}
          {isPasswordMode && hasPasswordSet && !isModifyingPassword && (
            <button
              onClick={() => {
                setIsModifyingPassword(true)
                setCurrentPassword('')
                setPassword('')
                setConfirmPassword('')
              }}
              className="w-full px-4 py-2.5 border border-border rounded-xl hover:bg-muted/60 transition-colors text-xs font-medium text-foreground flex items-center justify-center gap-2"
            >
              <KeyRound className="w-3.5 h-3.5 text-primary" />
              <span>修改访问密码</span>
            </button>
          )}

          {/* 从关闭切到开启：设置新密码区域 */}
          {isPasswordMode && !hasPasswordSet && (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">设置密码</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="至少 4 位字符"
                    className={inputClass}
                    autoFocus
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
                <label className="block text-xs font-medium text-foreground mb-1.5">确认密码</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再次输入密码"
                    className={inputClass}
                    onKeyDown={(e) => e.key === 'Enter' && handleSavePassword()}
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
          )}

          {/* 修改密码区域 */}
          {isPasswordMode && hasPasswordSet && isModifyingPassword && (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">当前密码</label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="输入当前密码"
                    className={inputClass}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">新密码</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="输入新密码（至少 4 位）"
                    className={inputClass}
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
                <label className="block text-xs font-medium text-foreground mb-1.5">确认新密码</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再次输入新密码"
                    className={inputClass}
                    onKeyDown={(e) => e.key === 'Enter' && handleModifyPassword()}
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
          )}

          {/* 操作按钮 */}
          <div className="flex gap-2.5 pt-1">
            {(isModifyingPassword || (isPasswordMode && !hasPasswordSet)) && (
              <button
                onClick={isModifyingPassword ? handleModifyPassword : handleSavePassword}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-xs font-medium hover:bg-primary/90 disabled:opacity-50 shadow-sm shadow-primary/20 transition-all"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{loading ? '保存中...' : isModifyingPassword ? '确认修改' : '启用并保存'}</span>
              </button>
            )}
            {isModifyingPassword && (
              <button
                onClick={() => {
                  setIsModifyingPassword(false)
                  setPassword('')
                  setConfirmPassword('')
                  setCurrentPassword('')
                }}
                className="px-4 py-2 border border-border text-muted-foreground rounded-xl text-xs font-medium hover:text-foreground hover:bg-muted transition-colors"
              >
                取消
              </button>
            )}
            {hasPasswordSet && !isModifyingPassword && (
              <button
                onClick={() => {
                  clearAuthToken()
                  window.location.reload()
                }}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-destructive/30 text-destructive rounded-xl text-xs font-medium hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>立即锁定退出</span>
              </button>
            )}
          </div>

          {/* 提示信息 */}
          <div className="text-[11px] text-muted-foreground space-y-1 pt-1 border-t border-border/60">
            <p>• 已认证浏览器默认免密重进，仅新设备或修改密码后需要重新验证</p>
            <p>• 若在公共设备使用，建议开启「刷新立即锁定」或点击立即锁定退出</p>
          </div>
        </div>
      </motion.div>

      {/* 关闭密码保护验证模态框 */}
      {showPasswordVerify && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowPasswordVerify(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-foreground">验证当前密码</h3>
              <button
                onClick={() => setShowPasswordVerify(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                关闭密码保护需要验证当前密码，关闭后局域网内设备将可直接访问。
              </p>

              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleVerifyAndDisable()}
                  placeholder="输入当前密码"
                  className={inputClass}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex gap-2.5">
                <button
                  onClick={() => setShowPasswordVerify(false)}
                  className="flex-1 px-4 py-2 border border-border text-xs font-medium text-muted-foreground rounded-xl hover:text-foreground hover:bg-muted transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleVerifyAndDisable}
                  disabled={loading || !currentPassword}
                  className="flex-1 px-4 py-2 bg-destructive text-destructive-foreground text-xs font-medium rounded-xl hover:bg-destructive/90 disabled:opacity-50 transition-colors"
                >
                  {loading ? '验证中...' : '确认关闭'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* 刷新锁定验证模态框 */}
      {showRefreshLockVerify && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowRefreshLockVerify(false)}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-foreground">验证当前密码</h3>
              <button
                onClick={() => setShowRefreshLockVerify(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                修改「刷新立即锁定」设置需要验证当前密码
              </p>

              <div className="relative">
                <input
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleVerifyAndUpdateRefreshLock()}
                  placeholder="输入当前密码"
                  className={inputClass}
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex gap-2.5">
                <button
                  onClick={() => setShowRefreshLockVerify(false)}
                  className="flex-1 px-4 py-2 border border-border text-xs font-medium text-muted-foreground rounded-xl hover:text-foreground hover:bg-muted transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleVerifyAndUpdateRefreshLock}
                  disabled={loading || !currentPassword}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground text-xs font-medium rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? '验证中...' : '确认'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  )
}

export default Settings