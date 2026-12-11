import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { assistantApi } from './server/vite-plugin'

// 端口固定 3500（项目约定，不使用其他端口）；/api/assistant 由本地中间件提供（与 functions/api/assistant.ts 共用核心逻辑）
// 分包：
//  - 页头、页脚、首页只依赖 home.json（≈7 KB）与 meta，不加载城市/景点核心数据；
//  - 城市/景点核心数据（cities.core / attractions.core）由用到它的页面分包按需加载；
//  - 完整实用信息按城市 fetch /data/practical/<slug>.json；
//  - three / @react-three/* 只在地球仪（P8）与 3D 沙盘（P2.2）页面加载，单独成块便于缓存。
export default defineConfig({
  plugins: [react(), tailwindcss(), assistantApi()],
  server: { port: 3500, strictPort: true, host: '0.0.0.0' },
  preview: { port: 3500, strictPort: true, host: '0.0.0.0' },
  build: {
    // three 块（约 1.3 MB，gzip 约 360 KB）只在地球仪与 3D 沙盘页面懒加载，不影响其他页面首屏，故把警告阈值设为 1400 KB
    chunkSizeWarningLimit: 1400,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/](three|@react-three|three-stdlib|camera-controls|maath|troika|suspend-react|its-fine|zustand|meshline|stats)/ },
            { name: 'data', test: /src[\\/]data[\\/]generated[\\/](cities|attractions)\.core\.json/ },
          ],
        },
      },
    },
  },
})
