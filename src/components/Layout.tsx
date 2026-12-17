import { Suspense, lazy, useEffect, useLayoutEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { Header } from './Header'
import { Footer } from './Footer'
import { FeedbackDialog } from './FeedbackDialog'
import { FilmDialog } from './FilmDialog'
import { ManualDialog } from './ManualDialog'
import { AuthDialog } from './AuthDialog'
import { LoadErrorState, PageErrorBoundary } from './LoadError'
import { initAuth } from '../lib/auth'
import { uiStore, useCompare } from '../lib/store'

// 对比栏与 AI 助手依赖城市/景点数据，只在需要时加载（不拖慢首页等页面的首屏）
const CompareBar = lazy(() => import('./CompareBar').then((m) => ({ default: m.CompareBar })))
const AssistantDrawer = lazy(() => import('./AssistantDrawer').then((m) => ({ default: m.AssistantDrawer })))

/** G3 对比栏只出现在 P0（已选对比项时）、P1.1、P2、P2.1、P4、P6（P5 内用 P5-B1 管理对象） */
function showsCompareBar(pathname: string) {
  return (
    pathname === '/' ||
    pathname === '/find/results' ||
    /^\/destinations(?:\/[^/]+)?\/?$/.test(pathname) ||
    pathname === '/search' ||
    pathname === '/favorites'
  )
}

/** 滚动：新页面回到顶部；浏览器返回时恢复原位置；带 #锚点 时定位到对应模块 */
function useScrollManagement() {
  const loc = useLocation()
  const nav = useNavigationType()
  const lastPath = useRef(loc.pathname)
  useEffect(() => {
    const save = () => sessionStorage.setItem(`scroll:${loc.key}`, String(window.scrollY))
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [loc.key])
  useLayoutEffect(() => {
    const samePage = lastPath.current === loc.pathname
    lastPath.current = loc.pathname
    if (nav === 'REPLACE' && samePage && !loc.hash) {
      sessionStorage.setItem(`scroll:${loc.key}`, String(window.scrollY))
      return
    }
    const saved = sessionStorage.getItem(`scroll:${loc.key}`)
    if (nav === 'POP' && (!samePage || loc.key !== 'default') && saved !== null) {
      const t = window.setTimeout(() => window.scrollTo(0, Number(saved)), 30)
      return () => window.clearTimeout(t)
    }
    if (loc.hash) {
      const id = decodeURIComponent(loc.hash.slice(1))
      let tries = 0
      const tick = window.setInterval(() => {
        const el = document.getElementById(id)
        if (el || ++tries > 20) {
          window.clearInterval(tick)
          el?.scrollIntoView({ block: 'start' })
          el?.focus?.({ preventScroll: true })
        }
      }, 50)
      return () => window.clearInterval(tick)
    }
    window.scrollTo(0, 0)
  }, [loc.key, loc.hash, nav])
}

export function Layout() {
  const loc = useLocation()
  useScrollManagement()
  useEffect(() => {
    initAuth()
  }, [])
  const compare = useCompare()
  const { assistant, film, manual, auth } = uiStore.use()
  const isGuide = loc.pathname === '/guide'
  const bar = !isGuide && showsCompareBar(loc.pathname) && compare.length > 0
  // 演示：在任意页面地址后加 ?state=load-error 可查看“加载失败”页面状态
  const demoError = new URLSearchParams(loc.search).get('state') === 'load-error'
  return (
    <div className="flex min-h-svh flex-col">
      {!isGuide && <Header />}
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        {demoError ? (
          <LoadErrorState />
        ) : (
          <PageErrorBoundary resetKey={loc.pathname}>
            <Suspense fallback={<div className="container-page py-32 text-ink-3" aria-busy="true">正在加载…</div>}>
              <Outlet />
            </Suspense>
          </PageErrorBoundary>
        )}
      </main>
      {!isGuide && <Footer />}
      {bar && (
        <>
          <div className="h-[calc(68px+env(safe-area-inset-bottom))]" aria-hidden="true" />
          <Suspense fallback={null}>
            <CompareBar />
          </Suspense>
        </>
      )}
      {assistant && (
        <Suspense fallback={null}>
          <AssistantDrawer />
        </Suspense>
      )}
      {film && <FilmDialog />}
      {manual && <ManualDialog />}
      {auth && <AuthDialog initialMode={auth} />}
      <FeedbackDialog />
    </div>
  )
}
