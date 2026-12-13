import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Check, GitCompareArrows, Heart } from 'lucide-react'
import { addToCompare, COMPARE_MAX, isFavorite, removeFromCompare, toggleFavorite, useCompare, useFavorites, type FavType } from '../lib/store'

/** “收藏”按钮（操作名称取标记表优选术语；已收藏时用实心图标 + 文字，不只靠颜色） */
export function FavoriteButton({ type, id, name, size = 'sm', iconOnly = false }: { type: FavType; id: string; name: string; size?: 'sm' | 'md'; iconOnly?: boolean }) {
  const favs = useFavorites()
  const on = isFavorite(favs, type, id)
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={iconOnly ? (on ? `取消收藏${name}` : `收藏${name}`) : undefined}
      title={on ? '已收藏，点击取消' : '收藏到本机'}
      onClick={() => toggleFavorite(type, id)}
      className={iconOnly ? 'photo-favorite' : `btn btn-secondary ${size === 'sm' ? 'btn-sm' : ''} ${on ? '!border-accent !bg-accent-50 !text-ink' : ''}`}
    >
      <Heart size={iconOnly ? 20 : 16} aria-hidden="true" className={on ? 'fill-accent text-accent' : ''} />
      {!iconOnly && (on ? '已收藏' : '收藏')}
    </button>
  )
}

/** “加入对比”按钮：只用于城市目的地（同层级对比），最多 3 个 */
export function CompareButton({ slug, size = 'sm' }: { slug: string; size?: 'sm' | 'md' }) {
  const list = useCompare()
  const [full, setFull] = useState(false)
  const on = list.includes(slug)
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-pressed={on}
        onClick={() => {
          if (on) removeFromCompare(slug)
          else if (!addToCompare(slug)) {
            setFull(true)
            window.setTimeout(() => setFull(false), 3200)
          }
        }}
        className={`btn btn-secondary ${size === 'sm' ? 'btn-sm' : ''}`}
        title={on ? '已在对比栏，点击移出' : '加入底部对比栏'}
      >
        {on ? <Check size={16} aria-hidden="true" /> : <GitCompareArrows size={16} aria-hidden="true" />}
        {on ? '已加入对比' : '加入对比'}
      </button>
      {full && !on && list.length >= COMPARE_MAX && createPortal(
        <span role="status" className="fixed bottom-24 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-md bg-ink px-4 py-3 text-sm text-white shadow-lg">
          最多对比 {COMPARE_MAX} 个目的地，请先移除一个。<Link to="/compare" className="ml-1 underline underline-offset-4">查看对比</Link>
        </span>,
        document.body,
      )}
    </span>
  )
}

export function DetailLink({ to, state, children = '查看详情' }: { to: string; state?: unknown; children?: React.ReactNode }) {
  return (
    <Link to={to} state={state} className="btn btn-primary btn-sm">
      {children}
    </Link>
  )
}
