import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Info, Send, Sparkles, X } from 'lucide-react'
import { answer, contextTitle, presetQuestions, type Answer } from '../lib/assistant'
import { closeAssistant, uiStore } from '../lib/store'

interface Msg {
  role: 'user' | 'bot'
  text?: string
  answer?: Answer
}

/** G4 AI 助手侧边面板（P1、P2.1、P3.1）：演示版，基于站内素材规则化生成，不调用外部模型；回答附来源链接，可随时退出 */
export function AssistantDrawer() {
  const { assistant: ctx } = uiStore.use()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [q, setQ] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const key = ctx ? JSON.stringify(ctx.kind === 'find' ? { k: 'find' } : ctx) : ''

  useEffect(() => {
    setMsgs([])
    setQ('')
  }, [key])
  useEffect(() => {
    if (!ctx) return
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeAssistant()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [ctx])
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [msgs])

  if (!ctx) return null
  const ask = (question: string) => {
    const text = question.trim()
    if (!text) return
    setMsgs((m) => [...m, { role: 'user', text }, { role: 'bot', answer: answer(ctx, text) }])
    setQ('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(q)
  }

  return (
    <div className="fixed inset-0 z-50" data-block="G4">
      <div className="absolute inset-0 bg-ink/30" onClick={closeAssistant} aria-hidden="true" style={{ animation: 'fade-in 160ms ease-out' }} />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="assistant-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-surface shadow-2xl"
        style={{ animation: 'drawer-in 220ms cubic-bezier(.22,1,.36,1)' }}
      >
        <header className="border-b border-line px-5 pt-4 pb-3">
          <div className="flex items-center justify-between gap-3">
            <h2 id="assistant-title" className="flex items-center gap-2 text-[17px] font-bold">
              <Sparkles size={18} aria-hidden="true" className="text-brand" />
              AI 助手
              <span className="rounded-full bg-mint px-2 py-0.5 text-[12px] font-semibold text-brand-900">演示版</span>
            </h2>
            <button ref={closeRef} type="button" onClick={closeAssistant} className="btn btn-secondary btn-sm">
              <X size={16} aria-hidden="true" />
              退出助手
            </button>
          </div>
          <p className="mt-2 flex gap-1.5 text-[12.5px] leading-snug text-ink-3">
            <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
            演示：基于站内素材生成，不调用外部模型。回答附来源链接，请回到详情页或来源核对。
          </p>
          <p className="mt-2 text-[13px] text-ink-2">
            当前页面：<span className="font-semibold text-ink">{contextTitle(ctx)}</span>
          </p>
        </header>

        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4" aria-live="polite">
          {!msgs.length && (
            <div className="rounded-lg bg-page p-4 text-[14px] text-ink-2">
              {ctx.kind === 'find'
                ? '条件表单仍是推荐的主要方式。你可以在这里问我推荐是怎么得出的，或者用一句话描述想去的地方。'
                : '可以让我概括本页内容、说明分类，或者告诉你信息来自哪里。'}
            </div>
          )}
          {msgs.map((m, i) =>
            m.role === 'user' ? (
              <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-[14.5px] text-white">
                {m.text}
              </p>
            ) : (
              <div key={i} className="max-w-[95%] rounded-2xl rounded-bl-md border border-line bg-page px-4 py-3 text-[14.5px] leading-relaxed">
                {m.answer!.paragraphs.map((p, j) => (
                  <p key={j} className={j ? 'mt-1.5' : ''}>
                    {p}
                  </p>
                ))}
                {m.answer!.links.length > 0 && (
                  <div className="mt-3 border-t border-line pt-2.5">
                    <p className="meta mb-1.5">来源与核对</p>
                    <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-[13px]">
                      {m.answer!.links.map((l, j) => (
                        <li key={j}>
                          {l.to ? (
                            <Link to={l.to} onClick={closeAssistant} className="link">
                              {l.label}
                            </Link>
                          ) : (
                            <a href={l.href} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
                              {l.label}
                              <ExternalLink size={12} aria-label="（站外链接）" />
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ),
          )}
        </div>

        <div className="border-t border-line px-5 pt-3 pb-4">
          <p className="meta mb-2">常用问题</p>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {presetQuestions(ctx).map((p) => (
              <button key={p} type="button" onClick={() => ask(p)} className="chip !min-h-8 !text-[13px]">
                {p}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2">
            <label htmlFor="assistant-input" className="sr-only">
              向 AI 助手提问
            </label>
            <input id="assistant-input" value={q} onChange={(e) => setQ(e.target.value)} className="field !h-11 flex-1" placeholder="输入问题，例如“怎么预约”" />
            <button type="submit" className="btn btn-primary !px-3.5" aria-label="提问">
              <Send size={16} aria-hidden="true" />
              提问
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
