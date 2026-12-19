import { lazy, type ComponentType } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'

/** 路由懒加载；分包加载失败时重试一次，仍失败则由 PageErrorBoundary 显示“加载失败”状态 */
function page<T extends ComponentType>(load: () => Promise<{ default: T }>) {
  return lazy(() => load().catch(() => new Promise<{ default: T }>((res, rej) => setTimeout(() => load().then(res, rej), 800))))
}

const Home = page(() => import('./pages/Home'))
const Install = page(() => import('./pages/Install'))
const Guide = page(() => import('./pages/Guide'))
const Find = page(() => import('./pages/Find'))
const FindResults = page(() => import('./pages/FindResults'))
const Destinations = page(() => import('./pages/Destinations'))
const DestinationDetail = page(() => import('./pages/DestinationDetail'))
const Attractions = page(() => import('./pages/Attractions'))
const AttractionDetail = page(() => import('./pages/AttractionDetail'))
const Search = page(() => import('./pages/Search'))
const Compare = page(() => import('./pages/Compare'))
const Favorites = page(() => import('./pages/Favorites'))
const About = page(() => import('./pages/About'))
const Globe = page(() => import('./pages/Globe'))
const NotFound = page(() => import('./pages/NotFound'))

// 页面编号 ↔ 路由（README 有完整对照表）
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} /> {/* P0 首页 */}
        <Route path="install" element={<Install />} />
        <Route path="guide" element={<Guide />} /> {/* 开场邀请与使用指南页 */}
        <Route path="find" element={<Find />} /> {/* P1 帮我找目的地 */}
        <Route path="find/results" element={<FindResults />} /> {/* P1.1 推荐结果 */}
        <Route path="destinations" element={<Destinations />} /> {/* P2 浏览目的地 */}
        <Route path="destinations/:slug" element={<DestinationDetail />} /> {/* P2.1 目的地详情 */}
        <Route path="attractions" element={<Attractions />} /> {/* P3 浏览景点 */}
        <Route path="attractions/:slug" element={<AttractionDetail />} /> {/* P3.1 景点详情 */}
        <Route path="search" element={<Search />} /> {/* P4 搜索结果 */}
        <Route path="compare" element={<Compare />} /> {/* P5 目的地对比 */}
        <Route path="favorites" element={<Favorites />} /> {/* P6 我的收藏 */}
        <Route path="about" element={<About />} /> {/* P7 关于此程 */}
        <Route path="globe" element={<Globe />} /> {/* P8 地球仪（按地图浏览） */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
