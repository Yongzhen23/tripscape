// P3.1 景点实例：小组整理的 15 处景点（group/attractions.ts，group-authored）+ 爬取景点（generated/attractions.json）。
// 景点不是城市的下级：destination 只是“所属目的地”的双向链接（P2.1-B5 ↔ P3.1-B7）。
// 合并原则：小组内容优先（名称、变体、景观类型、旅行主题、概况、照片、官方入口），爬取内容作为补充字段。
import { groupAttractions } from './group/attractions'
import { genAttractions, genCities, type GenAttraction } from './generated'
import { registered } from './registry'
import { snapshots, registerDetails, registerVisit } from './attractionDetails'
import { visitFor } from './visits'
import { sources } from './sources'
import { destinationBySlug, firstSentence } from './destinations'
import type { Attraction, GroupAttraction, TravelTheme } from './types'

void registered

// 补充常用中文简称。排除同城其他地点、区域或机构的名称，避免问答串用参观信息。
const commonNames: Record<string, string[]> = {
  Q12495: ['迪拜塔', '哈利法塔', '哈里发塔'], Q1542408: ['Sky Costanera', '大圣地亚哥塔'],
  Q7969454: ['马银行默迪卡大厦', '默迪卡 118'], Q9188: ['帝国大厦观景台'],
  Q212610: ['慕田峪'], Q10285: ['斗兽场'], Q317034: ['天际100', '天际 100', 'Sky100', 'Sky 100'],
  Q886946: ['冰岛蓝湖', '蓝湖温泉'], Q373909: ['哈特谢普苏特祭庙', '哈特谢普苏特女王祭庙'],
  Q23402: ['奥赛', '奥塞'], Q185382: ['许愿池', '特雷维喷泉'], Q80541: ['蓝色清真寺'],
  Q1074318: ['国博', '中国国博'], Q1051293: ['上博'], Q243: ['艾菲尔铁塔'],
  Q224124: ['梵高美术馆', '梵高博物院'],
  Q118841: ['大峡谷', '亚利桑那大峡谷', '亚利桑那州大峡谷'],
  Q605959: ['香港迪士尼', '香港迪斯尼'], Q83063: ['吉隆坡双子塔', '国油双塔', '国油双子塔'],
  Q416646: ['阿克巴大帝陵墓', '阿克巴大帝陵', '阿克巴墓'], Q1318766: ['小泰姬陵'],
  Q731126: ['盖蒂博物馆', '盖蒂美术馆', '盖蒂别墅', 'Getty Villa'],
  Q18547: ['上海之巅'], Q1030463: ['东京茧状大楼', '东京模式学园茧塔'],
  Q5943: ['维也纳圣斯蒂芬大教堂', '圣斯蒂芬大教堂'], Q51177: ['圣十字教堂'],
  Q1138670: ['墨尔本圣帕特里克大教堂'], Q1470076: ['HHHR大厦', 'Blue Tower'],
  Q1277747: ['巴迪宫', '巴迪皇宫'], Q13700: ['Lake Texcoco', 'Lago de Texcoco'],
  Q4484: ['博斯普鲁斯大桥', '博斯普鲁斯海峡大桥'], Q118214: ['TM Tower', 'Menara Telekom'],
  Q2165719: ['大理石寺', '云石寺'], Q25007: ['百乐宫喷泉', '百乐宫音乐喷泉', 'Fountains of Bellagio'],
  Q874234: ['胡志明主席陵', '胡志明陵'], Q820842: ['化觉巷清真寺'],
  Q336246: ['格洛列斯塔', '阿格巴塔', 'Torre Glòries'], Q82059: ['纳斯达克股票交易所', 'Nasdaq MarketSite'],
}
const excluded = new Set(['苏丹艾哈迈德墓一号', '江南百盛', '西安', '山顶', '国家博物馆', '花穹', '东京铁塔海贼王主题乐园'])
// 泛称 Red Fort 指向德里；The Getty 指向同时解释两个馆区的博物馆条目。
const ambiguous: Record<string, string[]> = {
  Q171857: ['red fort'], Q29247: ['the getty'],
  Q6501000: ["xi'an", 'xian', "xī'ān", 'xīān'], Q844930: ['athens'], Q637389: ['luxor'],
}

