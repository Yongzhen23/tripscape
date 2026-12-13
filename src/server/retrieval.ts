// G4 检索增强：点名对象优先，其次为当前页面，再用 BM25 关键词检索。
// 与离线助手共用问题解析，服务端按预算拼装给模型的资料。
import { destinations } from '../data/destinations'
import { attractionBySlug, attractions } from '../data/attractions'
import { sources } from '../data/sources'
import { areaGuide } from '../data/visits'
import { monthNames } from '../data/vocabulary'
import { heritageText, historicalBackground, milestoneText, visitInfo } from '../lib/attractionInfo'
import { asksForSources, fieldGuide, guideTopics, heritageEntries, heritageResults, heritageSources, missingCareInfo, preferredSources, projectSources, questionPlaces, questionSources, storySource } from '../lib/assistantQuery'
import type { Attraction, Destination, Practical } from '../data/types'

/** 服务端注入完整实用信息（前端核心数据里的 practical 是精简版）；未注入时使用精简版 */
let practicalLookup: ((slug: string) => Practical | null) | null = null
export function setPracticalLookup(fn: (slug: string) => Practical | null) {
  practicalLookup = fn
  INDEX = null
}

export interface DocSource {
  name: string
  url: string
}
export interface Doc {
  id: string // destination:beijing / attraction:colosseum
  kind: 'destination' | 'attraction' | 'area'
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

// 来源问题直接给模型各字段的出处，不让长篇正文挤掉引用信息。
function sourceDoc(item: Attraction | Destination, kind: 'attraction' | 'destination', sourceIds = item.sourceIds): Doc {
  const { name, slug } = item
  const lines = sourceIds.map(({ id, role }) => {
    const s = sources[id]
    return s && `${role}：${s.org}《${s.sourceTitle}》${s.accessed ? `（查阅于 ${s.accessed}）` : ''}`
  }).filter(Boolean)
  return {
    id: `${kind}:${slug}`, kind, slug, title: name,
    route: `/${kind}s/${slug}#sources`,
    text: [`${name} · 页面底部“信息来源与更新”列有以下资料：`, ...lines].join('\n'),
    sources: uniqSources(sourceIds.map(({ id }) => srcOf(id))),
  }
}

function destinationDoc(d: Destination, question = ''): Doc {
  if (asksForSources(question)) return sourceDoc(d, 'destination')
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
  // 先放问题所需的行，避免城市长导言挤掉预算、气候或景点清单。
  const climate = /月份|几月|季节|天气|气候|降水|气温|何时去/.test(question)
  const cost = /预算|费用|价格|花费|消费|便宜|多少钱|花多少/.test(question)
  const transport = /交通|出行|地铁|公交|怎么去|怎么到|机场|火车站|抵达/.test(question)
  const focus = parts.filter((p) => (climate && /^(适宜月份|月平均气温)/.test(p)) ||
    (cost && p.startsWith('参考费用')) || (transport && /^(机场|主要火车站|抵达方式|市内交通)/.test(p)) ||
    (/景点|值得去|看什么|好玩/.test(question) && p.startsWith('站内收录的景点')))
  return {
    id: `destination:${d.slug}`,
    kind: 'destination',
    slug: d.slug,
    title: d.name,
    route: `/destinations/${d.slug}`,
    text: [...new Set([parts[0], ...focus, ...parts])].join('\n'),
    sources: uniqSources([
      climate ? srcOf(`${d.qid}-climate`) : null,
      cost ? srcOf(`${d.qid}-cost`) : null,
      transport ? srcOf(d.transport?.id) ?? srcOf(`${d.qid}-hubs`) : null,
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

function attractionDoc(a: Attraction, question = ''): Doc {
  if (asksForSources(question)) return sourceDoc(a, 'attraction', questionSources(a, question))
  const parts: string[] = []
  const city = a.destination ? destinations.find((d) => d.slug === a.destination) : null
  const info = visitInfo(a)
  const topics = guideTopics(question, a)
  const story = a.details?.story
  const storyRef = story ? srcOf(storySource(a)) : null
  const guideRef = srcOf(`${a.qid}-guide`)
  const wiki = a.wiki && { name: a.wiki.source, url: a.wiki.url }
  const official = (a.visit?.refs ?? []).map(([org, title, url]) => ({ name: `${org}《${title}》`, url }))
  const background = topics.background || (topics.dates && !info.milestones) ? historicalBackground(a) : null
  const reading = topics.story || topics.highlight || (!topics.visit && !topics.heritage)
  parts.push(`${a.name}${a.nameEn && a.nameEn !== a.name ? `（${a.nameEn}）` : ''}：位于${a.location}。`)
  // 关联城市页的景点文档有长度上限，把时效性强、易混用的字段放在长导言前。
  if (a.visit) parts.push(`官方资料核对日：${a.visit.checked}，时间均为当地时间。`)
  if (info.milestones) {
    const events = topics.year == null ? info.milestones : milestoneText(a, topics.year)
    parts.push(`历史节点（非日常参观时段）：${events || '本站年表未收录这一年的事件。'}`)
  }
  if (info.heritage) parts.push(`世界遗产关联（据联合国教科文组织名录）：${heritageEntries(a, question).map(heritageText).join('\n')}`)
  if (info.hours) parts.push(`开放时间：${info.hours}`)
  if (info.duration) parts.push(`游览时长：${info.duration}`)
  if (info.fee) parts.push(`门票与费用：${info.fee}`)
  if (info.booking) parts.push(`预约与入场：${info.booking}`)
  if (info.luggage) parts.push(`行李与寄存：${info.luggage}`)
  if (info.mobility) parts.push(`无障碍与亲子：${missingCareInfo(a, question) ?? ''}${info.mobility}`)
  if (info.inquiry) parts.push(`行前查询（未收录具体预约规则）：${info.inquiry}`)
  if (info.address) parts.push(`参考地址：${info.address}`)
  if (info.directions) parts.push(`如何前往：${info.directions}`)
  if (a.details) parts.push(`游览看点：${a.details.highlight}${info.scale}`)
  if (story) parts.push(`景点解读（据${story.lang === 'zh' ? '中文' : '英文'}维基百科正文整理）· ${story.title}：${story.body}`)
  if (a.variants.length) parts.push(`别称：${a.variants.slice(0, 8).join('、')}。`)
  if (a.landscapeTypes.length) parts.push(`景观类型：${a.landscapeTypes.join('、')}。`)
  if (a.themes.length) parts.push(`旅行主题：${a.themes.join('、')}。`)
  if (a.overview?.length) parts.push(`小组整理：${a.overview.join('')}`)
  if (a.details?.introduction) parts.push(`百科资料中文整理：${a.details.introduction}`)
  if (city) parts.push(`所属城市目的地：${city.name}${a.cityDistanceKm != null && a.cityDistanceKm > 30 ? `（距市中心约 ${a.cityDistanceKm} 公里）` : ''}。`)
  if (a.website) parts.push(`官方网站：${a.website}`)
  if (a.wiki && (!a.details?.introduction || background?.text === a.wiki.text)) parts.push(`百科简介：${a.wiki.text}`)
  const allVisit = topics.guide && !(topics.hours || topics.duration || topics.booking || topics.luggage || topics.mobility || topics.fee || topics.transport)
  const focus = parts.filter((part) =>
    (topics.heritage && part.startsWith('世界遗产关联')) ||
    (topics.milestones && part.startsWith('历史节点')) || (background && part.endsWith(background.text)) ||
    (topics.storyBody && part.startsWith('景点解读')) ||
    (topics.highlight && part.startsWith('游览看点')) ||
    (allVisit && /^(开放时间|游览时长|门票与费用|预约与入场|行李与寄存|无障碍与亲子|行前查询|参考地址|如何前往|官方网站|游览看点)/.test(part)) ||
    (topics.fee && part.startsWith('门票与费用')) || (topics.hours && part.startsWith('开放时间')) ||
    (topics.duration && part.startsWith('游览时长')) ||
    (topics.booking && /^(预约与入场|行前查询)/.test(part)) ||
    (topics.luggage && part.startsWith('行李与寄存')) ||
    (topics.mobility && part.startsWith('无障碍与亲子')) ||
    (topics.transport && /^(如何前往|参考地址)/.test(part)))
  const anchor = topics.heritage && info.heritage ? '#heritage' : topics.milestones && info.milestones ? '#story' : background ? '#overview' :
    topics.story && story ? '#story' : topics.fee && info.fee ? '#fees' : topics.visit || topics.highlight ? '#guide' : ''
  // 精确问法只传所问字段。保留整个段落里的票种与适用范围，避免无关的参观资料挤掉故事和历史。
  const focused = topics.visit || topics.story || topics.highlight || topics.heritage
  const intro = [parts[0], ...parts.filter((s) => topics.visit && s.startsWith('官方资料核对日'))]
  if (topics.heritage && !info.heritage) focus.push('本站尚未收录与世界遗产名录的关联资料。')
  if (topics.hours && !info.hours) focus.push('本站尚未收录开放时间。')
  if (topics.duration && !info.duration) focus.push('本站尚未收录游览时长。')
  if (topics.fee && !info.fee) focus.push('本站尚未收录票价。')
  if (topics.booking && !info.booking && !info.inquiry) focus.push('本站尚未收录预约要求。')
  if (topics.luggage && !info.luggage) focus.push('本站尚未收录行李携带或寄存规定。')
  if (topics.mobility && !info.mobility) focus.push('本站尚未收录无障碍与亲子信息。')
  return {
    id: `attraction:${a.slug}`,
    kind: 'attraction',
    slug: a.slug,
    title: a.name,
    route: `/attractions/${a.slug}${anchor}`,
    text: (focused ? [...intro, ...focus] : parts).join('\n'),
    sources: uniqSources([
      ...preferredSources(a, question).map(srcOf),
      ...(topics.transport ? [srcOf(`${a.qid}-station`), guideRef, info.address && !a.visit?.address ? srcOf(`${a.qid}-facts`) : null] : []),
      ...(reading ? [srcOf(a.overviewId), wiki, storyRef, guideRef] : []),
      ...(!focused ? heritageSources(a).map(srcOf) : []),
      ...official,
      srcOf(a.officialId),
      guideRef,
      wiki,
      srcOf(`${a.qid}-facts`),
      srcOf(a.overviewId),
      srcOf(`${a.qid}-en`),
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
let INDEX: { items: Indexed[]; df: Map<string, number>; avg: number; hour: number } | null = null

export function allDocs(): Doc[] {
  return getIndex().items.map((x) => x.doc)
}

function getIndex() {
  const hour = Math.floor(Date.now() / 3600000)
  if (INDEX?.hour === hour) return INDEX
  const docs = [...destinations.map((d) => destinationDoc(d)), ...attractions.map((a) => attractionDoc(a))]
  const df = new Map<string, number>()
  const items = docs.map((doc) => {
    // 标题重复 3 次，提高名称命中的权重
    const toks = tokenize(`${doc.title} ${doc.title} ${doc.title} ${doc.text}`).filter((t) => !STOP.has(t))
    const tf = new Map<string, number>()
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1)
    for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1)
    return { doc, tf, len: toks.length }
  })
  INDEX = { items, df, avg: items.reduce((s, x) => s + x.len, 0) / items.length, hour }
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

/** 明确点名的景点、遗址区独立检索；未点名时才使用页面和 BM25 补充上下文。 */
export function buildContext(question: string, page: PageRef | null, budget = 3800): Doc[] {
  const picked: Doc[] = []
  const used = new Set<string>()
  let tokens = 0
  const add = (d: Doc | undefined, maxChars = 1600, allowance = budget - tokens) => {
    if (!d || used.has(d.id)) return
    // 保留完整字段，不把“仅限……”“不包括……”等限制条件从票价或时间里切掉。
    let text = d.text
    if (text.length > maxChars || estimateTokens(text) + 40 > allowance) {
      const lines: string[] = []
      for (const line of text.split('\n')) {
        const candidate = [...lines, line, '……'].join('\n')
        if (candidate.length <= maxChars && estimateTokens(candidate) + 40 <= allowance) lines.push(line)
        else if (!lines.length) return
      }
      text = [...lines, '……'].join('\n')
    }
    used.add(d.id)
    tokens += estimateTokens(text) + 40
    picked.push({ ...d, text })
  }
  const places = questionPlaces(question)
  const { scopes, cities, remaining } = places
  const city = page?.kind === 'destination' ? destinations.find((d) => d.slug === page.slug) : null
  const current = page?.kind === 'attraction' && page.slug ? attractionBySlug[page.slug] : null
  const group = fieldGuide(question, places, current ?? city)
  const sights = group?.sights ?? places.sights
  if (group) {
    add({ id: 'area:fields', kind: 'area', slug: 'fields', title: group.title, route: group.route, text: group.summary, sources: [] })
    if (!sights.length) return picked
  }
  const heritage = !group && heritageResults(question, places, city)
  if (heritage && (heritage.specific || page?.kind !== 'attraction')) {
    const shown = heritage.results.slice(0, 8)
    add({
      id: 'area:heritage', kind: 'area', slug: 'heritage', title: '世界遗产关联',
      route: `/search?q=${encodeURIComponent(heritage.searchQuery)}`,
      text: [heritage.summary, ...shown.map((g) => g.text)].join('\n'),
      sources: projectSources(shown),
    })
    if (!scopes.some((s) => s.area) || !guideTopics(remaining).visit) return picked
  }
  if (sights.length || scopes.length) {
    const requests = sights.map(({ item, question: part }) => attractionDoc(item, part))
    for (const { area } of scopes) {
      if (area) {
        const { title, lines, checked, refs } = areaGuide(area, guideTopics(remaining))
        requests.push({
          id: `area:${area}`, kind: 'area', slug: area, title,
          route: `/search?q=${encodeURIComponent(title)}`,
          text: [`${title}遗址区，官方资料核对日：${checked}。`, ...lines].join('\n'),
          sources: refs.map(([org, label, url]) => ({ name: `${org}《${label}》`, url })),
        })
      }
    }
    // 短条目先取所需的预算，余量平分给其余地点；最终按用户提问顺序编号。
    const bySize = [...requests].sort((a, b) => estimateTokens(a.text) - estimateTokens(b.text))
    bySize.forEach((doc, i) => add(doc, Infinity, Math.floor((budget - tokens) / (bySize.length - i))))
    picked.sort((a, b) => requests.findIndex((d) => d.id === a.id) - requests.findIndex((d) => d.id === b.id))
    return picked
  }
  if (current && !cities.length) {
    add(attractionDoc(current, remaining), 2400)
    if (!/月份|几月|季节|天气|气候|住宿|美食|附近景点|所在城市/.test(remaining)) return picked
  }
  const citySlug = current?.destination ?? (page?.kind === 'destination' ? page.slug : null)
  const targets = cities.length ? cities : destinations.filter((d) => d.slug === citySlug)
  if (targets.length) {
    for (const d of targets) add(destinationDoc(d, remaining), targets.length > 1 ? 1200 : 2400)
    if (!asksForSources(remaining) && /景点|看什么|玩什么|好玩|去哪|值得去|推荐|门票|预约|开放|免费|博物馆|游览时长/.test(remaining)) {
      for (const d of targets) for (const slug of d.attractions) {
        const a = attractionBySlug[slug]
        if (a) add(attractionDoc(a, remaining), 500)
      }
    }
    return picked
  }
  if (current) return picked
  for (const { doc } of searchDocs(question, 8)) add(doc, 1200)
  return picked
}
