// 返回来源（04 导航流程：详情页“返回”回到实际进入它的页面，面包屑表示结构位置，两者分别呈现）
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useEffect } from 'react'

// 不直接引用数据模块（避免首页、页头为了一个返回标签加载全部数据）：
// 详情页调用 useDocumentTitle(名称) 时登记“路径 → 页面名称”，供下一页的“返回 xx”使用。
const titles = new Map<string, string>()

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
  if (pathname === '/install') return '安装此程'
  if (pathname === '/about') return '关于此程'
  if (pathname === '/globe') return '地球仪'
  const known = titles.get(pathname)
  if (known) return known
  if (pathname.startsWith('/destinations/')) return '目的地详情'
  if (pathname.startsWith('/attractions/')) return '景点详情'
  return '上一页'
}

/** 当前页作为来源，传给详情页链接的 state */
export function useFromState(): FromState {
  const loc = useLocation()
  return { from: { path: loc.pathname + loc.search, label: labelForPath(loc.pathname) } }
}

/** 原页筛选不增加历史记录。连续操作时上一次导航可能还没渲染，合并到浏览器已更新的网址上。 */
export function usePageQuery() {
  const [params, setParams] = useSearchParams()
  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search)
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k)
    setParams(next, { replace: true })
  }
  const reset = () => setParams({}, { replace: true })
  return { params, update, reset }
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

export function useDocumentTitle(title: string, label?: string) {
  const { pathname } = useLocation()
  if (title) titles.set(pathname, label ?? title)
  useEffect(() => {
    document.title = title ? `${title} · 此程 Tripscape` : '此程 Tripscape：中立的旅行目的地与景点查阅'
  }, [title])
}
