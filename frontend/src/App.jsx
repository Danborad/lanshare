import React, { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import Sidebar from './components/Sidebar'
import MainContent from './components/MainContent'
import ConnectionInfo from './components/ConnectionInfo'
import MobileNav from './components/MobileNav'
import FirstTimeSetup from './components/FirstTimeSetup'
import Settings from './components/Settings'
import PasswordAuth from './components/PasswordAuth'
import { ThemeProvider, useTheme } from './contexts/ThemeContext'
import { SocketProvider } from './contexts/SocketContext'
import SunlitLayout from './components/themes/SunlitLayout'
import AuroraLayout from './components/themes/AuroraLayout'
import { getAuthToken, clearAuthToken } from './utils/api'

function AppShell() {
  const { uiStyle } = useTheme()
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [isConnectionInfoOpen, setIsConnectionInfoOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const [stats, setStats] = useState({ onlineUsers: 0, totalFiles: 0 })
  const [showSetup, setShowSetup] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showPasswordAuth, setShowPasswordAuth] = useState(false)
  const [isSetupComplete, setIsSetupComplete] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [refreshLockEnabled, setRefreshLockEnabled] = useState(false)

  // 检测是否为移动设备
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768) // md断点
    }
    
    checkIsMobile()
    window.addEventListener('resize', checkIsMobile)
    
    return () => window.removeEventListener('resize', checkIsMobile)
  }, [])

  // 检查是否需要首次设置和密码验证
  useEffect(() => {
    const checkSetupStatus = async () => {
      try {
        const response = await fetch('/api/settings/setup-status')
        const data = await response.json()
        if (data.needsSetup) {
          setShowSetup(true)
        } else {
          setIsSetupComplete(true)
          checkPasswordRequirement()
        }
      } catch (error) {
        console.error('检查设置状态失败:', error)
        setIsSetupComplete(true)
        setIsAuthenticated(true) // 出错时允许继续访问
      }
    }

    const checkPasswordRequirement = async () => {
      try {
        const response = await fetch('/api/settings')
        const data = await response.json()
        
        // 保存刷新锁定设置
        setRefreshLockEnabled(data.refreshLockEnabled || false)
        
        if (data.passwordEnabled) {
          // 如果启用了刷新锁定，清除本地 token 并要求每次刷新重新验证
          if (data.refreshLockEnabled) {
            clearAuthToken()
            setShowPasswordAuth(true)
            return
          }

          const token = getAuthToken()
          if (token) {
            // 调用受保护接口校验签名 token 有效性
            try {
              const verifyResponse = await fetch('/api/files', {
                headers: {
                  'Authorization': `Bearer ${token}`
                }
              })
              if (verifyResponse.status === 200) {
                setIsAuthenticated(true)
              } else {
                clearAuthToken()
                setShowPasswordAuth(true)
              }
            } catch {
              clearAuthToken()
              setShowPasswordAuth(true)
            }
          } else {
            setShowPasswordAuth(true)
          }
        } else {
          setIsAuthenticated(true)
        }
      } catch (error) {
        console.error('检查密码设置失败:', error)
        setIsAuthenticated(true) // 出错时允许继续访问
      }
    }

    checkSetupStatus()
  }, [])

  // 监听令牌失效事件（例如其他设备修改密码），无需强刷页面即可平滑弹出验证
  useEffect(() => {
    const onAuthExpired = async () => {
      try {
        const response = await fetch('/api/settings')
        const data = await response.json()
        setRefreshLockEnabled(Boolean(data.refreshLockEnabled))
      } catch {}
      setIsAuthenticated(false)
      setShowPasswordAuth(true)
    }
    window.addEventListener('lanshare-auth-expired', onAuthExpired)
    return () => window.removeEventListener('lanshare-auth-expired', onAuthExpired)
  }, [])

  // 移动端关闭侧边栏
  const closeSidebar = () => setIsSidebarOpen(false)
  const closeConnectionInfo = () => setIsConnectionInfoOpen(false)
  
  // 统计数据更新
  const handleStatsUpdate = (newStats) => {
    setStats(newStats)
  }

  const handleSetupComplete = () => {
    setShowSetup(false)
    setIsSetupComplete(true)

    // 首次设置若已返回有效 token 或未启用密码，直接进入主界面，无需二次输入
    if (getAuthToken()) {
      setIsAuthenticated(true)
      return
    }

    ;(async () => {
      try {
        const response = await fetch('/api/settings')
        const data = await response.json()
        if (data.passwordEnabled) {
          setShowPasswordAuth(true)
        } else {
          setIsAuthenticated(true)
        }
      } catch (error) {
        console.error('设置完成后检查密码状态失败:', error)
        setIsAuthenticated(true)
      }
    })()
  }

  const handleAuthenticated = () => {
    setShowPasswordAuth(false)
    setIsAuthenticated(true)
  }

  return (
      <SocketProvider enabled={isSetupComplete && isAuthenticated}>
        <div className="flex h-[100dvh] bg-background text-foreground overflow-hidden">
            {/* 首次设置向导 */}
          {showSetup && <FirstTimeSetup onComplete={handleSetupComplete} />}
          
          {/* 密码验证 */}
          {showPasswordAuth && (
            <PasswordAuth
              refreshLockEnabled={refreshLockEnabled}
              onAuthenticated={handleAuthenticated}
            />
          )}
          
          {/* 设置页面 */}
          {showSettings && (
            <Settings 
              onClose={() => setShowSettings(false)} 
            />
          )}
          
          {/* 主应用界面 */}
          {isSetupComplete && isAuthenticated && (
            uiStyle === 'sunlit' ? (
              <SunlitLayout onSettingsClick={() => setShowSettings(true)} />
            ) : uiStyle === 'aurora' ? (
              <AuroraLayout onSettingsClick={() => setShowSettings(true)} />
            ) : (
              <>
                {/* 桌面端侧边栏 */}
                {!isMobile && <Sidebar onSettingsClick={() => setShowSettings(true)} />}
                
                {/* 移动端侧边栏抽屉 */}
                {isMobile && (
                  <>
                    {/* 遮罩层 */}
                    {isSidebarOpen && (
                      <div 
                        className="fixed inset-0 bg-black/50 z-40 md:hidden"
                        onClick={closeSidebar}
                      />
                    )}
                    
                    {/* 侧边栏抽屉 */}
                    <div className={`fixed left-0 top-0 h-full z-50 transform transition-transform duration-300 ease-in-out md:hidden ${
                      isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}>
                      <Sidebar isMobile={true} onClose={closeSidebar} onSettingsClick={() => setShowSettings(true)} />
                    </div>
                  </>
                )}
                
                {/* 主内容区 */}
                <div className="flex-1 flex flex-col min-w-0">
                  {/* 移动端顶部导航 */}
                  {isMobile && (
                    <MobileNav 
                      onToggleSidebar={() => setIsSidebarOpen(true)}
                      onToggleConnectionInfo={() => setIsConnectionInfoOpen(true)}
                    />
                  )}
                  
                  <MainContent onStatsUpdate={handleStatsUpdate} />
                </div>
                
                {/* 桌面端连接信息面板 */}
                {!isMobile && <ConnectionInfo onlineUsers={stats.onlineUsers} totalFiles={stats.totalFiles} />}
                
                {/* 移动端连接信息抽屉 */}
                {isMobile && (
                  <>
                    {/* 遮罩层 */}
                    {isConnectionInfoOpen && (
                      <div 
                        className="fixed inset-0 bg-black/50 z-40 md:hidden"
                        onClick={closeConnectionInfo}
                      />
                    )}
                    
                    {/* 连接信息抽屉 */}
                    <div className={`fixed right-0 top-0 h-full z-50 transform transition-transform duration-300 ease-in-out md:hidden ${
                      isConnectionInfoOpen ? 'translate-x-0' : 'translate-x-full'
                    }`}>
                      <ConnectionInfo isMobile={true} onClose={closeConnectionInfo} onlineUsers={stats.onlineUsers} totalFiles={stats.totalFiles} />
                    </div>
                  </>
                )}
              </>
            )
          )}
            
          <Toaster 
            position={isMobile ? "top-center" : "top-right"}
            toastOptions={{
              className: isMobile ? 'text-sm' : '',
            }}
          />
        </div>
      </SocketProvider>
  )
}

function App() {
  return (
    <ThemeProvider>
      <AppShell />
    </ThemeProvider>
  )
}

export default App