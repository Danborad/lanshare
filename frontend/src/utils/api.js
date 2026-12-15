import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 60000, // 增加到60秒支持大文件预览
})

// 获取认证token（优先持久存储，兼容临时会话）
export const getAuthToken = () => {
  try {
    return localStorage.getItem('lanshare_auth') || sessionStorage.getItem('lanshare_auth')
  } catch {
    return null
  }
}

// 设置认证token（默认持久化到当前浏览器，开启刷新锁定时仅存当前会话）
export const setAuthToken = (token, { persist = true } = {}) => {
  if (!token) {
    clearAuthToken()
    return
  }
  try {
    if (persist) {
      localStorage.setItem('lanshare_auth', token)
      sessionStorage.removeItem('lanshare_auth')
    } else {
      sessionStorage.setItem('lanshare_auth', token)
      localStorage.removeItem('lanshare_auth')
    }
  } catch {
    // 忽略隐私模式下存储受限
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('lanshare-auth-changed'))
  }
}

// 清除认证token
export const clearAuthToken = () => {
  try {
    localStorage.removeItem('lanshare_auth')
    sessionStorage.removeItem('lanshare_auth')
  } catch {
    // 忽略存储访问异常
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('lanshare-auth-changed'))
  }
}

// 为浏览器直链（<a href> / window.open）补齐认证信息
// 这类请求由浏览器发起，无法附加 Authorization 请求头，需要把 token 放进 URL
export const withAuthToken = (url) => {
  const token = getAuthToken()
  if (!token || url.includes('token=')) return url
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}token=${encodeURIComponent(token)}`
}

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    console.error('API Error:', error)
    
    // 处理401未授权错误（派发失效事件，避免无休止 reload 循环）
    if (error.response?.status === 401) {
      clearAuthToken()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('lanshare-auth-expired'))
      }
    }
    
    return Promise.reject(error.response?.data || error.message)
  }
)

// 系统信息API
export const systemAPI = {
  getInfo: () => api.get('/system/info'),
  generateQRCode: (ip, port = 7070, url) => api.post('/system/qrcode', { ip, port, url }),
  getVersion: () => api.get('/system/version'),
  checkUpdate: () => api.get('/system/check-update')
}

// 文件API
export const fileAPI = {
  getFiles: (channel = 'default') => api.get(`/files?channel=${encodeURIComponent(channel)}`),
  uploadFile: (formData, onProgress, signal) => api.post('/files/upload', formData, {
    timeout: 0, // 大文件上传不设超时，防止被 axios 60s 掐断
    signal,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total))
        onProgress({
          loaded: progressEvent.loaded,
          total: progressEvent.total,
          percent,
        })
      }
    },
  }),
  downloadFile: (fileId) => withAuthToken(`/api/files/${fileId}/download`),
  previewFile: (fileId) => withAuthToken(`/api/files/${fileId}/preview`),
  deleteFile: (fileId) => api.delete(`/files/${fileId}`),
  extendExpiry: (fileId, days = 15) => api.post(`/files/${fileId}/extend`, { days }),
}

// 消息API
export const messageAPI = {
  getMessages: (channel = 'default') => api.get(`/messages?channel=${encodeURIComponent(channel)}`),
  sendMessage: (data) => api.post('/messages', data),
  deleteMessage: (messageId) => api.delete(`/messages/${messageId}`),
  sendFileMessage: (formData, onProgress, signal) => {
    return api.post('/messages/file', formData, {
      timeout: 0,
      signal,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.min(100, Math.round((progressEvent.loaded * 100) / progressEvent.total))
          onProgress({
            loaded: progressEvent.loaded,
            total: progressEvent.total,
            percent,
          })
        }
      },
    })
  }
}

// 频道管理API
export const channelAPI = {
  getChannels: () => api.get('/channels'),
  createChannel: (name) => api.post('/channels', { name }),
  deleteChannel: (name) => api.delete(`/channels/${encodeURIComponent(name)}`),
  renameChannel: (oldName, newName) => api.put(`/channels/${encodeURIComponent(oldName)}`, { name: newName }),
}

export default api