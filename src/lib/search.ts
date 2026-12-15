// P4 搜索：先按标记表变体与 Wikidata 别名把检索词转为优选术语（G2 映射说明：“紫禁城”映射为“故宫博物院”），再分目的地、景点两组检索。
// 覆盖全部城市目的地与景点的中英文名称、别名、国家/地区、景观类型与正文。
import { attractions, attractionBySlug } from '../data/attractions'
import { destinations } from '../data/destinations'
import { landscapePath } from '../data/vocabulary'
import { areaGuide } from '../data/visits'
import type { Attraction, Destination } from '../data/types'
import { historicalBackground, milestoneText, visitInfo } from './attractionInfo'
import { normalizeName as norm } from './attractionNames'
import { fieldQuery, guideTopics, heritageResults, questionPlaces, regionOf } from './assistantQuery'

export interface VariantMapping {
  input: string // 用户输入中命中的变体
  preferred: string // 优选术语
  slug: string
}
export interface DestinationHit {
  item: Destination
  reasons: string[]
}
export interface AttractionHit {
  item: Attraction
  reasons: string[]
  background?: string
  heritageIds?: number[]
  year?: number
}
export interface SearchResult {
  query: string
  mappings: VariantMapping[]
  notes: string[]
  areas: ReturnType<typeof areaGuide>[]
  destinations: DestinationHit[]
  attractions: AttractionHit[]
  total: number
}

// 单独搜地名或当地列表时，只按地理归属查找。解读、年表里的地名不代表所在地。
function regionalHits(places: ReturnType<typeof questionPlaces>) {
  if (places.named.length || places.scopes.length || places.projects.length) return
  const { level, rest, matches } = regionOf(places)
  if (!level) return
  const text = rest.replace(/[\s，、,？?。]/g, '')
  const list = /^(?:请问)?(?:的|有哪些|有什么|哪些)?(?:旅游)?(景点|城市|目的地)(?:有哪些|推荐)?$/.exec(text)?.[1]
  if (text && !list) return

  const reason = level === 'country' ? '国家/地区' : level === 'continent' ? '大洲' : '所属目的地'
  const cities = list === '景点' ? [] : destinations.filter(matches).map((item) => {
    const byName = [item.name, item.latin].some((name) => name && places.query.includes(norm(name)))
    return { item, reasons: [level === 'city' ? (byName ? '名称' : '别名') : reason] }
  })
  const sights = list && list !== '景点' ? [] : attractions.filter(matches).map((item) => ({ item, reasons: [reason] }))
  return { destinations: cities, attractions: sights, total: cities.length + sights.length }
}

