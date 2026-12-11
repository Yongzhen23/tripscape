import { useEffect, useId, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'

/** G2 全局搜索框：按钮文案“直接搜索”，提交进入 P4 */
export function SearchBox({
  initial = '',
  size = 'md',
  autoFocus = false,
  onDone,
  className = '',
  placeholder = '国家、城市或景点',
}: {
  initial?: string
  size?: 'md' | 'lg'
  autoFocus?: boolean
  onDone?: () => void
  className?: string
  /** 保持简短，窄容器（页头、首页入口卡）里也要完整显示 */
  placeholder?: string
}) {
  const [q, setQ] = useState(initial)
  const [hint, setHint] = useState(false)
  const navigate = useNavigate()
  const id = useId()
  useEffect(() => setQ(initial), [initial])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = q.trim()
    if (!v) {
      setHint(true)
      return
    }
    setHint(false)
    navigate(`/search?q=${encodeURIComponent(v)}`)
    onDone?.()
  }
  const lg = size === 'lg'
  return (
    <form role="search" onSubmit={submit} className={`relative ${className}`} noValidate>
      <label htmlFor={id} className="sr-only">
        搜索国家、城市或景点
      </label>
      <div className={`flex items-stretch rounded-[10px] border border-line-strong bg-surface focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 ${lg ? 'h-[52px]' : 'h-11'}`}>
        <Search size={lg ? 20 : 17} aria-hidden="true" className="ml-3 self-center text-ink-3" />
        <input
          id={id}
          type="search"
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value)
            if (hint) setHint(false)
          }}
          placeholder={placeholder}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`min-w-0 flex-1 bg-transparent px-2.5 text-ink outline-none placeholder:text-ink-3 ${lg ? 'text-base' : 'text-[15px]'}`}
          enterKeyHint="search"
        />
        <button type="submit" className={`m-1 rounded-[7px] bg-brand px-3.5 font-semibold text-white transition-colors hover:bg-brand-700 ${lg ? 'text-[15px]' : 'text-sm'}`}>
          直接搜索
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} role="alert" className="absolute top-full left-0 z-10 mt-1 rounded-md bg-ink px-2.5 py-1.5 text-[13px] text-white">
          请输入要搜索的国家、城市或景点名称
        </p>
      )}
    </form>
  )
}
