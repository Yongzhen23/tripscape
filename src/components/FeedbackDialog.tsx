import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { CheckCircle2, X } from 'lucide-react'
import { addFeedback, closeFeedback, uiStore } from '../lib/store'
import { Modal } from './Modal'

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
    firstRef.current?.focus()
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
    <Modal titleId="fb-title" close={closeFeedback} className="enter m-auto w-[min(94vw,530px)] rounded-lg">
      <section data-block="G5" className="relative p-5 sm:p-7">
        <button type="button" onClick={closeFeedback} className="icon-btn absolute top-3 right-3" aria-label="关闭反馈窗口">
          <X size={18} aria-hidden="true" />
        </button>
        {sent ? (
          <div className="py-4">
            <CheckCircle2 size={36} className="text-brand" aria-hidden="true" />
            <h2 id="fb-title" className="mt-3 font-display text-[26px] leading-tight md:text-[30px]">
              谢谢你的反馈
            </h2>
            <p className="mt-2 text-[15px] text-ink-2">反馈已保存在当前设备的浏览器中。</p>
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
            <p className="meta mt-3">反馈仅保存在本机，不影响当前推荐结果。</p>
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
    </Modal>
  )
}