export function search(raw: string): SearchResult {
  const query = raw.trim()
  const q = norm(query)
  const empty: SearchResult = { query, mappings: [], notes: [], areas: [], destinations: [], attractions: [], total: 0 }
  if (!q) return empty

  // 1. 变体 → 优选术语（完全相同，或检索词包含变体）
  const places = questionPlaces(query)
  const region = regionalHits(places)
  if (region) return { ...empty, ...region }
  const { named, sights, scopes } = places
  const mappings = named.filter(({ item, input }) => input !== item.name)
    .map(({ item, input }) => ({ input, preferred: item.name, slug: item.slug }))
  const containable = (nv: string) => (/[\u3400-\u9fff]/.test(nv) ? nv.length >= 2 : nv.length >= 4)
  // 2. 范围不同、标记表注明“不作变体”的词
  const notes = scopes.map((n) => n.note)
  const areas = scopes.flatMap((s) => s.area ? [areaGuide(s.area, guideTopics(places.remaining))] : [])
  if (!named.length && scopes.length && scopes.every((s) => !s.targets.length)) return { ...empty, notes }

  const byField = fieldQuery(places)
  if (byField) {
    const reasons: string[] = byField.fields.map((field) => field.label)
    if (byField.museums) reasons.push(byField.artOnly ? '美术馆或画廊' : '博物馆或美术馆')
    if (byField.storage) reasons.push(byField.storage.service)
    if (byField.mobility) reasons.push(byField.mobility.service)
    if (byField.care) reasons.push(byField.care.service)
    if (byField.registration) reasons.push(byField.registration.subject)
    const heritageIds = places.projects.length ? places.projects.map((p) => p.entry.id) : undefined
    return { ...empty, attractions: byField.items.map((item) => ({ item, reasons, heritageIds, year: byField.year })), total: byField.items.length }
  }
  const heritage = heritageResults(q, places)
  if (heritage && !heritage.items.size) return { ...empty, notes, areas }

  const mappedSlugs = new Set(mappings.map((m) => m.slug))
  // 精确命中景点全名或别名时，其他景点对它的引用也不作为搜索结果。
  const fullText = q.length >= 2 && !named.some(({ input }) => norm(input) === q)
  const attrHits: AttractionHit[] = []
  for (const a of attractions) {
    if (heritage && !heritage.items.has(a)) continue
    const reasons: string[] = []
    let background: string | undefined
    let year: number | undefined
    if (mappedSlugs.has(a.slug)) reasons.push('变体映射')
    const name = norm(a.name)
    if (name.includes(q) || named.some((m) => m.item === a && m.input === a.name)) reasons.push('名称')
    if (norm(a.country) === q) reasons.push('国家/地区')
    else if (q.length >= 2 && norm(a.location).includes(q)) reasons.push('地理归属')
    if (q.length >= 2 && a.landscapeTypes.some((t) => t.includes(query) || landscapePath(t).includes(query))) reasons.push('景观类型')
    if (!reasons.length && a.nameEn && norm(a.nameEn).includes(q) && q.length >= 3) reasons.push('外文名称')
    if (heritage) reasons.push('世界遗产关联')
    // 点名查询时直接把所问的资料展开，复合问题沿用助手划分的各景点问法。
    const part = sights.find((s) => s.item === a)?.question
    if (part && !heritage) {
      const topics = guideTopics(part, a)
      const info = visitInfo(a)
      if (topics.heritage && info.heritage) reasons.push('世界遗产关联')
      if (topics.background || (topics.dates && !info.milestones)) {
        reasons.push('历史背景')
        background = historicalBackground(a).text
      }
      if (topics.milestones && info.milestones) {
        year = topics.year
        if (year == null || milestoneText(a, year)) reasons.push('历史节点')
        else reasons.push('该年暂无历史节点')
      }
      if (topics.storyBody && info.story) reasons.push('景点解读')
      if (topics.highlight && a.details) reasons.push('游览看点')
      if (topics.duration && info.duration) reasons.push('游览时长')
      if (topics.luggage && info.luggage) reasons.push('行李与寄存')
      if (topics.mobility && info.mobility) reasons.push('无障碍与亲子')
      if ((topics.hours && info.hours) || (topics.fee && info.fee) || (topics.booking && info.booking) ||
        (topics.transport && (info.directions || info.address)) || topics.guide) reasons.push('参观指南')
    }
    if (!reasons.length && !heritage && fullText) {
      const story = a.details?.story
      const info = visitInfo(a)
      if (info.milestones && (norm(info.milestones).includes(q.replace(/\s/g, '')) || a.details?.milestones?.some((m) => m.date === q))) reasons.push('历史节点')
      else if (info.heritage && norm(info.heritage).replace(/\s/g, '').includes(q.replace(/\s/g, ''))) reasons.push('世界遗产关联')
      else if (story && (norm(story.title).includes(q) || norm(story.body).includes(q))) reasons.push('景点解读')
      else if (norm(a.details?.highlight ?? '').includes(q)) reasons.push('游览看点')
      else if (info.duration && norm(info.duration).includes(q)) reasons.push('游览时长')
      else if (info.luggage && norm(info.luggage).includes(q)) reasons.push('行李与寄存')
      else if (info.mobility && norm(info.mobility).includes(q)) reasons.push('无障碍与亲子')
      else if (Object.values(info).some((value) => value && norm(value).includes(q))) reasons.push('参观指南')
      else {
        const matches = (text: string) => norm(text).replace(/(\d) (?=年|月|日|世纪)/g, '$1')
          .includes(q.replace(/(\d) (?=年|月|日|世纪)/g, '$1'))
        const paragraph = [...(a.overview ?? []), a.details?.introduction, a.wiki?.text].find((s) => s && matches(s))
        if (paragraph) {
          reasons.push('概况正文提及')
          background = paragraph.split(/(?<=[。！？])/).find(matches) ?? paragraph
        }
      }
    }
    if (reasons.length) {
      const heritageIds = heritage?.results.filter((g) => g.items.includes(a)).map((g) => g.entry.id)
      attrHits.push({ item: a, reasons, background, heritageIds, year })
    }
  }
  // 不作变体的相关词：确保目标景点出现在结果里（例如“伊瓜苏瀑布”）
  for (const slug of new Set(scopes.flatMap((n) => n.targets))) {
    const a = attractionBySlug[slug]
    if (a && !heritage && !attrHits.some((h) => h.item === a)) attrHits.push({ item: a, reasons: ['相关词（范围不同）'] })
  }

  const destHits: DestinationHit[] = []
  for (const d of destinations) {
    const reasons: string[] = []
    const name = norm(d.name)
    if (name.includes(q) || q.includes(name) || norm(d.latin) === q || (q.length >= 3 && norm(d.latin).startsWith(q))) reasons.push('名称')
    else if (d.aliases.some((al) => norm(al) === q || (containable(norm(al)) && q.includes(norm(al))))) reasons.push('别名')
    if (norm(d.country) === q && d.country !== d.name) reasons.push('国家/地区')
    else if (norm(d.continent) === q) reasons.push('大洲')
    if (d.food && q.length >= 2 && (norm(d.food.name).includes(q) || q.includes(norm(d.food.name)))) reasons.push(`特色美食：${d.food.name}`)
    if (
      !reasons.length &&
      fullText &&
      ((d.overview ?? []).join('') + (d.transport?.paragraphs.join('') ?? '') + (d.food?.paragraphs.join('') ?? '') + (d.wiki?.text ?? '')).toLowerCase().includes(q)
    )
      reasons.push('正文提及')
    if (reasons.length) destHits.push({ item: d, reasons })
  }

  // 排序：变体映射/名称命中在前，正文提及在后
  const rank = (r: string[]) => (r.includes('变体映射') || r.includes('名称') || r.includes('别名') ? 0 : r.some((x) => x.includes('正文')) ? 2 : 1)
  const namedSlugs = new Set(named.map(({ item }) => item.slug))
  attrHits.sort((a, b) => Number(namedSlugs.has(b.item.slug)) - Number(namedSlugs.has(a.item.slug)) || rank(a.reasons) - rank(b.reasons))
  destHits.sort((a, b) => rank(a.reasons) - rank(b.reasons))

  return {
    query,
    mappings,
    notes,
    areas,
    destinations: destHits,
    attractions: attrHits,
    total: destHits.length + attrHits.length,
  }
}

/** 无结果时的改词建议（全部为站内已收录的优选术语或标记表变体） */
export const searchSuggestions = ['北京', '罗马', '巴黎', '故宫博物院', '兵马俑', '吴哥寺', 'Colosseum', '黄山', '瀑布景观']
