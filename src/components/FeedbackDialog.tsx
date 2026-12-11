import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { CheckCircle2, X } from 'lucide-react'
import { addFeedback, closeFeedback, uiStore } from '../lib/store'

const ratings = ['非常满意', '比较满意', '一般', '不太满意', '非常不满意']

/** G5 反馈弹窗（P1.1-B3、P2.1-B10、P3.1-B8 触发）：五级满意度 + 资料纠错；与“修改条件”分开，负面评价不触发重新推荐 */
export function FeedbackDialog() {
  const { feedback } = uiStore.use()
  const loc = useLocation()
  const [rating, setRating] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const firstRef = useRef<HTMLInputElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!feedback) return
    setRating('')
    setText('')
    setError('')
    setSent(false)
    const prev = document.activeElement as HTMLElement | null
    window.setTimeout(() => firstRef.current?.focus(), 0)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeFeedback()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [feedback])
  useEffect(() => {
    if (sent) doneRef.current?.focus()
  }, [sent])

  if (!feedback) return null
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!rating) {
      setError('请选择一项满意度')
      firstRef.current?.focus()
      return
    }
    addFeedback({ page: feedback.page, path: loc.pathname + loc.search, rating, text: text.trim(), time: new Date().toISOString() })
    setSent(true)
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center" data-block="G5">
      <div className="absolute inset-0 bg-ink/35" onClick={closeFeedback} aria-hidden="true" style={{ animation: 'fade-in 160ms ease-out' }} />
      <section role="dialog" aria-modal="true" aria-labelledby="fb-title" className="relative w-full max-w-[520px] rounded-t-2xl bg-surface p-6 shadow-2xl sm:rounded-2xl" style={{ animation: 'enter-up 240ms cubic-bezier(.22,1,.36,1)' }}>
        <button type="button" onClick={closeFeedback} className="btn btn-quiet absolute top-3 right-3 size-10 !p-0" aria-label="关闭反馈窗口">
          <X size={18} aria-hidden="true" />
        </button>
        {sent ? (
          <div className="py-4">
            <CheckCircle2 size={36} className="text-brand" aria-hidden="true" />
            <h2 id="fb-title" className="mt-3 font-display text-[26px] leading-tight md:text-[30px]">
              谢谢你的反馈
            </h2>
            <p className="mt-2 text-[15px] text-ink-2">反馈已保存在当前设备的浏览器中。它不会改变当前页面的内容或推荐结果；如需调整条件，请使用“修改条件”。</p>
            <button ref={doneRef} type="button" onClick={closeFeedback} className="btn btn-primary mt-5">
              关闭
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="fb-title" className="pr-10 font-display text-[26px] leading-tight md:text-[30px]">
              提交反馈
            </h2>
            <p className="mt-1 text-[14px] text-ink-2">
              关于：<span className="font-medium text-ink">{feedback.page}</span>
            </p>
            <fieldset className="mt-5" aria-describedby={error ? 'fb-error' : undefined}>
              <legend className="field-label">本次查阅或推荐的满意度</legend>
              <div className="flex flex-wrap gap-2">
                {ratings.map((r, i) => (
                  <label key={r} className={`chip cursor-pointer has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand`}>
                    <input
                      ref={i === 0 ? firstRef : undefined}
                      type="radio"
                      name="rating"
                      value={r}
                      checked={rating === r}
                      onChange={() => {
                        setRating(r)
                        setError('')
                      }}
                      className="sr-only"
                    />
                    {r}
                  </label>
                ))}
              </div>
              {error && (
                <p id="fb-error" role="alert" className="mt-2 text-[13px] font-medium text-[#b42318]">
                  {error}
                </p>
              )}
            </fieldset>
            <div className="mt-5">
              <label htmlFor="fb-text" className="field-label">
                意见或资料纠错（选填）
              </label>
              <textarea id="fb-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} className="field resize-y" placeholder="例如：某条信息与官方页面不一致，请写明位置" />
            </div>
            <p className="meta mt-3">反馈与“修改条件”分开处理：给出负面评价不会自动重新推荐。</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="submit" className="btn btn-primary">
                提交反馈
              </button>
              <button type="button" onClick={closeFeedback} className="btn btn-secondary">
                取消
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}
