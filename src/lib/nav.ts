// 返回来源（04 导航流程：详情页“返回”回到实际进入它的页面，面包屑表示结构位置，两者分别呈现）
import { useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { destinationBySlug } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'

export interface FromState {
  from: { path: string; label: string }
}

export function labelForPath(pathname: string): string {
  if (pathname === '/') return '首页'
  if (pathname === '/find') return '帮我找目的地'
  if (pathname === '/find/results') return '推荐结果'
  if (pathname === '/destinations') return '浏览目的地'
  if (pathname === '/attractions') return '浏览景点'
  if (pathname === '/search') return '搜索结果'
  if (pathname === '/compare') return '目的地对比'
  if (pathname === '/favorites') return '我的收藏'
  if (pathname === '/about') return '关于此程'
  const d = pathname.match(/^\/destinations\/([^/]+)/)
  if (d) return destinationBySlug[d[1]]?.name ?? '目的地详情'
  const a = pathname.match(/^\/attractions\/([^/]+)/)
  if (a) return attractionBySlug[a[1]]?.name ?? '景点详情'
  return '上一页'
}

/** 当前页作为来源，传给详情页链接的 state */
export function useFromState(): FromState {
  const loc = useLocation()
  return { from: { path: loc.pathname + loc.search, label: labelForPath(loc.pathname) } }
}

/** 详情页的返回：有来源时回到来源（history 返回，保留筛选、关键词、滚动位置），否则回到所属列表 */
export function useBack(fallback: { path: string; label: string }) {
  const loc = useLocation()
  const navigate = useNavigate()
  const from = (loc.state as FromState | null)?.from
  const target = from ?? fallback
  const go = () => {
    if (from && window.history.length > 1 && loc.key !== 'default') navigate(-1)
    else navigate(target.path)
  }
  return { label: target.label, path: target.path, go, hasSource: Boolean(from) }
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · 此程 Tripscape` : '此程 Tripscape：中立的旅行目的地与景点查阅'
  }, [title])
}
