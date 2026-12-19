import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronRight, Earth, Heart, LogOut, Menu, Play, Search, Sparkles, User, X } from 'lucide-react'
import { Logo } from './Logo'
import { Modal } from './Modal'
import { SearchBox } from './SearchBox'
import { SoundPlayer } from './SoundPlayer'
import { AccountMenu } from './AccountMenu'
import { logoutAccount, useAuth } from '../lib/auth'
import { FILM_SECTION_ID, scrollToInlineFilm } from '../lib/film'
import { findStore, openAssistant, openAuth, openManual, useFavorites } from '../lib/store'

const navItems = [
  { to: '/', label: '首页' },
  { to: '/find', label: '帮我找目的地' },
  { to: '/destinations', label: '浏览目的地' },
  { to: '/attractions', label: '浏览景点' },
  { to: '/globe', label: '地球仪' },
  { to: '/guide', label: '使用指南' },
  { to: '/about', label: '关于此程' },
]

/** G1 / G2：各页共用同一套导航；首页置顶时透明叠于视频舞台之上，向下滚动平滑转为纸白顶栏。 */
export function Header() {
  const { pathname, search, key } = useLocation()
  const navigate = useNavigate()
  const [panel, setPanel] = useState<'search' | 'menu' | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const favCount = useFavorites().length
  const auth = useAuth()
  const close = () => setPanel(null)

  const demoError = new URLSearchParams(search).get('state') === 'load-error'
  const onCover = pathname === '/' && !demoError

  useEffect(() => setPanel(null), [key])

  useEffect(() => {
    if (!onCover) {
      setScrolled(false)
      return
    }
    const check = () => setScrolled(window.scrollY > 36)
    check()
    window.addEventListener('scroll', check, { passive: true })
    return () => window.removeEventListener('scroll', check)
  }, [onCover])

  // 按 / 键快捷打开全局搜索框
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, dialog, [contenteditable="true"]')) return
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      setPanel('search')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const ask = () => {
    const [, type, slug] = pathname.split('/')
    if (slug && (type === 'destinations' || type === 'attractions')) {
      openAssistant({ kind: type === 'destinations' ? 'destination' : 'attraction', slug })
    } else {
      const { draft, submitted } = findStore.get()
      openAssistant({ kind: 'find', conditions: pathname === '/find/results' && submitted ? submitted : draft })
    }
  }

  const transparent = onCover && !scrolled

  return (
    <header
      data-block="G1"
      className={`site-header ${onCover ? 'is-cover' : 'sticky bg-surface'} ${scrolled ? 'is-scrolled' : ''}`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-white"
      >
        跳到正文
      </a>
      <div className="container-page flex h-full items-center justify-between gap-3">
        <Link to="/" aria-label="此程 Tripscape 首页" className="brand-logo flex shrink-0">
          <Logo on={transparent ? 'hero' : 'light'} height={21} />
        </Link>
        <nav aria-label="主导航" className="hidden h-full nav:block">
          <ul className="top-links">
            {navItems.map(({ to, label }) => (
              <li key={to}>
                <NavLink to={to} end={to === '/'}>
                  {to === '/globe' && <Earth size={16} aria-hidden="true" />}
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header-tools flex items-center gap-1 sm:gap-2.5">
          <button
            data-block="G2"
            type="button"
            className="quick-search-pill"
            aria-label="打开搜索框"
            aria-haspopup="dialog"
            onClick={() => setPanel('search')}
          >
            <Search size={18} aria-hidden="true" />
            <span>搜索城市或景点</span>
          </button>
          <NavLink
            to="/favorites"
            className="saved-link relative flex h-10 items-center justify-center gap-1.5"
            aria-label={`我的收藏${favCount ? `，已收藏 ${favCount} 项` : ''}`}
          >
            <Heart size={19} aria-hidden="true" />
            <span className="hidden 2xl:inline">我的收藏</span>
            {favCount > 0 && <span className="fav-count">{favCount}</span>}
          </NavLink>
          <SoundPlayer />
          <AccountMenu />
          <button
            type="button"
            onClick={ask}
            className="header-assistant btn btn-primary"
            aria-label="打开 AI 助手"
            aria-haspopup="dialog"
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>AI 助手</span>
          </button>
          <button
            type="button"
            className="icon-btn nav:hidden"
            aria-label="打开导航菜单"
            aria-haspopup="dialog"
            aria-expanded={panel === 'menu'}
            onClick={() => setPanel('menu')}
          >
            <Menu size={22} />
          </button>
        </div>
      </div>

      {panel === 'menu' && (
        <Modal titleId="nav-title" close={close} className="mobile-menu">
          <div className="flex h-16 items-center justify-between border-b border-line">
            <h2 id="nav-title" className="flex">
              <Logo height={18} />
            </h2>
            <button type="button" aria-label="关闭导航菜单" className="icon-btn" onClick={close}>
              <X size={22} />
            </button>
          </div>
          <nav aria-label="主导航">
            {[{ to: '/install', label: '下载与安装此程' }, ...navItems, { to: '/favorites', label: '我的收藏' }, { to: '/compare', label: '目的地对比' }].map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={close}
                className="flex min-h-[54px] items-center justify-between border-b border-line text-lg font-medium aria-[current=page]:text-brand"
              >
                {label}
                <ChevronRight size={18} className="text-ink-3" />
              </NavLink>
            ))}
          </nav>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {auth.available &&
              (auth.user ? (
                <div className="flex w-full items-center justify-between rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm">
                  <span className="flex min-w-0 items-center gap-2 font-medium text-ink">
                    <User size={16} className="shrink-0 text-brand" aria-hidden="true" />
                    <span className="truncate">{auth.user.username}</span>
                    <span className="text-xs font-normal text-ink-3">已云端同步</span>
                  </span>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#9f3b1e]"
                    onClick={() => {
                      close()
                      void logoutAccount()
                    }}
                  >
                    <LogOut size={14} aria-hidden="true" />
                    退出
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      close()
                      openAuth('login')
                    }}
                  >
                    <User size={14} aria-hidden="true" />
                    登录账号
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      close()
                      openAuth('register')
                    }}
                  >
                    注册账号
                  </button>
                </>
              ))}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                close()
                if (!scrollToInlineFilm(true)) {
                  navigate(`/#${FILM_SECTION_ID}`, { state: { autoplayFilm: true } })
                }
              }}
            >
              <Play size={14} fill="currentColor" aria-hidden="true" />
              观看此程短片
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                close()
                openManual()
              }}
            >
              详细使用说明
            </button>
          </div>
        </Modal>
      )}

      {panel === 'search' && (
        <Modal titleId="search-title" close={close} className="search-dialog">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="search-title" className="t-h3 font-display">
              想去哪里？
            </h2>
            <button type="button" aria-label="关闭搜索" className="icon-btn" onClick={close}>
              <X size={20} />
            </button>
          </div>
          <SearchBox initial={pathname === '/search' ? new URLSearchParams(search).get('q') ?? '' : ''} size="lg" autoFocus onDone={close} />
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-1 text-ink-3">试试这些地点</span>
            {['北京', '巴黎', '圣托里尼', '紫禁城', '黄山', '罗马斗兽场'].map((word) => (
              <Link
                key={word}
                to={`/search?q=${encodeURIComponent(word)}`}
                onClick={close}
                className="rounded-full bg-paper-2 px-3.5 py-1.5 text-ink-2 transition-colors hover:bg-mint hover:text-brand"
              >
                {word}
              </Link>
            ))}
          </div>
        </Modal>
      )}
    </header>
  )
}
