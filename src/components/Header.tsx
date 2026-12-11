import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, Search, X } from 'lucide-react'
import { Logo } from './Logo'
import { SearchBox } from './SearchBox'
import { useFavorites } from '../lib/store'

const navItems = [
  { to: '/', label: '首页', match: (p: string) => p === '/' },
  { to: '/find', label: '帮我找目的地', match: (p: string) => p.startsWith('/find') },
  { to: '/destinations', label: '浏览目的地', match: (p: string) => p.startsWith('/destinations') },
  { to: '/attractions', label: '浏览景点', match: (p: string) => p.startsWith('/attractions') },
  { to: '/favorites', label: '我的收藏', match: (p: string) => p.startsWith('/favorites') },
  { to: '/about', label: '关于此程', match: (p: string) => p.startsWith('/about') },
]

/** G1 全局顶部导航栏 + G2 全局搜索框。P4 搜索结果由搜索框进入，不占主导航。 */
export function Header() {
  const { pathname, search } = useLocation()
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

  // 计数为 0 时不显示徽标，有收藏时再显示数字
  const count = favCount > 0 && (
    <span className="ml-1 inline-grid min-w-[20px] place-items-center rounded-full bg-accent px-1.5 text-[11.5px] leading-[20px] font-bold text-ink tabular-nums" aria-label={`已收藏 ${favCount} 项`}>
      {favCount}
    </span>
  )

  return (
    <header data-block="G1" className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-sm supports-[backdrop-filter]:bg-surface/90">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        跳到正文
      </a>
      <div className="container-page flex h-16 items-center gap-4">
        <Link to="/" aria-label="此程 Tripscape 首页" className="shrink-0 rounded-md">
          <Logo />
        </Link>
        <nav aria-label="主导航" className="ml-4 hidden nav:block">
          <ul className="flex items-center">
            {navItems.map((it) => {
              const active = it.match(pathname)
              return (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex h-16 items-center px-3 text-[15px] font-medium whitespace-nowrap transition-colors ${active ? 'text-brand' : 'text-ink-2 hover:text-ink'}`}
                  >
                    {it.label}
                    {it.to === '/favorites' && count}
                    {active && <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-brand" aria-hidden="true" />}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
        <div data-block="G2" className="ml-auto hidden w-[300px] md:block lg:w-[320px]">
          <SearchBox initial={q} />
        </div>
        <div className="ml-auto flex items-center gap-1 md:ml-0 nav:hidden">
          <button type="button" className="btn btn-quiet size-11 !p-0 md:hidden" aria-label="打开搜索框" aria-expanded={searchOpen} onClick={() => setSearchOpen((v) => !v)}>
            <Search size={20} aria-hidden="true" />
          </button>
          <Link to="/favorites" className="btn btn-quiet h-11 !px-2.5 text-[14px] sm:hidden" aria-label={favCount > 0 ? `我的收藏，已收藏 ${favCount} 项` : '我的收藏'}>
            收藏{count}
          </Link>
          <button type="button" className="btn btn-secondary size-11 !p-0" aria-label={menu ? '关闭导航菜单' : '打开导航菜单'} aria-expanded={menu} aria-controls="mobile-nav" onClick={() => setMenu((v) => !v)}>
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
        <nav id="mobile-nav" aria-label="主导航" className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto bg-surface nav:hidden" style={{ animation: 'fade-in 160ms ease-out' }}>
          <ul className="container-page py-2">
            {navItems.map((it) => {
              const active = it.match(pathname)
              return (
                <li key={it.to} className="border-b border-line">
                  <NavLink to={it.to} aria-current={active ? 'page' : undefined} className={`flex h-14 items-center text-[17px] font-medium ${active ? 'text-brand' : 'text-ink'}`}>
                    {active && <span className="mr-3 h-5 w-[3px] rounded-full bg-brand" aria-hidden="true" />}
                    {it.label}
                    {it.to === '/favorites' && count}
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </header>
  )
}
