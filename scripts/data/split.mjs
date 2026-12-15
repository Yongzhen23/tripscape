// 把完整数据拆成“首屏可用的核心数据 + 按需加载的大字段”。
// 输入：src/data/generated/cities.json、attractions.json（完整版，服务端 AI 检索仍读取完整版）
// 输出：
//   src/data/generated/cities.core.json       城市核心数据（practical 只保留对比/推荐需要的摘要字段）
//   src/data/generated/attractions.core.json  景点核心数据（去掉仅供构建使用的字段）
//   src/data/generated/home.json              首页用的极小索引（数量、精选城市），首页不必加载全部数据
//   public/data/practical/<slug>.json         每城完整实用信息（Wikivoyage / Wikidata / OSM），目的地详情页按需请求
// 规则全部写在下面并同步到 README；不引入任何新的事实数据。
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const GEN = path.join(ROOT, 'src/data/generated')
const readJSON = async (p) => JSON.parse(await readFile(p, 'utf8'))

const cities = await readJSON(path.join(GEN, 'cities.json'))
const attractions = await readJSON(path.join(GEN, 'attractions.json'))
const meta = await readJSON(path.join(GEN, 'meta.json'))

// ---------- 1. 每城完整 practical → public/data/practical/<slug>.json ----------
const PDIR = path.join(ROOT, 'public/data/practical')
await rm(PDIR, { recursive: true, force: true })
await mkdir(PDIR, { recursive: true })
for (const c of cities) if (c.practical) await writeFile(path.join(PDIR, `${c.slug}.json`), JSON.stringify(c.practical))

/** 对比（P5）与推荐（P1.1）只需要分档中位数、机场、抵达方式名称和住宿点数量；长文本与条目列表按需加载 */
function litePractical(p) {
  if (!p) return null
  const tr = (t) => t && { ...t, intro: null, modes: t.modes.map((m) => ({ title: m.title, text: null, url: m.url })) }
  const priced = (s) =>
    s && {
      ...s,
      intro: null,
      priceSnippets: [],
      listings: [],
      tiers: s.tiers.map((t) => ({ ...t, summary: null, priceSnippets: [], examples: [], listings: [] })),
      untiered: s.untiered && { ...s.untiered, examples: [] },
    }
  return {
    ...p,
    lite: true,
    getIn: tr(p.getIn),
    getAround: tr(p.getAround),
    buy: p.buy && { ...p.buy, intro: null },
    sleep: priced(p.sleep),
    eat: priced(p.eat),
    lodging: p.lodging && { ...p.lodging, items: [] },
  }
}

// ---------- 2. 核心数据 ----------
const citiesCore = cities.map((c) => ({ ...c, practical: litePractical(c.practical) }))
const attractionsCore = attractions.map(({ sources, selection, wikidataTypes, ...a }) => ({
  ...a,
  country: a.country ? { name: a.country.name } : null,
}))

// ---------- 3. 首页索引 ----------
// 小组整理的 5 个目的地使用小组规范名（与 src/data/group/destinations.ts 一致）
const groupSrc = await readFile(path.join(ROOT, 'src/data/group/destinations.ts'), 'utf8')
const groupNames = {}
for (const m of groupSrc.matchAll(/slug: '([^']+)',\s*\n\s*name: '([^']+)'/g)) groupNames[m[1]] = m[2]
// 每洲四个精选目的地；首行的照片取自城市或它收录的景点，连同署名一起导出。
const pick = [
  'kyoto', 'paris', 'queenstown', 'lisbon',
  'beijing', 'bangkok', 'hangzhou', 'rome', 'santorini',
  'cape-town', 'marrakech', 'cairo', 'luxor',
  'san-francisco', 'new-york-city', 'toronto', 'los-angeles',
  'rio-de-janeiro', 'cusco', 'santiago', 'lima',
  'sydney', 'auckland', 'melbourne',
  'tokyo', 'hong-kong', 'siem-reap', 'vancouver', 'chengdu', 'mexico-city', 'singapore',
]
const covers = { kyoto: 'kiyomizu-dera', 'cape-town': 'table-bay', 'rio-de-janeiro': 'sugarloaf-mountain' }
const homeCities = pick
  .map((s) => cities.find((c) => c.slug === s))
  .filter((c) => c && c.image)
  .map((c) => ({
    slug: c.slug,
    name: groupNames[c.slug] ?? c.name,
    nameEn: c.nameEn,
    country: c.country?.name ?? '',
    continent: c.continent,
    attractions: c.attractions.length,
    image: attractions.find((a) => a.city === c.slug && a.slug === covers[c.slug])?.image ?? c.image,
  }))
const home = {
  counts: meta.counts,
  continents: Object.keys(meta.counts.byContinent),
  retrievedAt: meta.retrievedAt,
  cities: homeCities,
}

await writeFile(path.join(GEN, 'cities.core.json'), JSON.stringify(citiesCore))
await writeFile(path.join(GEN, 'attractions.core.json'), JSON.stringify(attractionsCore))
await writeFile(path.join(GEN, 'home.json'), JSON.stringify(home))

const kb = (o) => Math.round(JSON.stringify(o).length / 1024)
console.log(
  `拆分完成：cities.core ${kb(citiesCore)} KB（完整 ${kb(cities)} KB），attractions.core ${kb(attractionsCore)} KB（完整 ${kb(attractions)} KB），` +
    `home ${kb(home)} KB，practical ${cities.filter((c) => c.practical).length} 个文件`,
)
