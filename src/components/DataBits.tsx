// 爬取数据的展示片段：外部摘要（署名 + 链接 + 许可 + 语言）、适宜月份与气候、参考费用（估算）。
// 每一块都写明数据来源与口径；“估算”“依据气候数据推导”字样不省略。
import { useState } from 'react'
import { ChevronDown, ExternalLink } from 'lucide-react'
import type { AttractionDetails, CostEstimate, Destination, ExternalSummary } from '../data/types'
import { monthNames } from '../data/vocabulary'
import { historicalDate } from '../lib/attractionInfo'

export function Milestones({ items }: { items: AttractionDetails['milestones'] }) {
  if (!items?.length) return null
  return (
    <ol aria-label="历史节点" className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm leading-relaxed text-ink-2">
      {items.map((item) => (
        <li key={item.date} className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-medium text-brand tabular-nums">
            {item.date.startsWith('-') || item.circa || item.endDate || item.alternativeDate
              ? historicalDate(item) : <time dateTime={item.date}>{historicalDate(item)}</time>}
          </span>
          <span>{item.event}</span>
        </li>
      ))}
    </ol>
  )
}

export function LangBadge({ lang }: { lang: 'zh' | 'en' }) {
  if (lang === 'zh') return null
  return <span className="ml-1.5 rounded border border-line px-1.5 py-px align-middle text-[11.5px] font-medium text-ink-3">英文来源</span>
}

/** 维基百科 / 维基导游摘要：原文（中文优先；只有英文时保留英文，不做翻译），附署名、原文链接与 CC BY-SA 许可 */
export function SummaryBlock({ s, label, expandable }: { s: ExternalSummary; label?: string; expandable?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const split = expandable && s.text.length > 230 ? s.text.indexOf('。', 105) + 1 : 0
  const long = split > 0 && split < s.text.length - 46
  return (
    <div>
      {label && (
        <p className="meta mb-1">
          {label}
          <LangBadge lang={s.lang} />
        </p>
      )}
      <p lang={s.lang === 'en' ? 'en' : 'zh-CN'} className="text-[15px] leading-[1.85] [overflow-wrap:anywhere]">
        {long && !expanded ? s.text.slice(0, split) : s.text}
      </p>
      {long && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="mt-1 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand hover:underline">
          {expanded ? '收起介绍' : '展开完整介绍'}<ChevronDown size={16} aria-hidden="true" className={expanded ? 'rotate-180' : ''} />
        </button>
      )}
      <p className="meta mt-2">
        来源：
        <a href={s.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-0.5">
          {s.source}
          <ExternalLink size={11} aria-label="（站外链接）" />
        </a>
        {' · '}
        <a href={s.licenseUrl} target="_blank" rel="noreferrer" className="link">
          {s.license}
        </a>
        {' · '}检索于 {s.retrievedAt}
      </p>
    </div>
  )
}

/** 适宜月份（依据气候数据推导）+ 月均温 / 月降水表 */
export function MonthsBlock({ d }: { d: Destination }) {
  const sm = d.suitableMonths
  if (!sm) return null
  const months = new Set(sm.months)
  return (
    <div>
      <p className="text-[15px]">
        {sm.months.length ? sm.months.map((m) => monthNames[m - 1]).join('、') : '按本站规则，全年没有月份满足条件'}
        {sm.derived && <span className="ml-2 rounded bg-mint px-1.5 py-px text-[12px] font-medium text-brand-900">依据气候数据推导</span>}
      </p>
      {d.climate && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-center text-[12.5px] tabular-nums">
            <caption className="sr-only">各月平均气温与降水量，绿色为适宜月份</caption>
            <thead>
              <tr className="text-ink-3">
                <th scope="row" className="py-1 pr-2 text-left font-medium">月份</th>
                {monthNames.map((m, i) => (
                  <th key={m} scope="col" className={`py-1 font-medium ${months.has(i + 1) ? 'text-brand' : ''}`}>
                    {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="py-1 pr-2 text-left font-medium whitespace-nowrap text-ink-3">均温 °C</th>
                {d.climate.monthlyMeanTempC.map((t, i) => (
                  <td key={i} className={`py-1 ${months.has(i + 1) ? 'bg-mint font-semibold text-brand-900' : ''}`}>
                    {Math.round(t)}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="py-1 pr-2 text-left font-medium whitespace-nowrap text-ink-3">降水 mm</th>
                {d.climate.monthlyPrecipMm.map((p, i) => (
                  <td key={i} className={`py-1 ${months.has(i + 1) ? 'bg-mint text-brand-900' : 'text-ink-2'}`}>
                    {p}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      {sm.rule && (
        <p className="meta mt-2">
          规则：{sm.rule}。数据：
          {sm.source ? (
            <a href={sm.source.url} target="_blank" rel="noreferrer" className="link">
              {sm.source.name}
            </a>
          ) : null}
          （{sm.source?.license}），检索于 {sm.source?.retrievedAt}。气候均值不代表具体年份的天气。
        </p>
      )}
    </div>
  )
}

/** 参考费用（估算）：每人每天；可按人数 × 天数换算 */
export function CostBlock({ cost, people, days }: { cost: CostEstimate; people?: number; days?: number }) {
  const n = (people ?? 1) * (days ?? 1)
  return (
    <div>
      <p className="text-[15px]">
        每人每天约 <strong className="text-[18px] tabular-nums">{cost.dailyLow.toLocaleString('zh-CN')}–{cost.dailyHigh.toLocaleString('zh-CN')}</strong> 元
        <span className="ml-2 rounded bg-accent-50 px-1.5 py-px text-[12px] font-medium text-accent-700">估算</span>
        <span className="ml-2 text-[14px] text-ink-2">花费水平：{cost.level}</span>
      </p>
      {n > 1 && (
        <p className="mt-1 text-[14px] text-ink-2">
          {people} 人 × {days} 天 ≈ {(cost.dailyLow * n).toLocaleString('zh-CN')}–{(cost.dailyHigh * n).toLocaleString('zh-CN')} 元
        </p>
      )}
      <p className="meta mt-2">
        口径：含{cost.includes}；不含{cost.excludes}。计算：{cost.formula}。{cost.assumption}。数据：
        <a href={cost.source.url} target="_blank" rel="noreferrer" className="link">
          World Bank {cost.source.license}
        </a>
        （价格水平 {cost.dataYear} 年），检索于 {cost.source.retrievedAt}。
      </p>
    </div>
  )
}

export function costRange(cost: CostEstimate | null, people = 1, days = 1): string {
  if (!cost) return '未收录'
  const n = people * days
  return `${(cost.dailyLow * n).toLocaleString('zh-CN')}–${(cost.dailyHigh * n).toLocaleString('zh-CN')} 元（估算）`
}
