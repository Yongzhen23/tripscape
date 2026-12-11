// G4 检索增强：把站内数据集（城市目的地、景点、小组素材）切成文档，用 BM25 关键词检索，
// 当前页面对象优先，拼成 ≈4k tokens 以内的精简上下文。前端离线回答与服务端 AI 接口共用。
import { destinations } from '../data/destinations'
import { attractions } from '../data/attractions'
import { sources } from '../data/sources'
import { monthNames } from '../data/vocabulary'
import type { Attraction, Destination, Practical } from '../data/types'

/** 服务端注入完整实用信息（前端核心数据里的 practical 是精简版）；未注入时使用精简版 */
let practicalLookup: ((slug: string) => Practical | null) | null = null
export function setPracticalLookup(fn: (slug: string) => Practical | null) {
  practicalLookup = fn
}

export interface DocSource {
  name: string
  url: string
}
export interface Doc {
  id: string // destination:beijing / attraction:colosseum
  kind: 'destination' | 'attraction'
  slug: string
  title: string
  route: string
  text: string
  sources: DocSource[]
}

const uniqSources = (list: (DocSource | null | undefined)[]) => {
  const seen = new Set<string>()
  return list.filter((s): s is DocSource => !!s && !!s.url && !seen.has(s.url) && !!seen.add(s.url))
}
const srcOf = (id?: string | null): DocSource | null => (id && sources[id] ? { name: `${sources[id].org}《${sources[id].sourceTitle}》`, url: sources[id].url } : null)

