import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronUp, GitCompareArrows, X } from 'lucide-react'
import { destinationBySlug } from '../data/destinations'
import { clearCompare, COMPARE_MAX, removeFromCompare, useCompare } from '../lib/store'
import { useFromState } from '../lib/nav'

/** G3 底部悬浮对比栏（P1.1、P2、P2.1、P4、P6）：单项移除、清空、“查看对比”进入 P5 */
export function CompareBar() {
  const list = useCompare()
  const from = useFromState()
  const [expanded, setExpanded] = useState(false)
  if (!list.length) return null
  return (
    <aside data-block="G3" aria-label="对比栏" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/97 shadow-[0_-8px_24px_-12px_rgb(22_42_36/0.18)] backdrop-blur-sm" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="container-page flex flex-wrap items-center gap-2 py-2.5 sm:flex-nowrap md:gap-4 md:py-3">
        <div className="hidden shrink-0 items-center gap-2 text-[14px] font-semibold sm:flex">
          <GitCompareArrows size={18} aria-hidden="true" className="text-brand" />
          对比栏
          <span className="font-normal text-ink-3 tabular-nums">
            {list.length}/{COMPARE_MAX}
          </span>
        </div>
        <button type="button" aria-expanded={expanded} aria-controls="compare-items" onClick={() => setExpanded(!expanded)}
          className="flex min-h-11 flex-1 items-center gap-2 text-sm font-semibold text-brand sm:hidden">
          <GitCompareArrows size={17} aria-hidden="true" />
          已选 {list.length}/{COMPARE_MAX}
          <ChevronUp size={16} className={expanded ? 'rotate-180' : ''} aria-hidden="true" />
        </button>
        <ul id="compare-items" className={`scrollbar-none min-w-0 items-center gap-2 max-sm:order-first max-sm:w-full max-sm:flex-wrap sm:flex sm:flex-1 sm:overflow-x-auto ${expanded ? 'flex' : 'hidden'}`}>
          {list.map((slug) => {
            const d = destinationBySlug[slug]
            if (!d) return null
            return (
              <li key={slug} className="flex h-11 shrink-0 items-center rounded-full border border-line-strong bg-page pl-3 text-sm">
                {d.name}
                <button type="button" onClick={() => removeFromCompare(slug)} className="grid size-10 place-items-center rounded-full text-ink-3 hover:bg-mint hover:text-ink focus-visible:-outline-offset-4" aria-label={`从对比栏移除${d.name}`}>
                  <X size={15} aria-hidden="true" />
                </button>
              </li>
            )
          })}
          {list.length < 2 && <li className="hidden shrink-0 text-[13px] text-ink-3 md:block">再选 1 个目的地即可对比</li>}
        </ul>
        <button type="button" onClick={clearCompare} className="btn btn-quiet btn-sm shrink-0 !px-2.5">
          清空
        </button>
        <Link to="/compare" state={from} className="btn btn-accent btn-sm shrink-0 md:min-h-10">
          查看对比
        </Link>
      </div>
    </aside>
  )
}
