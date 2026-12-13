import { useId, useState, type ReactNode } from 'react'
import { ArrowDownWideNarrow, ChevronDown, RotateCcw, SlidersHorizontal, X } from 'lucide-react'

type Option = { value: string; label: string; count?: number }
type Filter = { title: string; value: string; options: Option[]; onChange: (value: string) => void }
type Checks = { title: string; values: string[]; options: Option[]; toggle: (value: string) => void }

/** 目的地按大洲、景点按景观类型浏览；二级条件折叠后仍可见、可逐项撤销。 */
export function BrowseFilters({ primary, secondary, checks, children, viewControl, sort, total, unit, reset }: {
  primary: Filter
  secondary: Filter[]
  checks?: Checks
  children?: ReactNode
  viewControl?: ReactNode
  sort: Filter
  total: number
  unit: string
  reset: () => void
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const active = secondary.filter((f) => f.value).map((f) => ({
    label: `${f.title}：${f.options.find((o) => o.value === f.value)?.label ?? f.value}`,
    remove: () => f.onChange(''),
  }))
  if (checks) for (const o of checks.options) {
    if (checks.values.includes(o.value)) active.push({ label: `${checks.title}：${o.label}`, remove: () => checks.toggle(o.value) })
  }
  return (
    <>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 md:px-5">
          <h2 className="text-[15px] md:hidden">{primary.title}</h2>
          <div role="group" aria-label={primary.title} className="order-last flex w-full flex-wrap gap-2 md:order-first md:w-auto md:flex-1">
            {primary.options.map((o) => (
              <button type="button" key={o.value} className="chip" aria-pressed={o.value === primary.value}
                disabled={o.count === 0 && primary.value !== o.value}
                onClick={() => primary.onChange(primary.value === o.value ? '' : o.value)}>
                {o.label}
                {o.count !== undefined && <span className="chip-count">{o.count}</span>}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            {open ? '收起筛选' : '更多筛选'}
            {active.length > 0 && <span className="text-brand">{active.length}</span>}
            <ChevronDown aria-hidden="true" size={15} className={open ? 'rotate-180' : ''} />
          </button>
        </div>
        {children}
        <div id={id} hidden={!open} className="border-t border-line">
          <div className={`grid grid-cols-2 gap-4 p-4 md:px-5 ${secondary.length > 3 ? 'md:grid-cols-3 lg:grid-cols-5' : 'md:grid-cols-3'}`}>
            {secondary.map((f) => (
              <label key={f.title} className="min-w-0">
                <span className="field-label">{f.title}</span>
                <select className="field text-sm" value={f.value} onChange={(e) => f.onChange(e.target.value)}>
                  <option value="">不限</option>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.count === 0 && o.value !== f.value}>
                      {o.label}{o.count !== undefined ? `（${o.count}）` : ''}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {checks && (
            <div role="group" aria-label={checks.title} className="flex flex-wrap items-center gap-2 px-4 pb-5 md:px-5">
              <span className="mr-1 w-full text-sm font-semibold md:w-auto">{checks.title} <span className="font-normal text-ink-3">（可多选）</span></span>
              {checks.options.map((o) => {
                const on = checks.values.includes(o.value)
                return (
                  <button type="button" className="chip" key={o.value} aria-pressed={on} disabled={!on && o.count === 0} onClick={() => checks.toggle(o.value)}>
                    {o.label}<span className="chip-count">{o.count}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
        {!open && active.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-3 md:px-5">
            {active.map((f) => (
              <button key={f.label} className="btn btn-sm bg-mint text-brand" type="button" onClick={f.remove}>
                {f.label}<X size={14} aria-label="移除" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex flex-wrap items-center gap-1">
          <p aria-live="polite">共 <strong className="text-base tabular-nums">{total}</strong> {unit}</p>
          {(active.length > 0 || primary.value || sort.value) && (
            <button type="button" className="btn btn-quiet btn-sm text-brand" onClick={reset}>
              <RotateCcw size={14} aria-hidden="true" />重置
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 max-sm:justify-between">
          {viewControl}
          <label className="flex items-center gap-1 rounded-sm bg-surface px-3">
            <ArrowDownWideNarrow size={16} aria-hidden="true" />
            <select aria-label={sort.title} value={sort.value} onChange={(e) => sort.onChange(e.target.value)} className="h-11 max-w-[10.5em] px-1 text-sm text-ink">
              {sort.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>
      </div>
    </>
  )
}

export function LoadMore({ shown, total, onMore, unit }: { shown: number; total: number; onMore: () => void; unit: string }) {
  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <p className="meta tabular-nums">已显示 {shown} / {total} {unit}</p>
      {shown < total && (
        <button type="button" className="btn btn-secondary min-w-40" onClick={onMore}>加载更多 <ChevronDown size={16} aria-hidden="true" /></button>
      )}
    </div>
  )
}
