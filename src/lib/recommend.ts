// P1.1 推荐：逐条比较用户条件与目的地数据，每条依据都标明命中 / 未命中 / 资料不足及数据来源。
// 兴趣标签 ↔ 旅行主题（小组素材摘句或爬取数据的推导规则）；
// 出行月份 ↔ 适宜月份（依据 Open-Meteo 气候数据按规则推导）；
// 旅行预算（元/人，全程）+ 旅行天数 ↔ 参考费用（估算，World Bank 价格水平 × 公开公式）。
// 资料缺失 ≠ 不符合条件（04 导航流程 任务二）：缺数据时标“资料不足”，不扣分也不排除。
import { destinations } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import type { Destination, ThemeEvidence } from '../data/types'
import type { FindConditions } from './store'

export type ReasonStatus = 'hit' | 'miss' | 'missing-data'
export interface Reason {
  status: ReasonStatus
  label: string
  detail: string
  /** 补充说明不进入推荐条件计数。 */
  supplementary?: boolean
  evidence?: ThemeEvidence
  /** 数据来源说明（名称 + 链接） */
  source?: { name: string; url: string }
}
export interface Candidate {
  item: Destination
  matched: string[]
  missed: string[]
  level: 'full' | 'partial' | 'any'
  reasons: Reason[]
  score: number
  /** 按所填天数估算的每人全程参考费用 */
  tripCost: { low: number; high: number; days: number } | null
}
export interface RecommendResult {
  candidates: Candidate[]
  /** 没有任何目的地命中所选兴趣标签 */
  noMatch: boolean
  /** 所选标签在全部目的地中都没有对应资料 */
  uncoveredThemes: string[]
}

const fmt = (n: number) => n.toLocaleString('zh-CN')

export function evidenceText(ev: ThemeEvidence): string {
  if (ev.quote) return `「${ev.quote}」`
  const names = (ev.evidence ?? []).map((s) => attractionBySlug[s]?.name).filter(Boolean)
  return `${ev.why ?? '规则推导'}${names.length ? `：${names.slice(0, 4).join('、')}` : ''}`
}

/** 住宿价格分档（每晚，人民币，按价格升序）；原文未分档但有价格时作为单一档“未分档” */
export function lodgingTiers(d: Destination): { label: string; price: number }[] {
  const sl = d.practical?.sleep
  if (!sl) return []
  const tiers = sl.tiers.filter((t) => t.medianCNY).map((t) => ({ label: t.label as string, price: t.medianCNY! }))
  if (tiers.length) return tiers.sort((a, b) => a.price - b.price)
  return sl.untiered ? [{ label: '未分档', price: sl.untiered.medianCNY }] : []
}

