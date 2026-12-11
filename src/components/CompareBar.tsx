import { Link } from 'react-router-dom'
import { GitCompareArrows, X } from 'lucide-react'
import { destinationBySlug } from '../data/destinations'
import { clearCompare, COMPARE_MAX, removeFromCompare, useCompare } from '../lib/store'
import { useFromState } from '../lib/nav'

/** G3 底部悬浮对比栏（P1.1、P2、P2.1、P4、P6）：单项移除、清空、“查看对比”进入 P5 */
export function CompareBar() {
  const list = useCompare()
  const from = useFromState()
  if (!list.length) return null
  return (
    <aside data-block="G3" aria-label="对比栏" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/97 shadow-[0_-8px_24px_-12px_rgb(22_42_36/0.18)] backdrop-blur-sm" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="container-page flex items-center gap-3 py-2.5 md:gap-4 md:py-3">
        <div className="hidden shrink-0 items-center gap-2 text-[14px] font-semibold sm:flex">
          <GitCompareArrows size={18} aria-hidden="true" className="text-brand" />
          对比栏
          <span className="font-normal text-ink-3 tabular-nums">
            {list.length}/{COMPARE_MAX}
          </span>
        </div>
        <ul className="scrollbar-none flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {list.map((slug) => {
            const d = destinationBySlug[slug]
            if (!d) return null
            return (
              <li key={slug} className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-line-strong bg-page pr-1 pl-3 text-[14px]">
                {d.name}
                <button type="button" onClick={() => removeFromCompare(slug)} className="grid size-7 place-items-center rounded-full text-ink-3 hover:bg-mint hover:text-ink" aria-label={`从对比栏移除${d.name}`}>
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
