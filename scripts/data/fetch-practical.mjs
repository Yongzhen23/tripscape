// npm run data:fetch:practical —— 目的地实用旅行信息（补充 1）。需先运行 data:fetch:core 生成 raw.json。
// 来源：
//   · Wikivoyage（zh 优先、en 补充，CC BY-SA 4.0）：Get in / Get around / Sleep / Eat / Buy 章节与 listing 模板
//   · OpenStreetMap via Overpass API（ODbL，© OpenStreetMap contributors）：城市中心附近的住宿点（无价格）
//   · Wikidata（CC0）：服务该城市的机场（P931 + P238 IATA）、城市附近的主要火车站
// 输出 scripts/data/.cache/raw-practical.json（不纳入版本库），由 data:build 合并。
import path from 'node:path'
import { unlink } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { ROOT, CACHE_DIR, cachedFetch, cachePath, sparql, qidOf, readJSON, writeJSON, pool, stats, today, log } from './lib.mjs'
import { claimValues } from './claims.mjs'
import { parseWikivoyage } from './wikivoyage.mjs'

const RAW_PATH = path.join(CACHE_DIR, 'raw.json')
const OUT_PATH = path.join(CACHE_DIR, 'raw-practical.json')
const OVERPASS = (process.env.OVERPASS_ENDPOINTS || 'https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter,https://overpass.private.coffee/api/interpreter,https://maps.mail.ru/osm/tools/overpass/api/interpreter')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const raw = await readJSON(RAW_PATH)
if (!raw) {
  console.error('缺少 scripts/data/.cache/raw.json，请先运行 npm run data:fetch:core')
  process.exit(1)
}
const retrievedAt = today()
const cities = raw.seeds.cities.filter((c) => c.qid && raw.cityEntities[c.qid])
const coordOf = (e) => {
  const v = claimValues(e, 'P625')[0]?.value
  return v ? { lat: v.latitude, lon: v.longitude } : null
}

// ---------------- 1) Wikivoyage ----------------
async function wikivoyage(lang, title) {
  const url = `https://${lang}.wikivoyage.org/w/api.php?action=parse&format=json&formatversion=2&redirects=1&prop=wikitext|revid&page=${encodeURIComponent(title)}`
  try {
    const d = await cachedFetch(url, { timeoutMs: 60_000 })
    if (d.__notFound || !d.parse?.wikitext) return null
    return parseWikivoyage(d.parse.wikitext, { lang, title: d.parse.title, revid: d.parse.revid })
  } catch (e) {
    console.warn(`⚠ Wikivoyage ${lang}:${title} 失败：${e.message}`)
    return null
  }
}

log(`解析 ${cities.length} 个城市的 Wikivoyage 条目（zh 优先、en 补充）`)
const voyage = {}
await pool(
  cities,
  async (c) => {
    const sl = raw.cityEntities[c.qid].sitelinks || {}
    const zh = sl.zhwikivoyage ? await wikivoyage('zh', sl.zhwikivoyage.title) : null
    const en = sl.enwikivoyage ? await wikivoyage('en', sl.enwikivoyage.title) : null
    voyage[c.qid] = { zh, en }
  },
  2,
)

