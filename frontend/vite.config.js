import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Get API URL from environment variable or use localhost as default
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const WS_URL = API_URL.replace('http://', 'ws://').replace('https://', 'wss://')

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: API_URL,
        changeOrigin: true,
        secure: false
      },
      '/ws': {
        target: WS_URL,
        ws: true,
        changeOrigin: true,
        secure: false
      }
    },
    headers: {
      'Content-Security-Policy': `default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' 'unsafe-hashes' blob: data:; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; connect-src 'self' ${API_URL} ${WS_URL} ws://localhost:5173 http://localhost:5173; font-src 'self' data:; worker-src 'self' blob: data:; object-src 'none'; base-uri 'self';`
    }
  },
  preview: {
    port: 5173,
    host: true
  }
})