export function recommend(c: FindConditions): RecommendResult {
  const selected = c.themes
  const month = c.month ? Number(c.month) : null
  const budget = c.budget ? Number(c.budget) : null
  const days = c.days ? Number(c.days) : null

  const all: Candidate[] = destinations.map((d) => {
    const own = d.themes.map((t) => t.theme as string)
    const matched = selected.filter((t) => own.includes(t))
    const missed = selected.filter((t) => !own.includes(t))
    const reasons: Reason[] = []
    let hits = 0
    let misses = 0
    for (const t of matched) {
      const ev = d.themes.find((x) => x.theme === t)!
      reasons.push({ status: 'hit', label: `兴趣标签“${t}”`, detail: `命中旅行主题“${t}”${ev.quote ? '' : '（依据收录景点推导）'}`, evidence: ev })
    }
    for (const t of missed) reasons.push({ status: 'miss', label: `兴趣标签“${t}”`, detail: `站内资料中没有与“${t}”对应的内容` })

    // 出行月份 ↔ 适宜月份
    if (month) {
      const sm = d.suitableMonths
      const source = sm?.source ? { name: sm.source.name, url: sm.source.url } : undefined
      if (!sm) reasons.push({ status: 'missing-data', label: `出行月份 ${month}月`, detail: '该目的地的适宜月份尚未收录，出行月份未参与比较' })
      else if (sm.months.includes(month)) {
        hits++
        reasons.push({ status: 'hit', label: `出行月份 ${month}月`, detail: `在适宜月份内（${sm.months.map((m) => `${m}月`).join('、')}）${sm.derived ? '；适宜月份依据气候数据推导' : ''}`, source })
      } else {
        misses++
        const t = d.climate ? `；该月平均气温约 ${Math.round(d.climate.monthlyMeanTempC[month - 1])}°C、降水约 ${d.climate.monthlyPrecipMm[month - 1]} 毫米` : ''
        reasons.push({
          status: 'miss',
          label: `出行月份 ${month}月`,
          detail: `${sm.months.length ? `不在适宜月份内（${sm.months.map((m) => `${m}月`).join('、')}）` : '按本站气候规则全年没有适宜月份'}${t}`,
          source,
        })
      }
    }

    // 旅行预算 + 旅行天数 ↔ 参考费用（估算）
    const tripCost = d.cost && days ? { low: d.cost.dailyLow * days, high: d.cost.dailyHigh * days, days } : null
    if (budget) {
      const source = d.cost ? { name: 'World Bank 价格水平比（估算公式见目的地详情）', url: d.cost.source.url } : undefined
      if (!d.cost) {
        if (!days || !lodgingTiers(d).length) reasons.push({ status: 'missing-data', label: `旅行预算 ${fmt(budget)} 元/人`, detail: '参考费用与住宿价格分档都未收录，旅行预算未参与比较' })
      }
      else if (!days)
        reasons.push({
          status: 'missing-data',
          label: `旅行预算 ${fmt(budget)} 元/人`,
          detail: `未填写旅行天数，无法换算全程费用；参考费用（估算）为每人每天 ${fmt(d.cost.dailyLow)}–${fmt(d.cost.dailyHigh)} 元`,
          source,
        })
      else if (budget >= tripCost!.low) {
        hits++
        reasons.push({
          status: 'hit',
          label: `旅行预算 ${fmt(budget)} 元/人 · ${days} 天`,
          detail: `${budget >= tripCost!.high ? '高于' : '落在'}估算区间 ${fmt(tripCost!.low)}–${fmt(tripCost!.high)} 元${budget >= tripCost!.high ? '上限' : '内'}（每人每天 ${fmt(d.cost.dailyLow)}–${fmt(d.cost.dailyHigh)} 元 × ${days} 天，估算值）`,
          source,
        })
      } else {
        misses++
        reasons.push({
          status: 'miss',
          label: `旅行预算 ${fmt(budget)} 元/人 · ${days} 天`,
          detail: `低于估算区间下限 ${fmt(tripCost!.low)} 元（每人每天 ${fmt(d.cost.dailyLow)}–${fmt(d.cost.dailyHigh)} 元 × ${days} 天，估算值）`,
          source,
        })
      }
    }

    // 旅行预算 ↔ 住宿价格分档（Wikivoyage 原文价格，按 World Bank 汇率换算）：
    // 有参考费用估算时作为补充说明（不重复计分）；没有估算时作为预算比较的依据。
    const lt = lodgingTiers(d)
    if (budget && days && lt.length) {
      const perDay = budget / days
      const affordable = lt.filter((t) => t.price <= perDay)
      const best = affordable[affordable.length - 1]
      const source = { name: `Wikivoyage《${d.practical!.sleep!.page.title}》住宿章节（原文价格）`, url: d.practical!.sleep!.url }
      const list = lt.map((t) => `${t.label} ${fmt(t.price)} 元`).join('、')
      const counts = !d.cost
      if (best) {
        if (counts) hits++
        reasons.push({
          status: 'hit',
          supplementary: !counts,
          label: `住宿分档 · 每人每天预算约 ${fmt(Math.round(perDay))} 元`,
          detail: `可覆盖“${best.label}”档住宿（每晚约 ${fmt(best.price)} 元）；各档每晚中位数：${list}（原文价格按汇率换算，多为每间房价）${counts ? '' : '；仅作参考，不重复计分'}`,
          source,
        })
      } else {
        if (counts) misses++
        reasons.push({
          status: 'miss',
          supplementary: !counts,
          label: `住宿分档 · 每人每天预算约 ${fmt(Math.round(perDay))} 元`,
          detail: `低于最便宜一档“${lt[0].label}”的住宿每晚中位数 ${fmt(lt[0].price)} 元；各档：${list}${counts ? '' : '；仅作参考，不重复计分'}`,
          source,
        })
      }
    }

    const anyCondition = selected.length > 0 || hits + misses > 0
    const level: Candidate['level'] = !anyCondition ? 'any' : missed.length === 0 && misses === 0 ? 'full' : 'partial'
    const score = matched.length * 2 + hits - misses * 0.5
    return { item: d, matched, missed, level, reasons, score, tripCost }
  })

  const candidates = selected.length ? all.filter((x) => x.matched.length > 0) : all
  candidates.sort((a, b) => (a.level === 'full' ? 0 : 1) - (b.level === 'full' ? 0 : 1) || b.score - a.score || (b.item.groupAuthored ? 1 : 0) - (a.item.groupAuthored ? 1 : 0))
  const uncoveredThemes = selected.filter((t) => !destinations.some((d) => d.themes.some((x) => x.theme === t)))
  return { candidates, noMatch: selected.length > 0 && candidates.length === 0, uncoveredThemes }
}
