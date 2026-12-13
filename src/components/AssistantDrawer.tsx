import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ExternalLink, Loader2, Send, Sparkles, X } from 'lucide-react'
import { answer, contextTitle, presetQuestions, type Answer } from '../lib/assistant'
import { closeAssistant, uiStore } from '../lib/store'
import { askApi, getApiStatus, type ApiCitation, type ApiStatus } from '../lib/assistantApi'
import { Modal } from './Modal'

interface Msg {
  role: 'user' | 'bot'
  text?: string
  /** 离线规则化回答 */
  answer?: Answer
  /** 模型回答 */
  ai?: { text: string; citations: ApiCitation[] }
  notice?: string
  pending?: boolean
}

const MODEL_LABEL: Record<string, string> = {
  'deepseek-flash': 'DeepSeek Flash',
  'deepseek-v4-pro': 'DeepSeek V4 Pro',
  'claude-haiku-5-5': 'Claude Haiku 5.5',
  'gemini-3.8-flash': 'Gemini 3.8 Flash',
  'gemini-3.7-flash': 'Gemini 3.7 Flash（免费层）',
  'gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite（免费层）',
  '@cf/google/gemma-4-26b-a4b-it': 'Gemma 4 26B（Cloudflare Workers AI）',
  '@cf/openai/gpt-oss-20b': 'gpt-oss-20b（Cloudflare Workers AI）',
}

