// P2.1 目的地实例：小组整理的 5 个目的地（group/destinations.ts，group-authored）+ 爬取的城市目的地（generated/cities.json）。
// 合并原则：小组内容优先显示，爬取内容作为补充字段（简介、适宜月份、参考费用估算、坐标、别名等）；
// 每个字段都能在 sourceIds 中找到来源。缺数据的字段为 null，页面按小组原则隐藏或显示“未收录”。
import { groupDestinations } from './group/destinations'
import { genCities, type GenCity } from './generated'
import { registered } from './registry'
import type { Destination, GroupDestination, ThemeEvidence } from './types'

void registered

/** 从摘要里取第一句作为一句话简介（不改写原文） */
export function firstSentence(text: string, max = 90): string {
  const t = text.replace(/\s+/g, ' ').trim()
  const m = t.match(/^.+?[。！？](?=\s|$|[^”」])|^.+?\.(?=\s+[A-Z])/)
  const s = (m ? m[0] : t).trim()
  return s.length > max ? s.slice(0, max - 1) + '…' : s
}

const CONTINENT_ORDER = ['亚洲', '欧洲', '非洲', '北美洲', '南美洲', '大洋洲']

function merge(g: GroupDestination | undefined, c: GenCity | undefined, code: string): Destination {
  const themes: ThemeEvidence[] = g ? [...g.themes] : []
  for (const t of c?.themes ?? []) if (!themes.some((x) => x.theme === t.theme)) themes.push({ theme: t.theme, why: t.why, evidence: t.evidence })
  const climate = c?.climate ?? null
  const suitableMonths =
    g?.suitableMonths ??
    (climate ? { months: climate.suitableMonths, derived: true, rule: climate.rule, source: climate.source } : null)
  const coverPhotoId = g?.coverPhotoId ?? (c?.image ? c.qid : null)
  const attractions = [...new Set([...(g?.attractions ?? []), ...(c?.attractions ?? [])])]
  const sourceIds: Destination['sourceIds'] = []
  if (g) {
    sourceIds.push({ id: g.overviewId, role: '目的地概况（小组整理）' }, { id: g.transport.id, role: '交通与住宿' }, { id: g.food.id, role: '美食与地方文化' })
    if (g.coverPhotoId) sourceIds.push({ id: g.coverPhotoId, role: '封面图片（关联景点）' })
  }
  if (c) {
    if (c.summary) sourceIds.push({ id: `${c.qid}-wiki`, role: '简介摘要' })
    if (c.guide) sourceIds.push({ id: `${c.qid}-voyage`, role: '旅行指南摘要' })
    if (c.image && coverPhotoId === c.qid) sourceIds.push({ id: `${c.qid}-img`, role: '封面图片' })
    if (climate) sourceIds.push({ id: `${c.qid}-climate`, role: '适宜月份（依据气候数据推导）' })
    if (c.cost) sourceIds.push({ id: `${c.qid}-cost`, role: '参考费用（估算）' })
    const p = c.practical
    if (p) {
      for (const pg of p.voyagePages) if (p.getIn?.page.url === pg.url || p.getAround?.page.url === pg.url || p.sleep?.page.url === pg.url || p.eat?.page.url === pg.url) sourceIds.push({ id: `${c.qid}-wv-${pg.lang}`, role: `抵达、市内交通、住宿与餐饮（${pg.lang === 'zh' ? '中文' : '英文'}条目章节）` })
      if (p.fx && (p.sleep || p.eat)) sourceIds.push({ id: `${c.qid}-fx`, role: '原文价格换算人民币（汇率）' })
      if (p.hubs.airports.length || p.hubs.stations.length) sourceIds.push({ id: `${c.qid}-hubs`, role: '机场与火车站' })
      if (p.lodging) sourceIds.push({ id: `${c.qid}-osm`, role: '住宿点（OpenStreetMap）' })
    }
    sourceIds.push({ id: `${c.qid}-wd`, role: '坐标、国家/地区、人口等' })
  }
  const name = g?.name ?? c!.name
  return {
    code,
    slug: g?.slug ?? c!.slug,
    name,
    latin: g?.latin ?? c?.nameEn ?? '',
    country: g?.country ?? c?.country?.name ?? '',
    continent: g?.continent ?? c!.continent,
    summary: g?.summary ?? (c?.summary ? firstSentence(c.summary.text) : c?.description ?? ''),
    themes,
    suitableMonths,
    coverPhotoId,
    attractions,
    groupAuthored: !!g,
    overviewId: g?.overviewId,
    overview: g?.overview,
    transport: g?.transport,
    food: g?.food,
    qid: c?.qid,
    aliases: [...new Set([...(c?.aliases.zh ?? []), ...(c?.aliases.en ?? [])])].filter((a) => a !== name),
    coord: c?.coord ?? null,
    population: c?.population ?? null,
    website: c?.website ?? null,
    wiki: c?.summary ?? null,
    voyage: c?.guide ?? null,
    climate,
    cost: c?.cost ?? null,
    practical: c?.practical ?? null,
    sourceIds,
  }
}

function build(): Destination[] {
  const out: Destination[] = []
  const used = new Set<string>()
  // 小组的 5 个目的地保持原编号 P2.1-01…05
  for (const g of groupDestinations) {
    const c = genCities.find((x) => x.group === g.slug)
    if (c) used.add(c.qid)
    out.push(merge(g, c, g.code))
  }
  const rest = genCities
    .filter((c) => !used.has(c.qid))
    .sort((a, b) => CONTINENT_ORDER.indexOf(a.continent) - CONTINENT_ORDER.indexOf(b.continent) || (a.nameEn ?? a.name).localeCompare(b.nameEn ?? b.name))
  rest.forEach((c) => out.push(merge(undefined, c, `P2.1-${String(out.length + 1).padStart(2, '0')}`)))
  return out
}

export const destinations: Destination[] = build()
export const destinationBySlug: Record<string, Destination> = Object.fromEntries(destinations.map((d) => [d.slug, d]))
export const foods = groupDestinations.map((d) => d.food)
export const foodById = Object.fromEntries(foods.map((f) => [f.id, f]))
export const continents = CONTINENT_ORDER.filter((c) => destinations.some((d) => d.continent === c))