// ---------------- 2) Wikidata：机场与火车站 ----------------
log('查询机场（Wikidata P931 服务地点 + P238 IATA）')
const hubs = Object.fromEntries(cities.map((c) => [c.qid, { airports: [], stations: [] }]))
try {
  const rows = await sparql(`SELECT ?city ?a ?iata ?sl ?zh ?en WHERE {
  VALUES ?city { ${cities.map((c) => 'wd:' + c.qid).join(' ')} }
  ?a wdt:P931 ?city; wdt:P238 ?iata; wikibase:sitelinks ?sl.
  FILTER NOT EXISTS { ?a wdt:P576 [] } FILTER NOT EXISTS { ?a wdt:P3999 [] }
  OPTIONAL { ?a rdfs:label ?zh FILTER(LANG(?zh) IN ("zh-cn","zh-hans","zh")) }
  OPTIONAL { ?a rdfs:label ?en FILTER(LANG(?en) = "en") }
}`)
  const seen = new Set()
  for (const r of rows) {
    const city = qidOf(r.city.value)
    const qid = qidOf(r.a.value)
    if (seen.has(city + qid)) continue
    seen.add(city + qid)
    hubs[city].airports.push({ qid, iata: r.iata.value, name: r.zh?.value || r.en?.value || qid, nameEn: r.en?.value || null, sitelinks: Number(r.sl.value) })
  }
  for (const h of Object.values(hubs)) h.airports = h.airports.sort((a, b) => b.sitelinks - a.sitelinks).slice(0, 3)
} catch (e) {
  console.warn('⚠ 机场查询失败：', e.message)
}

log('查询城市附近主要火车站（Wikidata，按维基站点链接数排序）')
await pool(
  cities,
  async (c) => {
    const co = coordOf(raw.cityEntities[c.qid])
    if (!co) return
    try {
      const rows = await sparql(`SELECT ?s ?sl ?zh ?en WHERE {
  SERVICE wikibase:around { ?s wdt:P625 ?loc. bd:serviceParam wikibase:center "Point(${co.lon} ${co.lat})"^^geo:wktLiteral. bd:serviceParam wikibase:radius "15". }
  VALUES ?type { wd:Q55488 wd:Q18543139 }
  ?s wdt:P31 ?type; wikibase:sitelinks ?sl.
  FILTER(?sl >= 6)
  FILTER NOT EXISTS { ?s wdt:P576 [] } FILTER NOT EXISTS { ?s wdt:P31 wd:Q928830 }
  OPTIONAL { ?s rdfs:label ?zh FILTER(LANG(?zh) IN ("zh-cn","zh-hans","zh")) }
  OPTIONAL { ?s rdfs:label ?en FILTER(LANG(?en) = "en") }
} ORDER BY DESC(?sl) LIMIT 12`)
      const seen = new Set()
      for (const r of rows) {
        const qid = qidOf(r.s.value)
        if (seen.has(qid)) continue
        seen.add(qid)
        hubs[c.qid].stations.push({ qid, name: r.zh?.value || r.en?.value || qid, nameEn: r.en?.value || null, sitelinks: Number(r.sl.value) })
      }
      hubs[c.qid].stations = hubs[c.qid].stations.slice(0, 3)
    } catch (e) {
      console.warn(`⚠ ${c.enwiki} 火车站查询失败：${e.message}`)
    }
  },
  1,
)

