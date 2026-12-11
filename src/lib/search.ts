// P4 搜索：先按标记表变体与 Wikidata 别名把检索词转为优选术语（G2 映射说明：“紫禁城”映射为“故宫博物院”），再分目的地、景点两组检索。
// 覆盖全部城市目的地与景点的中英文名称、别名、国家/地区、景观类型与正文。
import { attractions, attractionBySlug } from '../data/attractions'
import { destinations } from '../data/destinations'
import { landscapePath, notVariantNotes } from '../data/vocabulary'
import type { Attraction, Destination } from '../data/types'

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
}
export interface SearchResult {
  query: string
  mappings: VariantMapping[]
  notes: string[]
  destinations: DestinationHit[]
  attractions: AttractionHit[]
  total: number
}

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')

export function search(raw: string): SearchResult {
  const query = raw.trim()
  const q = norm(query)
  const empty: SearchResult = { query, mappings: [], notes: [], destinations: [], attractions: [], total: 0 }
  if (!q) return empty

  // 1. 变体 → 优选术语（完全相同，或检索词包含变体）
  const mappings: VariantMapping[] = []
  const containable = (nv: string) => (/[\u3400-\u9fff]/.test(nv) ? nv.length >= 2 : nv.length >= 4)
  for (const a of attractions) {
    for (const v of a.variants) {
      const nv = norm(v)
      if (q === nv || (containable(nv) && q.includes(nv) && !q.includes(norm(a.name)))) {
        mappings.push({ input: v, preferred: a.name, slug: a.slug })
        break
      }
    }
  }
  // 2. 范围不同、标记表注明“不作变体”的词
  const notes = notVariantNotes.filter((n) => q.includes(norm(n.term))).map((n) => n.note)
  // “吴哥考古公园”已含“吴哥”，避免两条说明重复
  const dedupNotes = notes.filter((n, i) => !(n.startsWith('“吴哥”可能') && notes.length > 1 && i > 0))

  const mappedSlugs = new Set(mappings.map((m) => m.slug))
  const attrHits: AttractionHit[] = []
  for (const a of attractions) {
    const reasons: string[] = []
    if (mappedSlugs.has(a.slug)) reasons.push('变体映射')
    const name = norm(a.name)
    if (name.includes(q) || (q.length >= 2 && q.includes(name))) reasons.push('名称')
    if (norm(a.country) === q) reasons.push('国家/地区')
    else if (q.length >= 2 && norm(a.location).includes(q)) reasons.push('地理归属')
    if (q.length >= 2 && a.landscapeTypes.some((t) => t.includes(query) || landscapePath(t).includes(query))) reasons.push('景观类型')
    if (!reasons.length && a.nameEn && norm(a.nameEn).includes(q) && q.length >= 3) reasons.push('外文名称')
    if (!reasons.length && q.length >= 2 && ((a.overview ?? []).join('') + (a.wiki?.text ?? '')).toLowerCase().includes(q)) reasons.push('概况正文提及')
    if (reasons.length) attrHits.push({ item: a, reasons })
  }
  // 不作变体的相关词：确保目标景点出现在结果里（例如“伊瓜苏瀑布”）
  for (const n of notVariantNotes) {
    if (q.includes(norm(n.term)) && !attrHits.some((h) => h.item.slug === n.target)) {
      const a = attractionBySlug[n.target]
      if (a && !['台北故宫', '沈阳故宫', '黄山市'].includes(n.term)) attrHits.push({ item: a, reasons: ['相关词（范围不同）'] })
    }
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
      q.length >= 2 &&
      ((d.overview ?? []).join('') + (d.transport?.paragraphs.join('') ?? '') + (d.food?.paragraphs.join('') ?? '') + (d.wiki?.text ?? '')).toLowerCase().includes(q)
    )
      reasons.push('正文提及')
    if (reasons.length) destHits.push({ item: d, reasons })
  }

  // 排序：变体映射/名称命中在前，正文提及在后
  const rank = (r: string[]) => (r.includes('变体映射') || r.includes('名称') || r.includes('别名') ? 0 : r.some((x) => x.includes('正文')) ? 2 : 1)
  attrHits.sort((a, b) => rank(a.reasons) - rank(b.reasons))
  destHits.sort((a, b) => rank(a.reasons) - rank(b.reasons))

  return {
    query,
    mappings,
    notes: Array.from(new Set(dedupNotes)),
    destinations: destHits,
    attractions: attrHits,
    total: destHits.length + attrHits.length,
  }
}

/** 无结果时的改词建议（全部为站内已收录的优选术语或标记表变体） */
export const searchSuggestions = ['北京', '罗马', '巴黎', '故宫博物院', '兵马俑', '吴哥寺', 'Colosseum', '黄山', '瀑布景观']
