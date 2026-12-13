import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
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
  filters,
}: {
  initial?: string
  size?: 'md' | 'lg'
  autoFocus?: boolean
  onDone?: () => void
  className?: string
  /** 保持简短，窄容器（页头、首页入口卡）里也要完整显示 */
  placeholder?: string
  filters?: URLSearchParams
}) {
  const [q, setQ] = useState(initial)
  const [hint, setHint] = useState(false)
  const navigate = useNavigate()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => setQ(initial), [initial])
  useEffect(() => {
    if (autoFocus) input.current?.focus()
  }, [autoFocus])
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = q.trim()
    if (!v) {
      setHint(true)
      return
    }
    setHint(false)
    const params = new URLSearchParams(filters)
    params.set('q', v)
    params.delete('n')
    navigate(`/search?${params}`)
    onDone?.()
  }
  const lg = size === 'lg'
  return (
    <form role="search" onSubmit={submit} className={`relative ${className}`} noValidate>
      <label htmlFor={id} className="sr-only">
        搜索国家、城市或景点
      </label>
      <div className={`flex items-stretch rounded-md border border-line-strong bg-surface focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/10 ${lg ? 'h-14' : 'h-12'}`}>
        <Search size={lg ? 20 : 17} aria-hidden="true" className="ml-4 hidden self-center text-ink-3 sm:block" />
        <input
          id={id}
          type="search"
          value={q}
          ref={input}
          onChange={(e) => {
            setQ(e.target.value)
            if (hint) setHint(false)
          }}
          placeholder={placeholder}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`min-w-0 flex-1 bg-transparent px-2.5 text-ink outline-none placeholder:text-ink-3 ${lg ? 'text-base' : 'text-[15px]'}`}
          enterKeyHint="search"
        />
        <button type="submit" className="btn btn-primary m-1 min-h-0! px-3! text-sm! sm:px-5!">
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
