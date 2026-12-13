import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronRight, Earth, Heart, Menu, Search, Sparkles, X } from 'lucide-react'
import { Logo } from './Logo'
import { Modal } from './Modal'
import { SearchBox } from './SearchBox'
import { findStore, openAssistant, useFavorites } from '../lib/store'

const navItems = [
  { to: '/', label: '首页' },
  { to: '/find', label: '帮我找目的地' },
  { to: '/destinations', label: '浏览目的地' },
  { to: '/attractions', label: '浏览景点' },
  { to: '/globe', label: '地球仪' },
  { to: '/about', label: '关于此程' },
]

/** G1 / G2：各页共用同一套导航，搜索框按需展开。 */
export function Header() {
  const { pathname, search, key } = useLocation()
  const [panel, setPanel] = useState<'search' | 'menu' | null>(null)
  const favCount = useFavorites().length
  const close = () => setPanel(null)
  useEffect(() => setPanel(null), [key])

  const ask = () => {
    const [, type, slug] = pathname.split('/')
    if (slug && (type === 'destinations' || type === 'attractions')) {
      openAssistant({ kind: type === 'destinations' ? 'destination' : 'attraction', slug })
    } else {
      const { draft, submitted } = findStore.get()
      openAssistant({ kind: 'find', conditions: pathname === '/find/results' && submitted ? submitted : draft })
    }
  }
  return (
    <header data-block="G1" className="site-header sticky bg-surface">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        跳到正文
      </a>
      <div className="container-page flex h-full items-center justify-between gap-3">
        <Link to="/" aria-label="此程 Tripscape 首页" className="brand-logo flex shrink-0"><Logo height={21} /></Link>
        <nav aria-label="主导航" className="hidden h-full nav:block">
          <ul className="top-links">
            {navItems.map(({ to, label }) => (
              <li key={to}>
                <NavLink to={to}>{to === '/globe' && <Earth size={17} aria-hidden="true" />}{label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header-tools flex items-center gap-0.5 sm:gap-2">
          <button data-block="G2" type="button" className="icon-btn" aria-label="打开搜索框" aria-haspopup="dialog" onClick={() => setPanel('search')}>
            <Search size={20} />
          </button>
          <NavLink to="/favorites" className="saved-link relative flex h-11 items-center justify-center gap-1.5" aria-label={`我的收藏${favCount ? `，已收藏 ${favCount} 项` : ''}`}>
            <Heart size={20} aria-hidden="true" />
            <span className="hidden xl:inline">我的收藏</span>
            {favCount > 0 && <span className="fav-count">{favCount}</span>}
          </NavLink>
          <button type="button" onClick={ask} className="header-assistant btn btn-primary" aria-label="打开 AI 助手" aria-haspopup="dialog">
            <Sparkles size={17} aria-hidden="true" /><span>AI 助手</span>
          </button>
          <button type="button" className="icon-btn nav:hidden" aria-label="打开导航菜单" aria-haspopup="dialog" aria-expanded={panel === 'menu'} onClick={() => setPanel('menu')}>
            <Menu size={22} />
          </button>
        </div>
      </div>
      {panel === 'menu' && (
        <Modal titleId="nav-title" close={close} className="mobile-menu">
          <div className="flex h-16 items-center justify-between border-b border-line">
            <h2 id="nav-title" className="flex"><Logo height={18} /></h2>
            <button type="button" aria-label="关闭导航菜单" className="icon-btn" onClick={close}><X size={22} /></button>
          </div>
          <nav aria-label="主导航">
            {[...navItems, { to: '/favorites', label: '我的收藏' }, { to: '/compare', label: '目的地对比' }].map(({ to, label }) => (
              <NavLink key={to} to={to} onClick={close} className="flex min-h-[58px] items-center justify-between border-b border-line text-lg font-medium aria-[current=page]:text-brand">
                {label}<ChevronRight size={18} className="text-ink-3" />
              </NavLink>
            ))}
          </nav>
        </Modal>
      )}
      {panel === 'search' && (
        <Modal titleId="search-title" close={close} className="search-dialog">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="search-title" className="t-h3">搜索目的地与景点</h2>
            <button type="button" aria-label="关闭搜索" className="icon-btn" onClick={close}><X size={20} /></button>
          </div>
          <SearchBox initial={pathname === '/search' ? new URLSearchParams(search).get('q') ?? '' : ''} size="lg" autoFocus onDone={close} />
          <div className="mt-6 flex flex-wrap items-center gap-x-5 text-sm">
            <span className="text-ink-3">试试搜索</span>
            {['北京', '圣托里尼', '紫禁城', '罗马斗兽场'].map((word) => (
              <Link key={word} to={`/search?q=${encodeURIComponent(word)}`} className="inline-flex min-h-11 items-center hover:text-brand">{word}</Link>
            ))}
          </div>
        </Modal>
      )}
    </header>
  )
}