export const continentOf = (a: Attraction) => a.destination ? destinationBySlug[a.destination]?.continent :
  a.slug === 'iguazu-argentina' ? '南美洲' : undefined

function locationOf(a: GenAttraction, country: string): string {
  const city = a.city ? genCities.find((c) => c.slug === a.city) : null
  if (!city || city.country?.name !== country) return country
  if (a.cityDistanceKm != null && a.cityDistanceKm > 30) return `${country}（距${city.name}约 ${a.cityDistanceKm} 公里）`
  return city.name === country ? country : `${country}${city.name}`
}

function merge(g: GroupAttraction | undefined, x: GenAttraction | undefined, code: string): Attraction {
  const details = x && snapshots[x.qid]
  const visit = x && visitFor(x.qid)
  const name = g?.name ?? details?.name ?? x!.name
  // 长安与古雅典的 P17 指向历史政权；现代区位据西安、雅典条目。梵蒂冈景点仍与罗马旅行页关联。
  const modernCity = x?.city && (x.qid === 'Q6501000' || x.qid === 'Q844930') ? destinationBySlug[x.city] : null
  const country = g?.country ?? modernCity?.country ?? x?.country?.name ?? ''
  const aliases = x ? [...(commonNames[x.qid] ?? []), x.name, ...x.aliases.zh, ...x.aliases.en]
    .filter((v) => !excluded.has(v) && !ambiguous[x.qid]?.includes(v.toLowerCase())) : []
  const variants = [...new Set([...(g?.variants ?? []), ...aliases])].filter((v) => v !== name)
  const themes: TravelTheme[] = g?.themes ?? x!.themes.map((t) => t.theme)
  const sourceIds: Attraction['sourceIds'] = []
  let wiki = x?.summary ?? null
  if (g) sourceIds.push({ id: g.overviewId, role: '景点概况（小组整理）' }, { id: g.photoId, role: '景观图片' }, { id: g.officialId, role: '官方入口' })
  if (x) {
    if (details) wiki = registerDetails(x.qid, details, sourceIds)
    else if (x.summary) sourceIds.push({ id: `${x.qid}-wiki`, role: '简介摘要' })
    if (visit) registerVisit(x.qid, visit, sourceIds)
    if (!g && x.image) sourceIds.push({ id: `${x.qid}-img`, role: '景观图片' })
    const geo = modernCity ? '坐标' : '坐标、国家/地区'
    sourceIds.push({ id: `${x.qid}-wd`, role: x.landscapeTypes.length ? `${geo}、景观类型（由 Wikidata 类型映射）` : geo })
    if (modernCity) sourceIds.push({ id: `${modernCity.qid}-wd`, role: '现今地理归属' })
  }
  return {
    code,
    slug: g?.slug ?? x!.slug,
    name,
    variants,
    landscapeTypes: g?.landscapeTypes ?? x!.landscapeTypes,
    themes,
    themeNotes: g ? undefined : x!.themes,
    country,
    location: g?.location ?? locationOf(x!, country),
    destination: g?.destination ?? x?.city ?? null,
    summary: g?.summary ?? firstSentence(details?.highlight ?? wiki?.text ?? x?.description ?? ''),
    photoId: g?.photoId ?? (x?.image ? x.qid : null),
    groupAuthored: !!g,
    overviewId: g?.overviewId,
    overview: g?.overview,
    officialId: g?.officialId,
    guide: g?.guide,
    details,
    // 长时间打开的页面和常驻服务均按读取时的场馆日期取值。
    get visit() { return x && visitFor(x.qid) },
    qid: x?.qid,
    nameEn: x?.nameEn ?? null,
    coord: x?.coord ?? null,
    cityDistanceKm: x?.cityDistanceKm ?? null,
    worldHeritage: Boolean(details?.heritage?.length || x?.worldHeritage),
    website: (g && sources[g.officialId]?.url) ?? visit?.refs[0]?.[2] ?? x?.website ?? null,
    wiki,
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