function destinationDoc(d: Destination): Doc {
  const parts: string[] = []
  parts.push(`${d.name}${d.latin ? `（${d.latin}）` : ''}：${d.country}，${d.continent}的城市目的地。`)
  if (d.groupAuthored) parts.push('【小组整理内容】')
  if (d.overview?.length) parts.push(d.overview.join(''))
  if (d.wiki) parts.push(`简介（${d.wiki.lang === 'zh' ? '中文维基百科' : '英文维基百科，原文为英文'}）：${d.wiki.text}`)
  if (d.voyage) parts.push(`旅行指南摘要（维基导游）：${d.voyage.text}`)
  if (d.themes.length)
    parts.push(`旅行主题：${d.themes.map((t) => (t.quote ? `${t.theme}（依据“${t.quote}”）` : `${t.theme}（${t.why ?? '规则推导'}）`)).join('；')}。`)
  if (d.suitableMonths) {
    const m = d.suitableMonths.months
    parts.push(
      m.length
        ? `适宜月份（依据气候数据推导，${d.suitableMonths.rule}）：${m.map((x) => monthNames[x - 1]).join('、')}。`
        : `适宜月份：按本站规则（${d.suitableMonths.rule}）没有月份满足。`,
    )
  }
  if (d.climate) parts.push(`月平均气温（°C，1–12月）：${d.climate.monthlyMeanTempC.join('、')}；月降水量（毫米）：${d.climate.monthlyPrecipMm.join('、')}。`)
  if (d.cost)
    parts.push(
      `参考费用（估算）：每人每天约 ${d.cost.dailyLow}–${d.cost.dailyHigh} 元人民币，花费水平${d.cost.level}；口径：含${d.cost.includes}，不含${d.cost.excludes}；公式：${d.cost.formula}；${d.cost.assumption}。`,
    )
  else parts.push('参考费用：未收录。')
  const p = practicalLookup?.(d.slug) ?? d.practical
  if (p) {
    const tierText = (sec: NonNullable<typeof p.sleep>, unit: string) => {
      const t = sec.tiers.filter((x) => x.medianCNY).map((x) => `${x.label}档约 ${x.medianCNY} 元`)
      if (t.length) return `${t.join('、')}（${unit}，Wikivoyage 原文价格的中位数按汇率换算）`
      if (sec.untiered) return `约 ${sec.untiered.medianCNY} 元（${unit}，未分档，${sec.untiered.n} 个条目中位数）`
      return null
    }
    const sl = p.sleep && tierText(p.sleep, '住宿每晚')
    const ea = p.eat && tierText(p.eat, '餐饮')
    parts.push(`住宿价格分档：${sl ?? '未收录'}。餐饮价格分档：${ea ?? '未收录'}。“经济/舒适/高端”每人每天总预算：未收录。`)
    if (p.hubs.airports.length) parts.push(`机场：${p.hubs.airports.map((a) => `${a.name}${a.iata ? `（${a.iata}）` : ''}`).join('、')}。`)
    if (p.hubs.stations.length) parts.push(`主要火车站：${p.hubs.stations.map((a) => a.name).join('、')}。`)
    if (p.getIn) parts.push(`抵达方式（维基导游${p.getIn.lang === 'en' ? '英文原文' : ''}）：${[p.getIn.intro, ...p.getIn.modes.slice(0, 4).map((m) => `${m.title}：${m.text ?? ''}`)].filter(Boolean).join(' ')}`)
    if (p.getAround) parts.push(`市内交通（维基导游${p.getAround.lang === 'en' ? '英文原文' : ''}）：${[p.getAround.intro, ...p.getAround.modes.slice(0, 4).map((m) => `${m.title}：${m.text ?? ''}`)].filter(Boolean).join(' ')}`)
    if (p.lodging) parts.push(`OpenStreetMap 城市中心 ${p.lodging.radiusM} 米内住宿点 ${p.lodging.total} 个，例如：${p.lodging.items.slice(0, 5).map((l) => l.name).join('、')}（无价格）。`)
  }
  if (d.population) parts.push(`人口约 ${d.population.value.toLocaleString('zh-CN')}${d.population.year ? `（${d.population.year} 年）` : ''}。`)
  if (d.transport) parts.push(`${d.transport.title}：${d.transport.paragraphs.join('')}`)
  if (d.food) parts.push(`特色美食·${d.food.name}：${d.food.paragraphs.join('')}`)
  const sights = d.attractions.map((s) => attractions.find((a) => a.slug === s)?.name).filter(Boolean)
  if (sights.length) parts.push(`站内收录的景点：${sights.join('、')}。`)
  parts.push('签证与入境要求：未收录。')
  return {
    id: `destination:${d.slug}`,
    kind: 'destination',
    slug: d.slug,
    title: d.name,
    route: `/destinations/${d.slug}`,
    text: parts.join('\n'),
    sources: uniqSources([
      srcOf(d.overviewId),
      srcOf(d.transport?.id),
      srcOf(d.food?.id),
      d.wiki && { name: d.wiki.source, url: d.wiki.url },
      d.voyage && { name: d.voyage.source, url: d.voyage.url },
      d.suitableMonths?.source && { name: d.suitableMonths.source.name, url: d.suitableMonths.source.url },
      d.cost && { name: d.cost.source.name, url: d.cost.source.url },
      ...(d.practical?.voyagePages ?? []).map((pg) => ({ name: `维基导游《${pg.title}》（${pg.lang === 'zh' ? '中文' : '英文'}）`, url: pg.url })),
      d.practical?.lodging ? { name: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright' } : null,
      d.qid ? { name: 'Wikidata', url: `https://www.wikidata.org/wiki/${d.qid}` } : null,
    ]),
  }
}

function attractionDoc(a: Attraction): Doc {
  const parts: string[] = []
  const city = a.destination ? destinations.find((d) => d.slug === a.destination) : null
  parts.push(`${a.name}${a.nameEn && a.nameEn !== a.name ? `（${a.nameEn}）` : ''}：位于${a.location}。`)
  if (a.groupAuthored) parts.push('【小组整理内容】')
  if (a.variants.length) parts.push(`别称：${a.variants.slice(0, 8).join('、')}。`)
  if (a.landscapeTypes.length) parts.push(`景观类型：${a.landscapeTypes.join('、')}。`)
  if (a.themes.length) parts.push(`旅行主题：${a.themes.join('、')}。`)
  if (a.worldHeritage) parts.push('列入联合国教科文组织世界遗产（Wikidata）。')
  if (a.overview?.length) parts.push(a.overview.join(''))
  if (a.wiki) parts.push(`简介（${a.wiki.lang === 'zh' ? '中文维基百科' : '英文维基百科，原文为英文'}）：${a.wiki.text}`)
  if (a.guide) {
    parts.push(`预约要求：${a.guide.booking}`)
    if (a.guide.tips.length) parts.push(`游览建议：${a.guide.tips.join('')}`)
    if (a.guide.feeNote) parts.push(`费用说明：${a.guide.feeNote}`)
  }
  parts.push('开放时间与门票价格：站内未收录，以官方页面为准。')
  if (city) parts.push(`所属城市目的地：${city.name}${a.cityDistanceKm != null && a.cityDistanceKm > 30 ? `（距市中心约 ${a.cityDistanceKm} 公里）` : ''}。`)
  if (a.website) parts.push(`官方网站：${a.website}`)
  return {
    id: `attraction:${a.slug}`,
    kind: 'attraction',
    slug: a.slug,
    title: a.name,
    route: `/attractions/${a.slug}`,
    text: parts.join('\n'),
    sources: uniqSources([
      srcOf(a.overviewId),
      srcOf(a.officialId),
      a.wiki && { name: a.wiki.source, url: a.wiki.url },
      a.website ? { name: '官方网站', url: a.website } : null,
      a.qid ? { name: 'Wikidata', url: `https://www.wikidata.org/wiki/${a.qid}` } : null,
    ]),
  }
}

// ---------------- BM25 ----------------
const CJK = /[㐀-鿿豈-﫿]/
export function tokenize(text: string): string[] {
  const out: string[] = []
  const s = text.toLowerCase()
  for (const w of s.match(/[a-z0-9À-ɏ]+/g) || []) if (w.length > 1) out.push(w)
  const chars = [...s].filter((c) => CJK.test(c) || c === ' ')
  let prev = ''
  for (const c of chars) {
    if (c === ' ') {
      prev = ''
      continue
    }
    out.push(c)
    if (prev) out.push(prev + c)
    prev = c
  }
  return out
}
// 常见虚词：只做单字去权，双字词保留
const STOP = new Set('的了是在和与及或有也就都而把被为从对等吗呢吧啊么什怎哪个这那一我你他她它们'.split(''))

interface Indexed {
  doc: Doc
  tf: Map<string, number>
  len: number
}
let INDEX: { items: Indexed[]; df: Map<string, number>; avg: number } | null = null

export function allDocs(): Doc[] {
  return getIndex().items.map((x) => x.doc)
}

function getIndex() {
  if (INDEX) return INDEX
  const docs = [...destinations.map(destinationDoc), ...attractions.map(attractionDoc)]
  const df = new Map<string, number>()
  const items = docs.map((doc) => {
    // 标题重复 3 次，提高名称命中的权重
    const toks = tokenize(`${doc.title} ${doc.title} ${doc.title} ${doc.text}`).filter((t) => !STOP.has(t))
    const tf = new Map<string, number>()
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1)
    for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1)
    return { doc, tf, len: toks.length }
  })
  INDEX = { items, df, avg: items.reduce((s, x) => s + x.len, 0) / items.length }
  return INDEX
}

