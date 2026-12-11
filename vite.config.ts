import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { assistantApi } from './server/vite-plugin'

// 端口固定 3500（项目约定，不使用其他端口）；/api/assistant 由本地中间件提供（与 functions/api/assistant.ts 共用核心逻辑）
export default defineConfig({
  plugins: [react(), tailwindcss(), assistantApi()],
  server: { port: 3500, strictPort: true, host: '0.0.0.0' },
  preview: { port: 3500, strictPort: true, host: '0.0.0.0' },
  // 爬取数据单独成块，便于浏览器缓存（数据更新不影响应用代码缓存，反之亦然）
  build: {
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'data', test: /src[\\/]data[\\/]/ }],
        },
      },
    },
  },
})
