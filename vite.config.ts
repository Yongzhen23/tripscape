import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 端口固定 3500（项目约定，不使用其他端口）
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 3500, strictPort: true, host: '0.0.0.0' },
  preview: { port: 3500, strictPort: true, host: '0.0.0.0' },
})