export function searchDocs(query: string, k = 6): { doc: Doc; score: number }[] {
  const { items, df, avg } = getIndex()
  const q = [...new Set(tokenize(query).filter((t) => !STOP.has(t)))]
  const N = items.length
  const k1 = 1.2
  const b = 0.75
  const scored = items.map(({ doc, tf, len }) => {
    let score = 0
    for (const t of q) {
      const f = tf.get(t)
      if (!f) continue
      const idf = Math.log(1 + (N - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5))
      score += (idf * (f * (k1 + 1))) / (f + k1 * (1 - b + (b * len) / avg))
    }
    // 名称整体出现在问题里：明显加权
    if (query.includes(doc.title)) score += 8
    return { doc, score }
  })
  return scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
}

/** 粗略估算 token 数：中日韩字符约 1 token/字，其他约 4 字符/token */
export function estimateTokens(s: string): number {
  let cjk = 0
  for (const c of s) if (CJK.test(c)) cjk++
  return Math.ceil(cjk + (s.length - cjk) / 4)
}

export interface PageRef {
  kind: 'destination' | 'attraction' | 'find'
  slug?: string
}

/** 组装上下文：当前页面对象（及其关联对象）优先，其余按 BM25 排序，总量控制在 budget tokens 内 */
export function buildContext(question: string, page: PageRef | null, budget = 3800): Doc[] {
  const picked: Doc[] = []
  const used = new Set<string>()
  let tokens = 0
  const add = (d: Doc | undefined, maxChars = 1600) => {
    if (!d || used.has(d.id)) return
    const text = d.text.length > maxChars ? d.text.slice(0, maxChars) + '……' : d.text
    const t = estimateTokens(text) + 40
    if (tokens + t > budget) return
    used.add(d.id)
    tokens += t
    picked.push({ ...d, text })
  }
  const docs = allDocs()
  if (page?.slug) {
    const cur = docs.find((d) => d.id === `${page.kind}:${page.slug}`)
    add(cur, 2400)
    // 关联对象：城市 → 其景点；景点 → 所属城市
    if (page.kind === 'destination') {
      const d = destinations.find((x) => x.slug === page.slug)
      for (const s of d?.attractions.slice(0, 3) || []) add(docs.find((x) => x.id === `attraction:${s}`), 500)
    } else if (page.kind === 'attraction') {
      const a = attractions.find((x) => x.slug === page.slug)
      if (a?.destination) add(docs.find((x) => x.id === `destination:${a.destination}`), 700)
    }
  }
  for (const { doc } of searchDocs(question, 8)) add(doc, 1200)
  return picked
}
