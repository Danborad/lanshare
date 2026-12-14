import React, { createContext, useContext, useEffect, useState, useRef } from 'react'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'
import { getAuthToken } from '../utils/api'

const SocketContext = createContext()

export function useSocket() {
  return useContext(SocketContext)
}

export function SocketProvider({ children, enabled = true }) {
  const [socket, setSocket] = useState(null)
  const [connected, setConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState(0)
  const [currentChannel, setCurrentChannel] = useState('default')
  const [authVersion, setAuthVersion] = useState(0)
  const currentChannelRef = useRef('default')

  useEffect(() => {
    currentChannelRef.current = currentChannel
  }, [currentChannel])

  // 监听认证令牌变更（如设置页修改/开启密码后自动重连 Socket）
  useEffect(() => {
    const handleAuthChanged = () => setAuthVersion(v => v + 1)
    window.addEventListener('lanshare-auth-changed', handleAuthChanged)
    return () => window.removeEventListener('lanshare-auth-changed', handleAuthChanged)
  }, [])

  useEffect(() => {
    if (!enabled) {
      setSocket(null)
      setConnected(false)
      setOnlineUsers(0)
      return
    }

    const token = getAuthToken()
    const socketInstance = io('/', {
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
      query: token ? { token } : undefined,
    })

    let intentionalClose = false

    socketInstance.on('connect', () => {
      setConnected(true)
      // 首次连接及断线重连后自动回到用户当前所在频道
      socketInstance.emit('join_channel', { channel: currentChannelRef.current || 'default' })
    })

    socketInstance.on('online_users', (data) => {
      if (data && typeof data.count === 'number') {
        setOnlineUsers(data.count)
      }
    })

    socketInstance.on('disconnect', () => {
      setConnected(false)
      if (!intentionalClose) {
        toast.error('与服务器断开连接')
      }
    })

    socketInstance.on('connect_error', (error) => {
      console.error('连接错误:', error)
      if (!intentionalClose) {
        toast.error('连接服务器失败')
      }
    })

    setSocket(socketInstance)

    return () => {
      intentionalClose = true
      socketInstance.disconnect()
    }
  }, [enabled, authVersion])

  const joinChannel = (channel) => {
    if (currentChannel === channel) return
    if (socket) {
      socket.emit('leave_channel', { channel: currentChannel })
      socket.emit('join_channel', { channel })
    }
    setCurrentChannel(channel)
  }

  return (
    <SocketContext.Provider value={{
      socket,
      connected,
      onlineUsers,
      currentChannel,
      joinChannel
    }}>
      {children}
    </SocketContext.Provider>
  )
}