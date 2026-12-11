// P1.1 推荐：只用素材里有数据的字段匹配。
// 兴趣标签 ↔ 目的地旅行主题（逐条附素材依据）；出行月份 ↔ 适宜月份（素材未收录，诚实说明）；
// 旅行预算 / 旅行天数 ↔ 参考费用（素材未收录，诚实说明）。资料缺失 ≠ 不符合条件（04 导航流程 任务二）。
import { destinations } from '../data/destinations'
import type { Destination, ThemeEvidence } from '../data/types'
import type { FindConditions } from './store'

export type ReasonStatus = 'hit' | 'miss' | 'missing-data'
export interface Reason {
  status: ReasonStatus
  label: string
  detail: string
  evidence?: ThemeEvidence
}
export interface Candidate {
  item: Destination
  matched: string[]
  missed: string[]
  level: 'full' | 'partial' | 'any'
  reasons: Reason[]
}
export interface RecommendResult {
  candidates: Candidate[]
  /** 没有任何目的地命中所选兴趣标签 */
  noMatch: boolean
  /** 所选标签在全部目的地中都没有对应素材 */
  uncoveredThemes: string[]
}

export function recommend(c: FindConditions): RecommendResult {
  const selected = c.themes
  const all: Candidate[] = destinations.map((d) => {
    const own = d.themes.map((t) => t.theme as string)
    const matched = selected.filter((t) => own.includes(t))
    const missed = selected.filter((t) => !own.includes(t))
    const reasons: Reason[] = []
    for (const t of matched) {
      const ev = d.themes.find((x) => x.theme === t)!
      reasons.push({ status: 'hit', label: `兴趣标签“${t}”`, detail: `命中旅行主题“${t}”`, evidence: ev })
    }
    for (const t of missed) {
      reasons.push({ status: 'miss', label: `兴趣标签“${t}”`, detail: `已收录素材中没有与“${t}”对应的内容` })
    }
    if (c.month) {
      reasons.push({
        status: 'missing-data',
        label: `出行月份 ${c.month}月`,
        detail: d.suitableMonths ? '' : '该目的地的适宜月份尚未收录，出行月份暂未参与筛选',
      })
    }
    if (c.budget || c.days) {
      const parts = [c.budget && `旅行预算 ${c.budget} 元/人`, c.days && `旅行天数 ${c.days} 天`].filter(Boolean).join('、')
      reasons.push({ status: 'missing-data', label: parts, detail: '参考费用尚未收录，旅行预算与旅行天数暂未参与筛选' })
    }
    const level: Candidate['level'] = !selected.length ? 'any' : missed.length === 0 ? 'full' : 'partial'
    return { item: d, matched, missed, level, reasons }
  })

  const candidates = selected.length ? all.filter((x) => x.matched.length > 0) : all
  candidates.sort((a, b) => b.matched.length - a.matched.length)
  const uncoveredThemes = selected.filter((t) => !destinations.some((d) => d.themes.some((x) => x.theme === t)))
  return { candidates, noMatch: selected.length > 0 && candidates.length === 0, uncoveredThemes }
}
