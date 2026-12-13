import { useEffect, useRef, useState } from 'react'

export function jumpToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  el.focus({ preventScroll: true })
  history.replaceState(history.state, '', `#${id}`)
}

/** 页内跳转替换当前锚点，保留详情页的来源列表和浏览器后退路径。 */
export function SectionLink({ id, className = 'link', children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <a href={`#${id}`} className={className} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      jumpToSection(id)
    }}>{children}</a>
  )
}

/** 页内锚点目录（P2.1-B2）：横向吸顶，只列出有内容的模块，高亮当前阅读的模块。 */
export function Toc({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = useState(items[0]?.id)
  const listRef = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(([entry]) => {
      const line = entry.rootBounds?.top ?? 145
      const section = els.find((el) => el.getBoundingClientRect().bottom >= line)
      setActive((section ?? els.at(-1))?.id ?? '')
    }, { rootMargin: '-145px 0px 0px' })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [items])
  useEffect(() => {
    const list = listRef.current
    const link = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !link || list.clientWidth >= list.scrollWidth) return
    const { left, right } = link.getBoundingClientRect()
    if (left < 12 || right > list.clientWidth - 12) list.scrollLeft += (left + right - list.clientWidth) / 2
  }, [active])
  return (
    <nav aria-label="页内目录" data-block="P2.1-B2" className="sticky top-(--header-height) z-20 border-b border-line bg-white/95 backdrop-blur-md">
      <ul ref={listRef} className="container-page scrollbar-none flex gap-6 overflow-x-auto md:gap-9">
        {items.map((i) => (
          <li key={i.id} className="shrink-0">
            <a
              href={`#${i.id}`}
                onClick={(e) => { e.preventDefault(); jumpToSection(i.id) }}
              aria-current={active === i.id ? 'true' : undefined}
              className={`flex h-14 items-center border-b-[3px] pt-1 text-[15px] whitespace-nowrap transition-colors focus-visible:-outline-offset-4 ${
                active === i.id ? 'border-brand font-bold text-brand' : 'border-transparent text-ink-2 hover:text-brand'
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
