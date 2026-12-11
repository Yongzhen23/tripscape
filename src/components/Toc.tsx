import { useEffect, useState } from 'react'

/** 页内锚点目录（P2.1-B2）：只列出有内容的模块，桌面端左侧吸顶，移动端顶部横向吸顶；高亮当前阅读的模块 */
export function Toc({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id)
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (vis[0]) setActive(vis[0].target.id)
      },
      { rootMargin: '-90px 0px -60% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [items])
  const jump = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    setActive(id)
    history.replaceState(history.state, '', `#${id}`)
  }
  return (
    <nav aria-label="页内目录" data-block="P2.1-B2" className="sticky top-16 z-20 -mx-5 border-b border-line bg-page/95 px-5 backdrop-blur-sm md:-mx-8 md:px-8 lg:top-24 lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:backdrop-blur-none">
      <p className="meta mb-2 hidden font-semibold lg:block">本页目录</p>
      <ul className="scrollbar-none flex gap-1 overflow-x-auto py-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:py-0">
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a
              href={`#${i.id}`}
              onClick={(e) => {
                e.preventDefault()
                jump(i.id)
              }}
              aria-current={active === i.id ? 'true' : undefined}
              className={`block rounded-md px-3 py-2 text-[14px] whitespace-nowrap transition-colors lg:border-l-2 lg:rounded-none lg:py-1.5 ${
                active === i.id ? 'bg-mint font-semibold text-brand-900 lg:border-brand lg:bg-transparent lg:text-brand' : 'text-ink-2 hover:text-ink lg:border-transparent'
              }`}
            >
              {i.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
