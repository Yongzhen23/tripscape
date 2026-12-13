import type { Attraction, AttractionDetails, Heritage, Milestone } from '../data/types'
import { sourceLanguages } from '../data/vocabulary'

// 只统计实际入场说明；旧稿中的“可到官网查询”不作为已收录规则。
export const visitFields = [
  { value: 'hours', label: '开放时间' },
  { value: 'duration', label: '游览时长' },
  { value: 'fee', label: '参考费用' },
  { value: 'booking', label: '预约与入场' },
  { value: 'luggage', label: '行李与寄存' },
  { value: 'mobility', label: '无障碍与亲子' },
  { value: 'directions', label: '如何前往' },
  { value: 'story', label: '景点解读' },
  { value: 'milestones', label: '历史节点' },
  { value: 'heritage', label: '世界遗产关联' },
] as const
export type VisitField = typeof visitFields[number]['value']

export function heritageDate({ year, added }: Heritage) {
  return added ? `${added} 年扩展时纳入（项目首次列入于 ${year} 年）` : `${year} 年列入`
}

export function heritageText(entry: Heritage) {
  return `“${entry.title}”（${entry.category}） · ${heritageDate(entry)}。${entry.note}`
}

// 历史日期是事件发生的当地日历日，不随浏览者时区换日。
export function historicalDate({ date, circa, endDate, alternativeDate }: Omit<Milestone, 'event'>): string {
  const [year, month, day] = date.replace(/^-/, '').split('-').map(Number)
  const start = `${circa ? '约' : ''}${date.startsWith('-') ? '公元前' : ''}${year}年${month ? `${month}月` : ''}${day ? `${day}日` : ''}`
  if (alternativeDate) return `${start}或${historicalDate({ date: alternativeDate, circa })}`
  return endDate ? `${start}至${historicalDate({ date: endDate })}` : start
}

// 对照年份时保留完整的事件及断代说法；“约 1188 年或约 1190 年”不包含 1189 年。
export function milestonesFor(a: Attraction, year?: number) {
  const items = a.details?.milestones
  const asYear = (date: string) => parseInt(date, 10)
  return year == null ? items : items?.filter(({ date, endDate, alternativeDate }) => asYear(date) === year ||
    (endDate && asYear(date) < year && year <= asYear(endDate)) ||
    (alternativeDate && asYear(alternativeDate) === year))
}

export function milestoneText(a: Attraction, year?: number) {
  return milestonesFor(a, year)?.map((item) => `${historicalDate(item)}：${item.event}。`).join('')
}

export function storyCredit({ story, milestoneLang, milestoneYearOnly, milestoneRefs, milestoneArticle }: AttractionDetails) {
  if (milestoneLang === 'both') {
    const pair = milestoneArticle ? `英文和${sourceLanguages[milestoneArticle.lang]}` : '中英文'
    return `解读据${story?.lang === 'zh' ? '中文' : '英文'}维基百科整理，历史节点逐条核对${pair}维基百科正文`
  }
  const lang = milestoneLang && milestoneLang !== story?.lang ? '中英文' : story?.lang === 'zh' ? '中文' : '英文'
  if (milestoneRefs?.length) return `解读据${lang}维基百科正文整理，历史节点据${[...new Set(milestoneRefs.map((r) => r.org))].join('、')}资料整理`
  const crossCheck = milestoneLang ? `，主要事件的${milestoneYearOnly ? '年份' : '日期'}经 Wikidata 核对` : ''
  return `据${lang}维基百科正文整理${crossCheck}`
}

// 小组概况侧重游览体验。追问年代时优先用有年代的中文资料，避免只返回不含日期的原稿。
export function historicalBackground(a: Attraction) {
  const introduction = a.details?.introduction
  const wiki = a.wiki?.lang === 'zh' ? a.wiki.text : undefined
  const dated = /(?:\d+\s*(?:年|世纪)|[明清唐宋汉秦]代)/
  const useWiki = wiki && (!introduction || (!dated.test(introduction) && dated.test(wiki)))
  const text = useWiki ? wiki : introduction
  if (text) return { text, ids: useWiki ? [`${a.qid}-wiki`] : [`${a.qid}-wiki`, `${a.qid}-en`] }
  return { text: a.overview?.join('') ?? a.summary, ids: [a.overviewId] }
}

/** 详情页、站内检索和助手共用同一组可用字段；不把票价缺失当成免费。 */
export function visitInfo(a: Attraction) {
  const { details, visit, guide } = a
  return {
    hours: visit?.hours,
    duration: visit?.duration,
    booking: visit?.booking,
    luggage: visit?.luggage?.text,
    mobility: visit?.mobility?.text,
    inquiry: !visit?.booking ? guide?.booking : undefined,
    fee: [visit?.fee, guide?.feeNote].filter(Boolean).join(''),
    directions: [details?.directions, visit?.access].filter(Boolean).join(''),
    story: details?.story?.title,
    milestones: milestoneText(a),
    heritage: details?.heritage?.map(heritageText).join('\n'),
    address: visit?.address ?? details?.address,
    scale: details?.height != null ? `高度约 ${details.height} 米。` : details?.elevation != null ? `海拔约 ${details.elevation} 米。` : '',
  }
}
