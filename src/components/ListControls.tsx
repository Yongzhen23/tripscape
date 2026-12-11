// P2 / P3 列表页共用的筛选行、排序选择与“加载更多”。数据量变大后仍可用：选项过多时可折叠，列表分批显示。
import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

export interface FilterOption {
  value: string
  label: string
  count: number
}

const FOLD_AT = 14

export function FilterRow({
  id,
  title,
  hint,
  value,
  options,
  onChange,
  collapsible,
}: {
  id: string
  title: string
  hint?: string
  value: string
  options: FilterOption[]
  onChange: (v: string) => void
  collapsible?: boolean
}) {
  const [open, setOpen] = useState(false)
  const fold = collapsible && options.length > FOLD_AT && !open
  // 折叠时仍保证当前选中项可见
  const visible = fold ? options.filter((o, i) => i < FOLD_AT || o.value === value) : options
  return (
    <>
      <h2 id={`f-${id}`} className="pt-1.5 text-[14px] font-semibold">
        {title}
        {hint && <span className="ml-1 block text-[12px] font-normal text-ink-3 md:inline">{hint}</span>}
      </h2>
      <div role="group" aria-labelledby={`f-${id}`} className="flex flex-wrap gap-2">
        <button type="button" className="chip" aria-pressed={!value} onClick={() => onChange('')}>
          全部
        </button>
        {visible.map((o) => (
          <button key={o.value} type="button" className="chip" aria-pressed={value === o.value} disabled={!o.count && value !== o.value} onClick={() => onChange(value === o.value ? '' : o.value)}>
            {o.label}
            <span className="chip-count">{o.count}</span>
          </button>
        ))}
        {collapsible && options.length > FOLD_AT && (
          <button type="button" className="btn btn-quiet btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? '收起' : `更多（${options.length - FOLD_AT}）`}
            <ChevronDown size={14} aria-hidden="true" className={open ? 'rotate-180' : ''} />
          </button>
        )}
      </div>
    </>
  )
}

export function SortSelect({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-[14px] text-ink-2">
      排序
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field !h-9 !w-auto !py-0 !text-[14px]">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function LoadMore({ shown, total, onMore, unit }: { shown: number; total: number; onMore: () => void; unit: string }) {
  if (total <= 0) return null
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <p className="text-[14px] text-ink-2 tabular-nums">
        已显示 {shown} / {total} {unit}
      </p>
      {shown < total && (
        <button type="button" className="btn btn-secondary" onClick={onMore}>
          加载更多
        </button>
      )}
    </div>
  )
}