// ---------------- 3) OpenStreetMap / Overpass：住宿点 ----------------
const OSM_RADIUS_M = 2500
async function overpass(query) {
  const body = 'data=' + encodeURIComponent(query)
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
  // 先查缓存（任一镜像命中即可）
  for (const ep of OVERPASS) if (existsSync(cachePath(ep, { method: 'POST', body, headers }))) return { endpoint: ep, data: await cachedFetch(ep, { method: 'POST', body, headers }) }
  let lastErr
  for (const ep of OVERPASS) {
    try {
      const data = await cachedFetch(ep, { method: 'POST', body, headers, retries: 1, timeoutMs: 75_000 })
      // Overpass 在超时/内存不足时仍可能返回 200 + remark：不缓存，换镜像
      if (data.remark && /error|timed out|runtime/i.test(data.remark)) {
        await unlink(cachePath(ep, { method: 'POST', body, headers })).catch(() => {})
        throw new Error(data.remark.slice(0, 160))
      }
      return { endpoint: ep, data }
    } catch (e) {
      lastErr = e
      console.warn(`  ⚠ Overpass ${new URL(ep).host} 失败：${e.message.slice(0, 140)}`)
    }
  }
  throw lastErr
}
const TYPE_RANK = { hotel: 0, guest_house: 1, hostel: 2 }
function pickLodging(elements) {
  const items = elements
    .filter((el) => el.tags?.name)
    .map((el) => {
      const t = el.tags
      const lat = el.lat ?? el.center?.lat
      const lon = el.lon ?? el.center?.lon
      const stars = /^\d(\.\d)?S?$/i.test(t.stars || '') ? parseFloat(t.stars) : null
      const website = t.website || t['contact:website'] || null
      return {
        osm: `${el.type}/${el.id}`,
        name: t['name:zh-Hans'] || t['name:zh'] || t.name,
        nameLocal: t.name,
        nameEn: t['name:en'] || null,
        type: t.tourism,
        stars,
        website: website && /^https?:\/\//.test(website) ? website : null,
        wikidata: /^Q\d+$/.test(t.wikidata || '') ? t.wikidata : null,
        lat: lat != null ? +lat.toFixed(5) : null,
        lon: lon != null ? +lon.toFixed(5) : null,
        score: (t.wikidata ? 3 : 0) + (stars ? 2 : 0) + (website ? 1 : 0),
      }
    })
  // 按类型分配名额，保证经济型住宿也有代表；同分时按名称排序以保证可复现
  const byType = (type) => items.filter((i) => i.type === type).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
  const quota = { hotel: 10, guest_house: 3, hostel: 3 }
  const out = []
  for (const type of Object.keys(quota)) out.push(...byType(type).slice(0, quota[type]))
  for (const i of items.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))) {
    if (out.length >= 16) break
    if (!out.includes(i)) out.push(i)
  }
  return {
    total: items.length,
    counts: { hotel: items.filter((i) => i.type === 'hotel').length, guest_house: items.filter((i) => i.type === 'guest_house').length, hostel: items.filter((i) => i.type === 'hostel').length },
    items: out.slice(0, 16).sort((a, b) => TYPE_RANK[a.type] - TYPE_RANK[b.type] || b.score - a.score).map(({ score, ...rest }) => rest),
  }
}

log(`查询 OpenStreetMap 住宿点（Overpass，城市中心 ${OSM_RADIUS_M} 米内；镜像：${OVERPASS.map((u) => new URL(u).host).join('、')}）`)
const osm = {}
let osmOk = 0
await pool(
  cities,
  async (c, idx) => {
    const co = coordOf(raw.cityEntities[c.qid])
    if (!co) return
    const q = `[out:json][timeout:60];nwr["tourism"~"^(hotel|guest_house|hostel)$"]["name"](around:${OSM_RADIUS_M},${co.lat.toFixed(5)},${co.lon.toFixed(5)});out center tags 800;`
    try {
      const { endpoint, data } = await overpass(q)
      osm[c.qid] = { endpoint, query: q, radiusM: OSM_RADIUS_M, center: co, osmBase: data.osm3s?.timestamp_osm_base || null, ...pickLodging(data.elements || []) }
      osmOk++
    } catch (e) {
      osm[c.qid] = { error: e.message.slice(0, 200) }
    }
    if ((idx + 1) % 10 === 0) log(`  OSM 已处理 ${idx + 1}/${cities.length}（成功 ${osmOk}）`)
  },
  1,
)

await writeJSON(OUT_PATH, { retrievedAt, voyage, hubs, osm, overpassEndpoints: OVERPASS })
const n = (f) => cities.filter((c) => f(c.qid)).length
log(
  `完成：Wikivoyage ${n((q) => voyage[q]?.zh || voyage[q]?.en)}/${cities.length}，机场 ${n((q) => hubs[q].airports.length)}，火车站 ${n((q) => hubs[q].stations.length)}，OSM 住宿 ${osmOk}/${cities.length}。` +
    `网络请求 ${stats.network}，缓存命中 ${stats.cached}，重试 ${stats.retries}，失败 ${stats.failed}`,
)
