import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Info, Sparkles } from 'lucide-react'
import { travelThemes, monthNames } from '../data/vocabulary'
import { emptyConditions, findStore, openAssistant, type FindConditions } from '../lib/store'
import { PageHeader } from '../components/ui'
import { useDocumentTitle } from '../lib/nav'

const steps = ['填写旅行条件', '查看推荐依据', '对比目的地']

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
        <PageHeader title="帮我找目的地" lead="填入已经确定的旅行条件，就能查看适合你的城市和推荐理由。暂时没想好的可以留空。" />
        <ol className="flex items-center gap-3 text-center text-[13px] sm:gap-5 sm:text-[15px]">
          {steps.map((s, i) => (
            <li key={s} className="flex flex-1 flex-col items-center gap-2 sm:flex-none sm:flex-row sm:gap-3">
              <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold tabular-nums ${i ? 'bg-mint text-brand' : 'bg-brand text-white'}`}>{i + 1}</span>
              <span className={i ? 'text-ink-2' : 'font-bold text-brand'}>{s}</span>
              {i < 2 && <span className="hidden h-px w-12 bg-line-strong sm:ml-2 sm:block" />}
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* P1-B2 旅行条件表单区（主） */}
        <section data-block="P1-B2" aria-labelledby="form-title" className="card p-5 md:p-8 lg:col-span-2">
          <h2 id="form-title" className="t-h3">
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
                <p id="budget-help" className="sr-only">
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
              按每人每天的参考费用估算全程花费。适宜月份依据历年气温和降水推算，兴趣标签可以多选。
            </p>

            <div className="flex flex-wrap gap-3 border-t border-line pt-6">
              <button type="submit" className="btn btn-primary min-w-[160px]">
                帮我找目的地 <ArrowRight size={17} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => { setBudgetError(''); findStore.set((s) => ({ ...s, draft: emptyConditions })) }} className="btn btn-secondary">
                清空条件
              </button>
            </div>
          </form>
        </section>

        {/* P1-B3 AI 助手辅助入口卡片（辅） */}
        <aside data-block="P1-B3" aria-labelledby="ai-entry" className="flex flex-col gap-4 self-start rounded-lg bg-brand-900 p-6 text-white md:p-8">
          <span className="grid size-11 place-items-center rounded-md bg-white/10 text-mint-200">
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <h2 id="ai-entry" className="t-h3">
            还没想好？问问 AI 助手
          </h2>
          <p className="text-[15px] text-white/85">试着问“想看自然风光可以去哪？”或“参考费用怎么算？”助手会根据站内资料回答，并附上来源。</p>
          <button type="button" onClick={() => openAssistant({ kind: 'find', conditions: draft })} className="btn btn-light mt-1 self-start">
            打开 AI 助手 <ArrowRight size={16} aria-hidden="true" />
          </button>
        </aside>
      </div>
    </div>
  )
}
