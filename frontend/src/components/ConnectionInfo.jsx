import React, { useState, useEffect, useRef } from 'react'
import {
  Copy,
  QrCode,
  Wifi,
  Check,
  Smartphone,
  Monitor,
  RefreshCw,
  ChevronDown,
  Network,
  X,
  Radio,
  Globe
} from 'lucide-react'
import { systemAPI } from '../utils/api'
import { copyToClipboard } from '../utils'
import toast from 'react-hot-toast'

const ConnectionInfo = ({ isMobile = false, onClose, onlineUsers = 0, totalFiles = 0 }) => {
  const [systemInfo, setSystemInfo] = useState(null)
  const [availableIPs, setAvailableIPs] = useState([])
  const [selectedIP, setSelectedIP] = useState('')
  const [currentQRCode, setCurrentQRCode] = useState('')
  const [currentURL, setCurrentURL] = useState('')
  const [copied, setCopied] = useState(false)
  const [showQR, setShowQR] = useState(true)
  const [showIPDropdown, setShowIPDropdown] = useState(false)
  const [loading, setLoading] = useState(false)
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const dropdownRef = useRef(null)

  // 点击外部收起 IP 下拉框 + ESC 关闭弹窗
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowIPDropdown(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowIPDropdown(false)
        setQrModalOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const loadSystemInfo = async () => {
    try {
      setLoading(true)
      const info = await systemAPI.getInfo()
      setSystemInfo(info)

      let ips = [...(info.available_ips || [])]

      // 自动检测当前浏览器访问地址，若为内网穿透域名或外部直连 IPv6，自动置顶支持
      if (typeof window !== 'undefined' && window.location) {
        let currentHost = window.location.hostname
        if (currentHost.startsWith('[') && currentHost.endsWith(']')) {
          currentHost = currentHost.slice(1, -1)
        }
        const isLocal = ['localhost', '127.0.0.1', '::1'].includes(currentHost)
        
        if (!isLocal && currentHost) {
          const isIpv6 = currentHost.includes(':')
          const exists = ips.some(item => item.ip === currentHost)
          if (!exists) {
            ips.unshift({
              ip: currentHost,
              name: isIpv6 ? '当前访问 (公网IPv6)' : '当前访问 (穿透域名/直连)',
              type: isIpv6 ? 'ipv6' : 'external'
            })
          }
        }
      }

      setAvailableIPs(ips)
      
      if (!selectedIP) {
        let currentHost = window.location?.hostname || ''
        if (currentHost.startsWith('[') && currentHost.endsWith(']')) {
          currentHost = currentHost.slice(1, -1)
        }
        const isNotLocal = currentHost && !['localhost', '127.0.0.1', '::1'].includes(currentHost)
        const initialIP = (isNotLocal ? currentHost : info.recommended_ip) || (ips[0]?.ip) || 'localhost'
        setSelectedIP(initialIP)
      }
    } catch (error) {
      console.error('获取系统信息失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateQRCodeForIP = async (ip, port = 7070) => {
    try {
      let formattedUrl = ''
      const browserHost = (window.location?.hostname || '').replace(/^\[|\]$/g, '')
      const isCurrentBrowserHost = ip === browserHost

      if (ip.startsWith('http://') || ip.startsWith('https://')) {
        formattedUrl = ip
      } else if (isCurrentBrowserHost) {
        // 复用当前浏览器协议与端口，避免反代域名(80/443)被误拼接 :7070
        formattedUrl = window.location.origin
      } else {
        const effectivePort = window.location.port || port
        const portSuffix = effectivePort ? `:${effectivePort}` : ''
        if (ip.includes(':') && !ip.startsWith('[')) {
          formattedUrl = `${window.location.protocol}//[${ip}]${portSuffix}`
        } else {
          formattedUrl = `${window.location.protocol}//${ip}${portSuffix}`
        }
      }

      const result = await systemAPI.generateQRCode(ip, port, formattedUrl)
      setCurrentQRCode(result.qr_code)
      setCurrentURL(result.url || formattedUrl)
    } catch (error) {
      console.error('生成二维码失败:', error)
    }
  }

  const handleIPChange = async (ip) => {
    setSelectedIP(ip)
    setShowIPDropdown(false)
    await generateQRCodeForIP(ip, systemInfo?.port || 7070)
    toast.success(`已切换广播节点: ${ip}`)
  }

  const getIPTypeIcon = (type) => {
    switch (type) {
      case 'ipv6':
        return <Globe className="w-3.5 h-3.5 text-indigo-500" />
      case 'external':
        return <Radio className="w-3.5 h-3.5 text-sky-500" />
      case 'lan':
      case 'interface':
        return <Wifi className="w-3.5 h-3.5 text-emerald-500" />
      case 'host':
        return <Monitor className="w-3.5 h-3.5 text-blue-500" />
      case 'docker':
        return <Network className="w-3.5 h-3.5 text-purple-500" />
      default:
        return <Radio className="w-3.5 h-3.5 text-primary" />
    }
  }

  useEffect(() => {
    loadSystemInfo()
  }, [])

  useEffect(() => {
    if (systemInfo && selectedIP) {
      generateQRCodeForIP(selectedIP, systemInfo?.port || 7070)
    }
  }, [systemInfo, selectedIP])

  useEffect(() => {
    if (systemInfo && !selectedIP) {
      const recommendedIP = systemInfo.recommended_ip || 
        (systemInfo.available_ips && systemInfo.available_ips.length > 0 ? systemInfo.available_ips[0].ip : null)
      if (recommendedIP) {
        setSelectedIP(recommendedIP)
        setAvailableIPs(systemInfo.available_ips || [])
      }
    }
  }, [systemInfo])

  const handleCopyUrl = async () => {
    if (!currentURL) return
    try {
      await copyToClipboard(currentURL)
      setCopied(true)
      toast.success('局域网访问地址已复制')
      setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      toast.error('复制失败')
    }
  }

  if (loading || !systemInfo) {
    return (
      <div className={`bg-card/70 border-l border-border/70 p-5 ${isMobile ? 'w-full h-full' : 'w-72 md:w-80'}`}>
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-muted rounded w-1/2" />
          <div className="h-16 bg-muted rounded-xl" />
          <div className="h-32 bg-muted rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className={`bg-card/70 backdrop-blur-xl border-l border-border/70 flex flex-col ${
      isMobile ? 'w-full h-full' : 'w-72 md:w-80 h-full'
    }`}>
      {/* 头部面板标题 */}
      <div className="p-4 border-b border-border/70 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Radio className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-xs md:text-sm text-foreground tracking-tight">网络节点与互联</h3>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={loadSystemInfo}
            disabled={loading}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="刷新网络检测"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {isMobile && onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4">
        {/* IP选择器卡片 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
            <span>当前广播 IP</span>
            <span className="font-mono text-emerald-500">● 活跃</span>
          </div>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowIPDropdown(!showIPDropdown)}
              className="w-full bg-muted/40 hover:bg-muted/70 border border-border/80 rounded-xl p-2.5 flex items-center justify-between transition-colors shadow-xs"
            >
              <div className="flex items-center space-x-2 min-w-0">
                {getIPTypeIcon(availableIPs.find(ip => ip.ip === selectedIP)?.type)}
                <span className="font-mono text-xs font-semibold text-foreground truncate">{selectedIP}</span>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 ${showIPDropdown ? 'rotate-180' : ''}`} />
            </button>

            {/* 下拉列表 */}
            {showIPDropdown && (
              <div className="absolute top-full left-0 right-0 z-20 mt-1 bg-popover/95 backdrop-blur-md border border-border/80 rounded-xl shadow-xl overflow-hidden max-h-48 overflow-y-auto custom-scrollbar">
                {availableIPs.map((ipInfo, index) => (
                  <button
                    key={index}
                    onClick={() => handleIPChange(ipInfo.ip)}
                    className={`w-full p-2.5 text-left text-xs hover:bg-accent transition-colors flex items-center justify-between ${
                      selectedIP === ipInfo.ip ? 'bg-primary/10 text-primary font-medium' : 'text-foreground'
                    }`}
                  >
                    <div className="flex items-center space-x-2 min-w-0">
                      {getIPTypeIcon(ipInfo.type)}
                      <div className="truncate">
                        <div className="font-mono text-xs">{ipInfo.ip}</div>
                        <div className="text-[10px] text-muted-foreground">{ipInfo.name}</div>
                      </div>
                    </div>
                    {selectedIP === ipInfo.ip && <Check className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 局域网快捷复制卡片 */}
        <div className="p-3 bg-muted/30 border border-border/70 rounded-xl space-y-2">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>访问链接</span>
            <span className="font-mono text-[10px]">
              {currentURL.startsWith('https://') ? 'HTTPS' : 'HTTP'}
            </span>
          </div>
          <div className="flex items-center justify-between p-2 bg-background border border-border/60 rounded-lg">
            <code className="text-xs font-mono text-foreground select-all truncate mr-2">
              {currentURL}
            </code>
            <button
              onClick={handleCopyUrl}
              className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors flex-shrink-0"
              title="复制访问地址"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* 扫码互联二维码卡片 */}
        <div className="border border-border/70 rounded-xl overflow-hidden bg-muted/20">
          <button
            onClick={() => setShowQR(!showQR)}
            className="w-full p-3 flex items-center justify-between hover:bg-muted/40 transition-colors"
          >
            <div className="flex items-center space-x-2">
              <QrCode className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">手机扫码极速互传</span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 ${showQR ? 'rotate-180' : ''}`} />
          </button>

          {showQR && currentQRCode && (
            <div className="p-3.5 pt-1 text-center border-t border-border/40 bg-card/40">
              <div 
                onClick={() => setQrModalOpen(true)}
                className="group relative inline-block cursor-pointer p-2 rounded-xl bg-slate-100 dark:bg-slate-200/90 border border-border/60 dark:border-white/10 shadow-sm hover:shadow-md transition-all my-1"
                title="点击放大二维码"
              >
                <img
                  src={currentQRCode}
                  alt="扫码访问 LanShare"
                  className="w-28 h-28 mx-auto block rounded-lg mix-blend-multiply"
                />
                <div className="absolute inset-0 bg-primary/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-medium bg-background/90 text-foreground px-2 py-0.5 rounded-full shadow-sm">点击放大</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                手机相机扫码免 App 直接互联
              </p>
            </div>
          )}
        </div>

        {/* 使用提示卡片 */}
        <div className="p-3 bg-card border border-border/70 rounded-xl text-xs space-y-2.5">
          <div className="font-semibold text-[11px] text-muted-foreground uppercase tracking-wider">
            多端协同说明
          </div>
          <div className="flex items-start space-x-2 text-muted-foreground text-[11px]">
            <Monitor className="w-3.5 h-3.5 text-blue-500 mt-0.5 flex-shrink-0" />
            <span>电脑端：浏览器直接访问上方局域网 IP。</span>
          </div>
          <div className="flex items-start space-x-2 text-muted-foreground text-[11px]">
            <Smartphone className="w-3.5 h-3.5 text-emerald-500 mt-0.5 flex-shrink-0" />
            <span>手机端：扫描二维码，无需安装客户端。</span>
          </div>
        </div>
      </div>

      {/* 底部统计 */}
      <div className="p-3 border-t border-border/70 bg-card/30 flex items-center justify-between text-xs font-mono text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${onlineUsers > 0 ? 'bg-emerald-500' : 'bg-muted-foreground/40'}`} />
          <span>在线 {onlineUsers} 台</span>
        </span>
        <span className="text-primary font-medium">{totalFiles} 个文件归档</span>
      </div>

      {/* 二维码放大弹窗 */}
      {qrModalOpen && currentQRCode && (
        <div 
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setQrModalOpen(false)}
        >
          <div 
            className="bg-card border border-border rounded-2xl p-6 max-w-xs w-full shadow-2xl text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-border/60">
              <span className="text-xs font-semibold text-foreground">手机扫码极速互传</span>
              <button onClick={() => setQrModalOpen(false)} className="p-1 rounded-md text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>
            
            <div className="p-3 bg-white rounded-xl inline-block shadow-md border border-border/60 mx-auto">
              <img src={currentQRCode} alt="QR Code" className="w-52 h-52 block" />
            </div>

            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-mono font-medium text-foreground">{currentURL}</p>
              <p className="text-[11px]">确保手机已连接同一局域网 WiFi</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ConnectionInfo