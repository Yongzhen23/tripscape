import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, Search, X } from 'lucide-react'
import { Logo } from './Logo'
import { SearchBox } from './SearchBox'
import { useFavorites } from '../lib/store'

const navItems = [
  { to: '/', label: '首页', en: 'Home', match: (p: string) => p === '/' },
  { to: '/find', label: '帮我找目的地', en: 'Find', match: (p: string) => p.startsWith('/find') },
  { to: '/destinations', label: '浏览目的地', en: 'Cities', match: (p: string) => p.startsWith('/destinations') },
  { to: '/attractions', label: '浏览景点', en: 'Sights', match: (p: string) => p.startsWith('/attractions') },
  { to: '/globe', label: '地球仪', en: 'Globe', match: (p: string) => p.startsWith('/globe') },
  { to: '/favorites', label: '我的收藏', en: 'Saved', match: (p: string) => p.startsWith('/favorites') },
  { to: '/about', label: '关于此程', en: 'About', match: (p: string) => p.startsWith('/about') },
]

/** G1 全局顶部导航栏 + G2 全局搜索框。P4 搜索结果由搜索框进入，不占主导航。
 *  immersive：3D 沙盘页（P2.2）上改为浮在场景上的磨砂玻璃条，结构与链接不变。 */
export function Header({ immersive = false, overlay = false }: { immersive?: boolean; overlay?: boolean }) {
  const { pathname, search } = useLocation()
  // overlay：首页、P2.1、P3.1 的动态 hero 上，导航透明叠加、下方一条细发丝线；滚出 hero 后变为实底
  const [scrolled, setScrolled] = useState(false)
  // 只有页面真的渲染了动态 hero（LiveMotionHero 挂载时设置 data-hero）才透明；404 等情况保持实底
  const [hero, setHero] = useState(false)
  useEffect(() => {
    if (!overlay) return
    const on = () => setScrolled(window.scrollY > window.innerHeight * 0.8 - 64)
    const h = () => setHero(document.documentElement.dataset.hero === '1')
    on()
    h()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('lmh', h)
    return () => {
      window.removeEventListener('scroll', on)
      window.removeEventListener('lmh', h)
    }
  }, [overlay, pathname])
  const clear = overlay && hero && !scrolled
  const favCount = useFavorites().length
  const [menu, setMenu] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const q = pathname === '/search' ? new URLSearchParams(search).get('q') ?? '' : ''

  useEffect(() => {
    setMenu(false)
    setSearchOpen(false)
  }, [pathname, search])
  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menu])

  const count = favCount > 0 && (
    <span className="num ml-1 text-[13px] text-ink-3" aria-label={`已收藏 ${favCount} 项`}>
      {favCount}
    </span>
  )

  return (
    <header
      data-block="G1"
      className={
        immersive
          ? 'fixed inset-x-0 top-0 z-40 border-b border-white/50 bg-[rgb(250_249_245/0.55)] backdrop-blur-xl'
          : overlay
            ? `fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${clear && !menu ? 'border-white/25 bg-transparent text-white' : 'border-line bg-page'}`
            : 'sticky top-0 z-40 border-b border-line bg-page'
      }
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        跳到正文
      </a>
      <div className="container-page flex h-16 items-center gap-6">
        <Link to="/" aria-label="此程 Tripscape 首页" className="shrink-0 rounded-sm">
          <Logo on={clear && !menu ? 'dark' : 'light'} />
        </Link>
        <nav aria-label="主导航" className="hidden nav:block">
          <ul className="flex items-center">
            {navItems.map((it) => {
              const active = it.match(pathname)
              return (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative flex h-16 items-center px-2.5 text-[15px] whitespace-nowrap transition-colors xl:px-3.5 ${clear ? (active ? 'font-bold text-white' : 'font-medium text-white/80 hover:text-white') : active ? 'font-bold text-ink' : 'font-medium text-ink-2 hover:text-ink'}`}
                  >
                    {it.label}
                    {it.to === '/favorites' && count}
                    <span
                      className={`absolute inset-x-2.5 bottom-0 origin-left transition-transform duration-150 xl:inset-x-3.5 ${active ? `h-[2px] scale-x-100 ${clear ? 'bg-white' : 'bg-brand'}` : `h-px scale-x-0 ${clear ? 'bg-white' : 'bg-ink'} group-hover:scale-x-100`}`}
                      aria-hidden="true"
                    />
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
        <div data-block="G2" className="ml-auto hidden w-[240px] md:block xl:w-[280px]">
          <SearchBox initial={q} />
        </div>
        <div className="ml-auto flex items-center gap-1 md:ml-0 nav:hidden">
          <button type="button" className={`btn btn-quiet size-11 !p-0 md:hidden ${clear && !menu ? '!text-white' : ''}`} aria-label="打开搜索框" aria-expanded={searchOpen} onClick={() => setSearchOpen((v) => !v)}>
            <Search size={20} aria-hidden="true" />
          </button>
          <button type="button" className={`btn btn-secondary size-11 !p-0 ${clear && !menu ? '!border-white/50 !text-white' : ''}`} aria-label={menu ? '关闭导航菜单' : '打开导航菜单'} aria-expanded={menu} aria-controls="mobile-nav" onClick={() => setMenu((v) => !v)}>
            {menu ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {searchOpen && (
        <div className="container-page pb-3 md:hidden">
          <SearchBox initial={q} autoFocus onDone={() => setSearchOpen(false)} />
        </div>
      )}
      {menu && (
        <nav id="mobile-nav" aria-label="主导航" className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-page nav:hidden" style={{ animation: 'fade-in 160ms ease-out' }}>
          <ul className="container-page pt-2 pb-10">
            {navItems.map((it, i) => {
              const active = it.match(pathname)
              return (
                <li key={it.to} className="border-b border-line">
                  <NavLink to={it.to} aria-current={active ? 'page' : undefined} className="flex h-[68px] items-center gap-4">
                    <span className="num w-7 text-[15px] text-ink-3">{String(i + 1).padStart(2, '0')}</span>
                    <span className={`font-display text-[26px] leading-none ${active ? 'text-brand' : 'text-ink'}`}>{it.label}</span>
                    {it.to === '/favorites' && count}
                    <span className="t-label ml-auto">{it.en}</span>
                    {active && <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />}
                  </NavLink>
                </li>
              )
            })}
          </ul>
            <div className="container-page pb-10">
            <p className="t-meta">中立的旅行目的地资料 · 不做推广，不卖行程</p>
          </div>
        </nav>
      )}
    </header>
  )
}