/** G4：全站可打开；详情页读取对应对象，其他页面按旅行条件提问。 */
export function AssistantDrawer() {
  const { assistant: ctx } = uiStore.use()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [q, setQ] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const [api, setApi] = useState<{ status: ApiStatus; model: string | null }>({ status: 'unknown', model: null })
  const busy = msgs.some((m) => m.pending)

  useEffect(() => {
    if (!ctx) return
    let alive = true
    getApiStatus().then((s) => alive && setApi(s))
    return () => {
      alive = false
    }
  }, [ctx])

  useEffect(() => {
    const list = listRef.current
    if (!list || !msgs.length) return
    // 长回答从问题处开始读，避免一跳到底只看到引用。
    const question = list.children[msgs.length - 2] as HTMLElement | undefined
    list.scrollTo({ top: (question?.offsetTop ?? list.scrollHeight) - 16, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [msgs])

  if (!ctx) return null
  const ask = async (question: string) => {
    const text = question.trim()
    if (!text || busy) return
    setQ('')
    setMsgs((m) => [...m, { role: 'user', text }, { role: 'bot', pending: true }])
    const status = api.status === 'unknown' ? (await getApiStatus()).status : api.status
    if (status !== 'ready') {
      setMsgs((m) => [...m.slice(0, -1), { role: 'bot', answer: answer(ctx, text) }])
      return
    }
    const r = await askApi(ctx, text)
    const reply: Msg =
      r.kind === 'ok'
        ? { role: 'bot', ai: { text: r.answer, citations: r.citations } }
        : r.kind === 'message'
          ? { role: 'bot', notice: r.message, answer: answer(ctx, text) }
          : { role: 'bot', notice: 'AI 暂时不可用，以下为离线演示回答。', answer: answer(ctx, text) }
    if (r.kind === 'not_configured') setApi({ status: 'not_configured', model: null })
    setMsgs((m) => [...m.slice(0, -1), reply])
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(q)
  }

  const questions = presetQuestions(ctx)
  return (
    <Modal titleId="assistant-title" close={closeAssistant} className="assistant-dialog">
      <section data-block="G4" className="flex h-full flex-col">
        <header className="border-b border-line px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-md bg-brand text-white"><Sparkles size={22} aria-hidden="true" /></span>
              <div>
                <h2 id="assistant-title" className="text-lg">AI 旅行助手</h2>
                <p className="meta">{contextTitle(ctx)}</p>
              </div>
            </div>
            <button type="button" onClick={closeAssistant} className="icon-btn" aria-label="退出助手">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </header>
        <p role="status" className="bg-mint/75 px-5 py-2.5 text-[13px] text-brand-900">
          {api.status === 'ready'
            ? `${MODEL_LABEL[api.model ?? ''] ?? api.model ?? 'AI'} · 基于站内资料回答，请核对引用。`
            : api.status === 'unknown' ? '正在连接旅行助手…'
              : `${api.status === 'unavailable' ? '服务暂不可用，' : ''}离线演示 · 按站内资料和预设规则回答。`}
        </p>
        <div ref={listRef} className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain bg-page px-5 py-6" aria-live="polite">
          {!msgs.length && (
            <div>
              <h3 className="font-display text-2xl">{ctx.kind === 'find' ? '想去什么样的地方？' : '想先了解什么？'}</h3>
              <p className="mt-2 text-sm text-ink-2">{ctx.kind === 'find' ? '告诉我你的预算、假期或喜欢的风景，看看有哪些合适的目的地。' : '我可以整理本页的旅行信息，帮你找到相关资料和出处。'}</p>
              <div className="mt-6 space-y-2.5">
                {questions.map((p) => (
                  <button key={p} type="button" onClick={() => ask(p)} className="flex min-h-12 w-full items-center justify-between gap-2 rounded-md border border-line bg-white px-4 text-left text-[15px] transition-colors hover:border-brand hover:text-brand">
                    {p}<ArrowUpRight size={16} aria-hidden="true" className="text-brand" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) =>
            m.role === 'user' ? (
              <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-[14.5px] text-white">
                {m.text}
              </p>
            ) : (
              <div key={i} className="max-w-[96%] rounded-2xl rounded-bl-sm border border-line bg-white px-4 py-3.5 text-[15px] leading-relaxed">
                {m.pending && (
                  <p className="flex items-center gap-2 text-ink-3">
                    <Loader2 size={15} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
                    正在查阅站内资料……
                  </p>
                )}
                {m.notice && <p className="mb-2 rounded-md bg-accent-50 px-2.5 py-1.5 text-[13px] text-accent-700">{m.notice}</p>}
                {m.ai && (
                  <>
                    {m.ai.text.split(/\n+/).filter(Boolean).map((p, j) => (
                      <p key={j} className={j ? 'mt-1.5' : ''}>
                        {p}
                      </p>
                    ))}
                    {m.ai.citations.length > 0 && (
                      <div className="mt-3 border-t border-line pt-2.5">
                        <p className="meta mb-1.5">引用</p>
                        <ol className="space-y-1.5 text-[13px]">
                          {m.ai.citations.map((c, j) => (
                            <li key={c.route} className="flex gap-1.5">
                              <span className="text-ink-3 tabular-nums">[{j + 1}]</span>
                              <span>
                                <Link to={c.route} onClick={closeAssistant} className="link font-medium">
                                  {c.title}
                                </Link>
                                {c.sources.length > 0 && (
                                  <span className="text-ink-3">
                                    {' · '}
                                    {c.sources.map((s, k) => (
                                      <span key={s.url}>
                                        {k > 0 && '、'}
                                        <a href={s.url} target="_blank" rel="noreferrer" className="hover:underline">
                                          {s.name}
                                        </a>
                                      </span>
                                    ))}
                                  </span>
                                )}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </>
                )}
                {m.answer && (
                  <>
                    {m.answer.paragraphs.map((p, j) => (
                      <p key={j} className={j ? 'mt-1.5' : ''}>
                        {p}
                      </p>
                    ))}
                    {m.answer.links.length > 0 && (
                      <div className="mt-3 border-t border-line pt-2.5">
                        <p className="meta mb-1.5">来源与核对</p>
                        <ul className="flex flex-wrap gap-x-3 gap-y-1.5 text-[13px]">
                          {m.answer.links.map((l, j) => (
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
                  </>
                )}
              </div>
            ),
          )}
        </div>

        <div className="border-t border-line px-4 pt-4 pb-[max(16px,env(safe-area-inset-bottom))]">
          {msgs.length > 0 && (
            <div className="scrollbar-none mb-3 flex gap-2 overflow-x-auto" role="group" aria-label="常用问题">
              {questions.map((p) => (
                <button key={p} type="button" disabled={busy} onClick={() => ask(p)} className="chip shrink-0 text-[13px] focus-visible:-outline-offset-4">{p}</button>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="flex gap-2 rounded-md border border-line-strong bg-white p-1.5 focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/10">
            <label htmlFor="assistant-input" className="sr-only">
              向 AI 助手提问
            </label>
            <input id="assistant-input" value={q} maxLength={500} onChange={(e) => setQ(e.target.value)} className="h-11 min-w-0 flex-1 px-2 outline-none" placeholder="输入你的旅行问题…" enterKeyHint="send" />
            <button type="submit" disabled={busy || !q.trim()} className="btn btn-primary size-11 !px-0" aria-label="提问">
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>
    </Modal>
  )
}
