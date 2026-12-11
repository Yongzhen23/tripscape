// npm run data:build 的最后一步：把完整数据拆成“首屏可用的核心数据 + 按需加载的大字段”，并计算沙盘/地球仪需要的地理分类。
// 输入：src/data/generated/cities.json、attractions.json（完整版，服务端 AI 检索仍读取完整版）
// 输出：
//   src/data/generated/cities.core.json       城市核心数据（practical 只保留对比/推荐需要的摘要字段）
//   src/data/generated/attractions.core.json  景点核心数据（去掉仅供构建使用的字段）
//   src/data/generated/geo.json               每城的地理分类：海滨/内陆（Natural Earth 1:10m 海岸线距离）、气候带（Open-Meteo 月均温与降水）、海拔
//   src/data/generated/home.json              首页用的极小索引（数量、精选城市），首页不必加载全部数据
//   public/data/practical/<slug>.json         每城完整实用信息（Wikivoyage / Wikidata / OSM），详情页与沙盘页按需请求
// 规则全部写在下面并同步到 README；不引入任何新的事实数据。
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const GEN = path.join(ROOT, 'src/data/generated')
const NE = path.join(ROOT, 'scripts/data/.cache/ne')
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

// ---------- 2. 地理分类 ----------
// 海滨：城市坐标到 Natural Earth 1:10m 海岸线的最近距离 ≤ 15 公里（公有领域数据）。
// 气候带（依据 Open-Meteo 2015–2024 月均值，按顺序判断）：干旱 = 年降水 < 300 毫米；热带 = 最冷月均温 ≥ 18°C；
//   寒冷 = 最冷月均温 ≤ −3°C；其余为温和。海拔取 Open-Meteo 网格点高程，≥ 1500 米记为高原。
const toRad = (d) => (d * Math.PI) / 180
function haversineKm(a, b) {
  const dLat = toRad(b[1] - a[1])
  const dLon = toRad(b[0] - a[0])
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(s))
}
/** 点到线段的近似距离（局部等距投影） */
function segDistKm(p, a, b) {
  const kx = 111.32 * Math.cos(toRad(p[1]))
  const ky = 110.57
  const ax = (a[0] - p[0]) * kx, ay = (a[1] - p[1]) * ky
  const bx = (b[0] - p[0]) * kx, by = (b[1] - p[1]) * ky
  const dx = bx - ax, dy = by - ay
  const len2 = dx * dx + dy * dy
  let t = len2 ? -(ax * dx + ay * dy) / len2 : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(ax + t * dx, ay + t * dy)
}
let coastLines = []
if (existsSync(path.join(NE, 'ne_10m_coastline.geojson'))) {
  const gj = await readJSON(path.join(NE, 'ne_10m_coastline.geojson'))
  for (const f of gj.features) {
    const g = f.geometry
    const lines = g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []
    coastLines.push(...lines)
  }
} else console.warn('⚠ 缺少 Natural Earth 海岸线（scripts/data/.cache/ne/ne_10m_coastline.geojson），coastal 字段置为 null')

function coastDistanceKm(lon, lat) {
  if (!coastLines.length) return null
  let best = Infinity
  for (const line of coastLines) {
    // 粗筛：线段外包盒与点相距 > 2° 时跳过
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i]
      if (Math.abs(a[1] - lat) > 2 || Math.abs(a[0] - lon) > 2.5) continue
      const d = segDistKm([lon, lat], a, b)
      if (d < best) best = d
    }
  }
  return best === Infinity ? null : Math.round(best * 10) / 10
}

const geo = {}
for (const c of cities) {
  if (!c.coord) continue
  const coastKm = coastDistanceKm(c.coord.lon, c.coord.lat)
  const t = c.climate?.monthlyMeanTempC
  const pr = c.climate?.monthlyPrecipMm
  let zone = null
  if (t && pr) {
    const minT = Math.min(...t)
    const annual = pr.reduce((s, x) => s + x, 0)
    zone = annual < 300 ? 'arid' : minT >= 18 ? 'tropical' : minT <= -3 ? 'cold' : 'temperate'
  }
  const elevation = c.climate?.gridPoint?.elevation ?? null
  geo[c.slug] = {
    coastKm,
    coastal: coastKm == null ? null : coastKm <= 15,
    zone,
    elevation,
    highland: elevation != null ? elevation >= 1500 : null,
  }
}
const geoOut = {
  rules: {
    coastal: '城市坐标到 Natural Earth 1:10m 海岸线（公有领域）的最近距离 ≤ 15 公里记为海滨',
    zone: '依据 Open-Meteo（ERA5）2015–2024 年月均值：年降水 < 300 毫米为干旱；否则最冷月均温 ≥ 18°C 为热带；最冷月均温 ≤ −3°C 为寒冷；其余为温和',
    highland: 'Open-Meteo 网格点高程 ≥ 1500 米记为高原',
    source: 'Natural Earth（public domain，https://www.naturalearthdata.com/）；Open-Meteo Historical Weather API（CC BY 4.0）',
  },
  cities: geo,
}

// ---------- 3. 核心数据 ----------
const citiesCore = cities.map((c) => ({ ...c, practical: litePractical(c.practical) }))
const attractionsCore = attractions.map(({ sources, selection, wikidataTypes, ...a }) => ({
  ...a,
  country: a.country ? { name: a.country.name } : null,
}))

// ---------- 4. 首页索引 ----------
// 小组整理的 5 个目的地使用小组规范名（与 src/data/group/destinations.ts 一致）
const groupSrc = await readFile(path.join(ROOT, 'src/data/group/destinations.ts'), 'utf8')
const groupNames = {}
for (const m of groupSrc.matchAll(/slug: '([^']+)',\s*\n\s*name: '([^']+)'/g)) groupNames[m[1]] = m[2]
const pick = ['santorini', 'kyoto', 'rome', 'paris', 'beijing', 'sydney', 'singapore', 'cusco', 'marrakech', 'reykjavik', 'cape-town', 'istanbul']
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
    months: c.climate?.suitableMonths ?? null,
    cost: c.cost ? { low: c.cost.dailyLow, high: c.cost.dailyHigh } : null,
    image: c.image,
  }))
const home = {
  counts: meta.counts,
  continents: Object.keys(meta.counts.byContinent),
  retrievedAt: meta.retrievedAt,
  cities: homeCities,
}

await writeFile(path.join(GEN, 'cities.core.json'), JSON.stringify(citiesCore))
await writeFile(path.join(GEN, 'attractions.core.json'), JSON.stringify(attractionsCore))
await writeFile(path.join(GEN, 'geo.json'), JSON.stringify(geoOut, null, 1))
await writeFile(path.join(GEN, 'home.json'), JSON.stringify(home))

const kb = (o) => Math.round(JSON.stringify(o).length / 1024)
const zones = Object.values(geo).reduce((m, g) => ((m[g.zone] = (m[g.zone] ?? 0) + 1), m), {})
console.log(
  `拆分完成：cities.core ${kb(citiesCore)} KB（完整 ${kb(cities)} KB），attractions.core ${kb(attractionsCore)} KB（完整 ${kb(attractions)} KB），` +
    `home ${kb(home)} KB，practical ${cities.filter((c) => c.practical).length} 个文件；海滨 ${Object.values(geo).filter((g) => g.coastal).length} 城；气候带 ${JSON.stringify(zones)}`,
)
