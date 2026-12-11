// P3.1 景点实例：小组整理的 15 处景点（group/attractions.ts，group-authored）+ 爬取景点（generated/attractions.json）。
// 景点不是城市的下级：destination 只是“所属目的地”的双向链接（P2.1-B5 ↔ P3.1-B7）。
// 合并原则：小组内容优先（名称、变体、景观类型、旅行主题、概况、照片、官方入口），爬取内容作为补充字段。
import { groupAttractions } from './group/attractions'
import { genAttractions, genCities, type GenAttraction } from './generated'
import { registered } from './registry'
import { firstSentence } from './destinations'
import type { Attraction, GroupAttraction, TravelTheme } from './types'

void registered

function locationOf(a: GenAttraction): string {
  const country = a.country?.name ?? ''
  const city = a.city ? genCities.find((c) => c.slug === a.city) : null
  if (!city) return country
  if (a.cityDistanceKm != null && a.cityDistanceKm > 30) return `${country}（距${city.name}约 ${a.cityDistanceKm} 公里）`
  return city.name === country ? country : `${country}${city.name}`
}

function merge(g: GroupAttraction | undefined, x: GenAttraction | undefined, code: string): Attraction {
  const name = g?.name ?? x!.name
  const aliases = x ? [...x.aliases.zh, ...x.aliases.en] : []
  const variants = [...new Set([...(g?.variants ?? []), ...aliases])].filter((v) => v !== name)
  const themes: TravelTheme[] = g?.themes ?? x!.themes.map((t) => t.theme)
  const sourceIds: Attraction['sourceIds'] = []
  if (g) sourceIds.push({ id: g.overviewId, role: '景点概况（小组整理）' }, { id: g.photoId, role: '景观图片' }, { id: g.officialId, role: '官方入口' })
  if (x) {
    if (x.summary) sourceIds.push({ id: `${x.qid}-wiki`, role: '简介摘要' })
    if (!g && x.image) sourceIds.push({ id: `${x.qid}-img`, role: '景观图片' })
    sourceIds.push({ id: `${x.qid}-wd`, role: x.landscapeTypes.length ? '坐标、国家/地区、景观类型（由 Wikidata 类型映射）' : '坐标、国家/地区' })
  }
  return {
    code,
    slug: g?.slug ?? x!.slug,
    name,
    variants,
    landscapeTypes: g?.landscapeTypes ?? x!.landscapeTypes,
    themes,
    themeNotes: g ? undefined : x!.themes,
    country: g?.country ?? x?.country?.name ?? '',
    location: g?.location ?? locationOf(x!),
    destination: g?.destination ?? x?.city ?? null,
    summary: g?.summary ?? (x?.summary ? firstSentence(x.summary.text) : x?.description ?? ''),
    photoId: g?.photoId ?? (x?.image ? x.qid : null),
    groupAuthored: !!g,
    overviewId: g?.overviewId,
    overview: g?.overview,
    officialId: g?.officialId,
    guide: g?.guide,
    qid: x?.qid,
    nameEn: x?.nameEn ?? null,
    coord: x?.coord ?? null,
    cityDistanceKm: x?.cityDistanceKm ?? null,
    worldHeritage: x?.worldHeritage ?? false,
    website: x?.website ?? null,
    wiki: x?.summary ?? null,
    sourceIds,
  }
}

function build(): Attraction[] {
  const out: Attraction[] = []
  const used = new Set<string>()
  for (const g of groupAttractions) {
    const x = genAttractions.find((a) => a.group === g.slug)
    if (x) used.add(x.qid)
    out.push(merge(g, x, g.code))
  }
  const rest = genAttractions.filter((a) => !used.has(a.qid)).sort((a, b) => b.sitelinks - a.sitelinks)
  for (const x of rest) out.push(merge(undefined, x, `P3.1-${String(out.length + 1).padStart(2, '0')}`))
  return out
}

export const attractions: Attraction[] = build()
export const attractionBySlug: Record<string, Attraction> = Object.fromEntries(attractions.map((a) => [a.slug, a]))
