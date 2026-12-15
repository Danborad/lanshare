import React from 'react'
import ReactDOM from 'react-dom/client'
// 为旧版 WebView（如 Android 5.1 Chrome<42）补齐 fetch，已支持 fetch 的浏览器自动跳过
import 'whatwg-fetch'
import App from './App.jsx'
import './index.css'
import './styles/themes.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)