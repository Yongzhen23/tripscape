import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Info, Loader2, Send, Sparkles, X } from 'lucide-react'
import { answer, contextTitle, presetQuestions, type Answer } from '../lib/assistant'
import { closeAssistant, uiStore } from '../lib/store'
import { askApi, getApiStatus, type ApiCitation, type ApiStatus } from '../lib/assistantApi'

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
  'claude-haiku-5-5': 'Claude Haiku 5.5',
  'gemini-3.8-flash': 'Gemini 3.8 Flash',
  'gemini-3.7-flash': 'Gemini 3.7 Flash（免费层）',
  'gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite（免费层）',
  '@cf/google/gemma-4-26b-a4b-it': 'Gemma 4 26B（Cloudflare Workers AI）',
  '@cf/openai/gpt-oss-20b': 'gpt-oss-20b（Cloudflare Workers AI）',
}

/** G4 AI 助手侧边面板（P1、P2.1、P3.1）：服务端配置 AI 提供商（Workers AI / Gemini / Anthropic）时调用模型，只依据站内资料回答并给出引用；未配置时使用离线规则化回答。可随时退出 */
export function AssistantDrawer() {
  const { assistant: ctx } = uiStore.use()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [q, setQ] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const key = ctx ? JSON.stringify(ctx.kind === 'find' ? { k: 'find' } : ctx) : ''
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
  const ask = async (question: string) => {
    const text = question.trim()
    if (!text || busy) return
    setQ('')
    const status = api.status === 'unknown' ? (await getApiStatus()).status : api.status
    if (status !== 'ready') {
      setMsgs((m) => [...m, { role: 'user', text }, { role: 'bot', answer: answer(ctx, text) }])
      return
    }
    setMsgs((m) => [...m, { role: 'user', text }, { role: 'bot', pending: true }])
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
            <h2 id="assistant-title" className="flex items-center gap-2 t-h3 !text-[18px]">
              <Sparkles size={18} aria-hidden="true" className="text-brand" />
              AI 助手
              {api.status !== 'ready' && <span className="rounded-full bg-mint px-2 py-0.5 text-[12px] font-semibold text-brand-900">离线演示</span>}
            </h2>
            <button ref={closeRef} type="button" onClick={closeAssistant} className="btn btn-secondary btn-sm">
              <X size={16} aria-hidden="true" />
              退出助手
            </button>
          </div>
          {api.status === 'ready' ? (
            <p className="mt-2 flex gap-1.5 text-[12.5px] leading-snug text-ink-3">
              <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
              由 {MODEL_LABEL[api.model ?? ''] ?? api.model} 生成，只依据站内资料回答，资料里没有的会直接说明。回答附引用，请回到详情页或来源核对。
            </p>
          ) : (
            <p className="mt-2 flex gap-1.5 rounded-md bg-accent-50 px-2.5 py-2 text-[12.5px] leading-snug text-accent-700" role="status">
              <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0" />
              {api.status === 'not_configured'
                ? 'AI 未配置（站点管理员未提供密钥或 AI 绑定），以下为离线演示回答：按站内资料规则化生成，附来源链接。'
                : api.status === 'unavailable'
                  ? 'AI 接口不可用，以下为离线演示回答：按站内资料规则化生成，附来源链接。'
                  : '正在检查 AI 服务状态……'}
            </p>
          )}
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

        <div className="border-t border-line px-5 pt-3 pb-4">
          <p className="meta mb-2">常用问题</p>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {presetQuestions(ctx).map((p) => (
              <button key={p} type="button" disabled={busy} onClick={() => ask(p)} className="chip !min-h-8 !text-[13px]">
                {p}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="flex gap-2">
            <label htmlFor="assistant-input" className="sr-only">
              向 AI 助手提问
            </label>
            <input id="assistant-input" value={q} maxLength={500} onChange={(e) => setQ(e.target.value)} className="field !h-11 flex-1" placeholder="输入问题，例如“几月去合适”" />
            <button type="submit" disabled={busy} className="btn btn-primary !px-3.5" aria-label="提问">
              <Send size={16} aria-hidden="true" />
              提问
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}
