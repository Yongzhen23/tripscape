import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './lib/installation'
import './fonts'
import './index.css'
import App from './App'

if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'

// 与小组 HTML 版一致：从站点根地址进入时先打开使用指南（/guide）。
// 只在本标签页首次加载根地址时改写一次；站内点“首页”、同一会话内刷新首页、以及任何深链接都不受影响。
try {
  const GUIDED = 'tripscape:guided'
  const { pathname, search, hash } = window.location
  const root = import.meta.env.BASE_URL
  if (pathname === root && !search && !hash && !sessionStorage.getItem(GUIDED)) {
    window.history.replaceState(null, '', `${root}guide`)
  }
  sessionStorage.setItem(GUIDED, '1')
} catch {
  /* 存储不可用时按原地址打开 */
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
