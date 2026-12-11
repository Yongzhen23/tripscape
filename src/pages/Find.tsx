import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Info, Sparkles } from 'lucide-react'
import { travelThemes, monthNames } from '../data/vocabulary'
import { emptyConditions, findStore, openAssistant, type FindConditions } from '../lib/store'
import { PageHeader } from '../components/ui'
import { useDocumentTitle } from '../lib/nav'

const steps = [
  { n: 1, title: '填写旅行条件', text: '旅行预算、旅行天数、出行月份和兴趣标签，都可以只填一部分。' },
  { n: 2, title: '查看候选目的地', text: '每个候选都逐条列出推荐依据：哪些条件命中、哪些未命中，以及数据来自哪里。' },
  { n: 3, title: '查看详情或加入对比', text: '进入目的地详情核实信息，或把两三个候选加入对比。' },
]

/** P1 帮我找目的地 */
export default function Find() {
  useDocumentTitle('帮我找目的地')
  const { draft } = findStore.use()
  const navigate = useNavigate()
  const [budgetError, setBudgetError] = useState('')
  const set = (patch: Partial<FindConditions>) => findStore.set((s) => ({ ...s, draft: { ...s.draft, ...patch } }))
  const toggleTheme = (t: string) => set({ themes: draft.themes.includes(t) ? draft.themes.filter((x) => x !== t) : [...draft.themes, t] })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (draft.budget && !(Number(draft.budget) > 0)) {
      setBudgetError('旅行预算请填写大于 0 的数字（单位：元），或留空')
      document.getElementById('budget')?.focus()
      return
    }
    setBudgetError('')
    findStore.set((s) => ({ ...s, submitted: { ...s.draft } }))
    navigate('/find/results')
  }

  return (
    <div className="container-page">
      {/* P1-B1 页面引导与步骤说明区 */}
      <section data-block="P1-B1">
        <PageHeader eyebrow="P1 · Find" title="帮我找目的地" en="Where to next" lead="还没确定去哪里？填写旅行条件，网站从已收录的目的地中筛选候选，并说明每个候选的推荐依据。" />
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="flex gap-3 rounded-[3px] border border-line bg-surface/60 p-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-[13px] font-bold text-white tabular-nums">{s.n}</span>
              <div>
                <h2 className="t-h3 !text-[18px]">{s.title}</h2>
                <p className="mt-0.5 text-[14px] text-ink-2">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* P1-B2 旅行条件表单区（主） */}
        <section data-block="P1-B2" aria-labelledby="form-title" className="card p-5 md:p-8 lg:col-span-2">
          <h2 id="form-title" className="font-display text-[26px] leading-tight md:text-[30px]">
            旅行条件
          </h2>
          <form onSubmit={submit} noValidate className="mt-6 space-y-6">
            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label htmlFor="budget" className="field-label">
                  旅行预算
                </label>
                <div className="relative">
                  <input
                    id="budget"
                    inputMode="numeric"
                    value={draft.budget}
                    onChange={(e) => set({ budget: e.target.value.replace(/[^\d]/g, '') })}
                    className="field pr-20"
                    aria-invalid={budgetError ? true : undefined}
                    aria-describedby={budgetError ? 'budget-error budget-help' : 'budget-help'}
                    placeholder="如 6000"
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-ink-3">元/人·全程</span>
                </div>
                {budgetError && (
                  <p id="budget-error" className="mt-1.5 text-[13px] font-medium text-[#b42318]">
                    {budgetError}
                  </p>
                )}
                <p id="budget-help" className="meta mt-1.5">
                  人民币，按每人全程计
                </p>
              </div>
              <div>
                <label htmlFor="days" className="field-label">
                  旅行天数
                </label>
                <select id="days" value={draft.days} onChange={(e) => set({ days: e.target.value })} className="field">
                  <option value="">未定</option>
                  {Array.from({ length: 14 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={String(n)}>
                      {n} 天
                    </option>
                  ))}
                  <option value="15">15 天及以上</option>
                </select>
              </div>
              <div>
                <label htmlFor="month" className="field-label">
                  出行月份
                </label>
                <select id="month" value={draft.month} onChange={(e) => set({ month: e.target.value })} className="field">
                  <option value="">未定</option>
                  {monthNames.map((m, i) => (
                    <option key={m} value={String(i + 1)}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <fieldset>
              <legend className="field-label">
                兴趣标签 <span className="font-normal text-ink-3">（旅行主题，可多选）</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {travelThemes.map((t) => {
                  const on = draft.themes.includes(t)
                  return (
                    <label key={t} className="chip cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2" data-on={on}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleTheme(t)} />
                      {on && <Check size={15} aria-hidden="true" />}
                      {t}
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <p className="flex gap-2 rounded-[10px] bg-mint/60 px-3.5 py-3 text-[13.5px] leading-relaxed text-ink-2">
              <Info size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-brand" />
              旅行预算与旅行天数会和目的地的参考费用（估算，每人每天 × 天数）比较；出行月份会和适宜月份（依据气候数据推导）比较；兴趣标签与目的地的旅行主题匹配。
            </p>

            <div className="flex flex-wrap gap-3 border-t border-line pt-6">
              <button type="submit" className="btn btn-primary min-w-[160px]">
                帮我找目的地
              </button>
              <button type="button" onClick={() => findStore.set((s) => ({ ...s, draft: emptyConditions }))} className="btn btn-secondary">
                清空条件
              </button>
            </div>
          </form>
        </section>

        {/* P1-B3 AI 助手辅助入口卡片（辅） */}
        <aside data-block="P1-B3" aria-labelledby="ai-entry" className="card flex flex-col gap-3 self-start p-5 md:p-6">
          <span className="grid size-10 place-items-center rounded-[2px] bg-mint text-brand">
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <h2 id="ai-entry" className="t-h3 !text-[18px]">
            想用一句话描述需求？
          </h2>
          <p className="text-[14.5px] text-ink-2">偏好还比较模糊时，可以打开 AI 助手提问，例如“推荐依据是怎么得出的”“想看自然风光可以去哪”。</p>
          <p className="meta">条件表单仍是推荐的主要方式；助手只根据站内资料回答，并附来源链接。</p>
          <button type="button" onClick={() => openAssistant({ kind: 'find', conditions: draft })} className="btn btn-secondary mt-1 self-start">
            <Sparkles size={16} aria-hidden="true" />
            打开 AI 助手
          </button>
        </aside>
      </div>
    </div>
  )
}
