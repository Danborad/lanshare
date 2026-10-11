import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import legacy from '@vitejs/plugin-legacy'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    // 兼容旧版安卓 WebView（Android 5.1 等）：自动生成 ES5 + Polyfill 的 nomodule 降级包
    legacy({
      targets: ['chrome >= 49', 'android >= 5.1', 'safari >= 10', 'ios >= 10', 'firefox >= 52', 'edge >= 79'],
      modernPolyfills: true,
      renderLegacyChunks: true,
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  css: {
    devSourcemap: true,
    preprocessorOptions: {
      css: {
        // 支持TailwindCSS的@指令
        charset: false,
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://localhost:7070',
        changeOrigin: true,
      },
      '/socket.io': {
        target: process.env.VITE_BACKEND_URL || 'http://localhost:7070',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          utils: ['axios', 'socket.io-client'],
        },
      },
    },
  },
})