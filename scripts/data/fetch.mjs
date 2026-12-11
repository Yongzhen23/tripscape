// npm run data:fetch —— 从开放数据源抓取城市与景点数据，结果写入 scripts/data/.cache/raw.json（不纳入版本库）
// 来源：Wikidata（CC0）、Wikipedia / Wikivoyage REST summary（CC BY-SA 4.0）、Wikimedia Commons（各图片许可）、
//      Open-Meteo 历史天气 API（ERA5，CC BY 4.0）、World Bank 开放数据（CC BY 4.0）。
// 所有请求带本地缓存（可增量重跑）、按主机限速（Wikimedia ≥1s）、失败重试、带联系方式的 User-Agent。
import path from 'node:path'
import { ROOT, CACHE_DIR, cachedFetch, sparql, qidOf, readJSON, writeJSON, chunk, pool, stats, today, log } from './lib.mjs'
import { LANDSCAPE_RULES, NEGATIVE_CLASSES } from './taxonomy.mjs'
import { claimValues } from './claims.mjs'

const SEEDS_PATH = path.join(ROOT, 'scripts/data/seeds.json')
const RAW_PATH = path.join(CACHE_DIR, 'raw.json')
const LANGS = 'zh-cn|zh-hans|zh-sg|zh|en'

// ---------------- Wikidata 工具 ----------------
async function getEntities(ids) {
  const out = {}
  const url = (part) =>
    'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|aliases|claims|sitelinks|descriptions' +
    `&languages=${encodeURIComponent(LANGS)}&sitefilter=${encodeURIComponent('zhwiki|enwiki|zhwikivoyage|enwikivoyage')}` +
    `&ids=${encodeURIComponent(part.join('|'))}`
  // 每批 20 个：大实体（国家）一次取太多会超过 API 的结果大小上限而被静默截断
  for (const part of chunk([...new Set(ids)], 20)) {
    const data = await cachedFetch(url(part))
    Object.assign(out, data.entities || {})
  }
  // 仍缺失的逐个补取
  for (const id of [...new Set(ids)].filter((i) => !out[i])) {
    const data = await cachedFetch(url([id]))
    Object.assign(out, data.entities || {})
    if (!out[id]) console.warn(`⚠ Wikidata 实体 ${id} 获取失败`)
  }
  return out
}

async function resolveEnwiki(titles) {
  const map = {}
  for (const part of chunk(titles, 50)) {
    const url =
      'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&sitefilter=enwiki&sites=enwiki' +
      `&titles=${encodeURIComponent(part.join('|'))}`
    const data = await cachedFetch(url)
    for (const [id, e] of Object.entries(data.entities || {})) {
      if (id.startsWith('Q') && e.sitelinks?.enwiki) map[e.sitelinks.enwiki.title] = id
    }
    // normalize 后标题可能不同（例如下划线、首字母），再按原标题对应一次
    for (const n of data.normalized ? [data.normalized].flat() : []) if (map[n.to]) map[n.from] = map[n.to]
  }
  return map
}

function coordOf(e) {
  const v = claimValues(e, 'P625')[0]?.value
  return v ? { lat: v.latitude, lon: v.longitude } : null
}

// ---------------- 主流程 ----------------
async function main() {
  const seeds = await readJSON(SEEDS_PATH)
  const retrievedAt = today()

  // 1) enwiki 标题 → QID，写回 seeds.json
  const need = [...seeds.cities, ...seeds.attractions].filter((s) => !s.qid && s.enwiki).map((s) => s.enwiki)
  if (need.length) {
    log(`解析 ${need.length} 个 enwiki 标题为 QID`)
    const map = await resolveEnwiki(need)
    for (const s of [...seeds.cities, ...seeds.attractions]) if (!s.qid && map[s.enwiki]) s.qid = map[s.enwiki]
    const missing = [...seeds.cities, ...seeds.attractions].filter((s) => !s.qid)
    if (missing.length) console.warn('⚠ 未能解析：', missing.map((m) => m.enwiki).join(', '))
    await writeJSON(SEEDS_PATH, seeds)
  }
  const citySeeds = seeds.cities.filter((c) => c.qid)
  const cityByEnwiki = Object.fromEntries(citySeeds.map((c) => [c.enwiki, c]))

  // 2) 城市实体
  log(`获取 ${citySeeds.length} 个城市的 Wikidata 实体`)
  const cityEntities = await getEntities(citySeeds.map((c) => c.qid))

  // 3) 每个城市按坐标检索周边条目（按 sitelinks 数排序，作为知名度的公开代理指标）
  log('检索各城市周边候选景点（Wikidata SPARQL）')
  const candidatesByCity = {}
  await pool(
    citySeeds,
    async (c) => {
      const co = coordOf(cityEntities[c.qid])
      if (!co) return
      const q = `SELECT ?item ?sl (GROUP_CONCAT(DISTINCT ?t;separator=" ") AS ?types) (GROUP_CONCAT(DISTINCT ?part;separator=" ") AS ?parts) WHERE {
  SERVICE wikibase:around { ?item wdt:P625 ?loc. bd:serviceParam wikibase:center "Point(${co.lon} ${co.lat})"^^geo:wktLiteral. bd:serviceParam wikibase:radius "${c.radiusKm || 15}". }
  ?item wikibase:sitelinks ?sl. FILTER(?sl >= ${seeds.minSitelinks || 20})
  ?item wdt:P31 ?t.
  FILTER NOT EXISTS { ?item wdt:P576 [] }
  OPTIONAL { ?item wdt:P361 ?part }
} GROUP BY ?item ?sl ORDER BY DESC(?sl) LIMIT 120`
      try {
        const rows = await sparql(q)
        candidatesByCity[c.qid] = rows.map((r) => ({
          qid: qidOf(r.item.value),
          sitelinks: Number(r.sl.value),
          types: r.types.value.split(' ').filter(Boolean).map(qidOf),
          parts: r.parts.value.split(' ').filter(Boolean).map(qidOf),
        }))
      } catch (e) {
        console.warn(`⚠ ${c.enwiki} 周边检索失败：${e.message}`)
        candidatesByCity[c.qid] = []
      }
    },
    1,
  )

  // 4) 把候选条目的 P31 类型经 P279* 归到景观类型规则 / 排除类别
  const allTypes = [...new Set(Object.values(candidatesByCity).flat().flatMap((x) => x.types))]
  const forcedQids = seeds.attractions.filter((a) => a.qid).map((a) => a.qid)
  const forcedEntities = await getEntities(forcedQids)
  for (const e of Object.values(forcedEntities)) for (const v of claimValues(e, 'P31')) allTypes.push(v.value.id)
  const types = [...new Set(allTypes)]
  log(`对 ${types.length} 个类型做 P279* 归类`)
  const broad = [...new Set([...LANDSCAPE_RULES.map((r) => r.qid), ...NEGATIVE_CLASSES])]
  const typeSupers = {} // type -> [broad qids]
  for (const part of chunk(types, 60)) {
    const q = `SELECT ?t ?b WHERE { VALUES ?t { ${part.map((t) => 'wd:' + t).join(' ')} } VALUES ?b { ${broad.map((b) => 'wd:' + b).join(' ')} } ?t wdt:P279* ?b. }`
    try {
      for (const r of await sparql(q)) (typeSupers[qidOf(r.t.value)] ||= []).push(qidOf(r.b.value))
    } catch (e) {
      console.warn('⚠ 类型归类查询失败，按直接类型处理：', e.message)
      for (const t of part) if (broad.includes(t)) (typeSupers[t] ||= []).push(t)
    }
  }

  // 5) 挑选景点：强制收录（小组原有景点）+ 按 sitelinks 补足到每城 N 个
  const N = seeds.attractionsPerCity || 6
  const exclude = new Set(seeds.exclude || [])
  const cityQids = new Set(citySeeds.map((c) => c.qid))
  const selected = new Map() // qid -> { cityQid, sitelinks, reason }
  for (const a of seeds.attractions.filter((x) => x.qid)) {
    const city = a.city ? cityByEnwiki[a.city] : null
    selected.set(a.qid, { cityQid: city?.qid || null, group: a.group || null, reason: 'seed' })
  }
  const accept = (cand) => {
    const sup = cand.types.flatMap((t) => typeSupers[t] || [])
    const positive = sup.some((b) => LANDSCAPE_RULES.some((r) => r.qid === b))
    const negative = sup.some((b) => NEGATIVE_CLASSES.includes(b))
    const positiveTyped = cand.types.some((t) => (typeSupers[t] || []).some((b) => LANDSCAPE_RULES.some((r) => r.qid === b && r.term)))
    return positive && (!negative || positiveTyped) && !cityQids.has(cand.qid)
  }
  const skipped = {}
  for (const c of citySeeds) {
    const mine = [...selected.entries()].filter(([, v]) => v.cityQid === c.qid).map(([q]) => q)
    for (const cand of candidatesByCity[c.qid] || []) {
      if (mine.length >= N) break
      if (selected.has(cand.qid) || exclude.has(cand.qid)) continue
      if (!accept(cand)) {
        ;(skipped[c.qid] ||= []).push(cand.qid)
        continue
      }
      if (cand.parts.some((p) => mine.includes(p))) continue // 是已选景点的组成部分
      // 已选景点是它的组成部分 → 也跳过（避免“卢浮宫”与“卢浮宫金字塔”同时出现）
      const cands = candidatesByCity[c.qid]
      if (mine.some((m) => cands.find((x) => x.qid === m)?.parts.includes(cand.qid))) continue
      selected.set(cand.qid, { cityQid: c.qid, sitelinks: cand.sitelinks, reason: 'auto' })
      mine.push(cand.qid)
    }
  }
  log(`共选出 ${selected.size} 个景点`)

  // 6) 景点实体 + 国家实体
  const attrEntities = await getEntities([...selected.keys()])
  const countryIds = new Set()
  for (const e of [...Object.values(cityEntities), ...Object.values(attrEntities)]) {
    const c = claimValues(e, 'P17')[0]?.value?.id
    if (c) countryIds.add(c)
  }
  const countryEntities = await getEntities([...countryIds])

  // 7) 摘要：Wikipedia（zh 优先，其次 en）；城市另取 Wikivoyage（zh 优先，其次 en）
  async function summary(site, title) {
    const [lang, project] = site === 'zhwiki' ? ['zh', 'wikipedia'] : site === 'enwiki' ? ['en', 'wikipedia'] : site === 'zhwikivoyage' ? ['zh', 'wikivoyage'] : ['en', 'wikivoyage']
    const url = `https://${lang}.${project}.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`
    try {
      const d = await cachedFetch(url, { headers: lang === 'zh' ? { 'Accept-Language': 'zh-cn' } : {} })
      if (d.__notFound || !d.extract || d.type === 'disambiguation') return null
      return {
        site,
        lang,
        project,
        title: d.title,
        extract: d.extract,
        url: d.content_urls?.desktop?.page || `https://${lang}.${project}.org/wiki/${encodeURIComponent(title)}`,
        revisionTimestamp: d.timestamp || null,
      }
    } catch (e) {
      console.warn(`⚠ 摘要获取失败 ${site}:${title} — ${e.message}`)
      return null
    }
  }
  const allEntities = { ...cityEntities, ...attrEntities }
  log(`获取 ${Object.keys(allEntities).length} 个条目的 Wikipedia 摘要`)
  const summaries = {}
  await pool(
    Object.entries(allEntities),
    async ([qid, e]) => {
      const sl = e.sitelinks || {}
      let s = sl.zhwiki ? await summary('zhwiki', sl.zhwiki.title) : null
      if (!s && sl.enwiki) s = await summary('enwiki', sl.enwiki.title)
      const r = { wiki: s }
      if (cityQids.has(qid)) {
        let v = sl.zhwikivoyage ? await summary('zhwikivoyage', sl.zhwikivoyage.title) : null
        if (!v && sl.enwikivoyage) v = await summary('enwikivoyage', sl.enwikivoyage.title)
        r.voyage = v
      }
      summaries[qid] = r
    },
    2,
  )

  // 8) Commons 图片元数据（P18）
  const fileByQid = {}
  for (const [qid, e] of Object.entries(allEntities)) {
    const f = claimValues(e, 'P18')[0]?.value
    if (f) fileByQid[qid] = f
  }
  log(`获取 ${Object.keys(fileByQid).length} 张 Commons 图片的许可信息`)
  const imageInfo = {}
  for (const part of chunk([...new Set(Object.values(fileByQid))], 40)) {
    const url =
      'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280' +
      `&titles=${encodeURIComponent(part.map((f) => 'File:' + f).join('|'))}`
    const d = await cachedFetch(url)
    const norm = Object.fromEntries((d.query?.normalized || []).map((n) => [n.to, n.from]))
    for (const p of Object.values(d.query?.pages || {})) {
      const ii = p.imageinfo?.[0]
      if (!ii) continue
      const original = (norm[p.title] || p.title).replace(/^File:/, '')
      const m = ii.extmetadata || {}
      imageInfo[original] = {
        file: original,
        pageUrl: ii.descriptionurl,
        thumbUrl: ii.thumburl,
        thumbWidth: ii.thumbwidth,
        thumbHeight: ii.thumbheight,
        width: ii.width,
        height: ii.height,
        mime: ii.mime,
        artist: m.Artist?.value || null,
        credit: m.Credit?.value || null,
        license: m.LicenseShortName?.value || null,
        licenseUrl: m.LicenseUrl?.value || null,
        usageTerms: m.UsageTerms?.value || null,
        description: m.ImageDescription?.value || null,
      }
    }
  }

  // 9) 图片缩略图下载到缓存（build 时压成 webp）
  const wanted = Object.values(imageInfo).filter((i) => i.thumbUrl && /^image\/(jpeg|png|webp|tiff)/.test(i.mime || ''))
  log(`下载 ${wanted.length} 张缩略图（已缓存的跳过）`)
  let dl = 0
  for (const i of wanted) {
    try {
      await cachedFetch(i.thumbUrl, { kind: 'buffer' })
      if (++dl % 25 === 0) log(`  已处理 ${dl}/${wanted.length}`)
    } catch (e) {
      console.warn(`⚠ 下载失败 ${i.file}: ${e.message}`)
      i.downloadFailed = true
    }
  }

  // 10) 气候：Open-Meteo Historical Weather API（ERA5），按城市坐标取逐日数据，汇总为月均温与月降水
  const rule = seeds.climateRule
  log('获取城市气候数据（Open-Meteo）')
  const climate = {}
  await pool(
    citySeeds,
    async (c) => {
      const co = coordOf(cityEntities[c.qid])
      if (!co) return
      const url =
        `https://archive-api.open-meteo.com/v1/archive?latitude=${co.lat.toFixed(3)}&longitude=${co.lon.toFixed(3)}` +
        `&start_date=${rule.years[0]}-01-01&end_date=${rule.years[1]}-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=auto`
      try {
        const d = await cachedFetch(url)
        const temp = Array.from({ length: 12 }, () => [])
        const precip = Array.from({ length: 12 }, () => ({}))
        d.daily.time.forEach((t, i) => {
          const [y, m] = t.split('-').map(Number)
          const tv = d.daily.temperature_2m_mean[i]
          const pv = d.daily.precipitation_sum[i]
          if (tv != null) temp[m - 1].push(tv)
          if (pv != null) precip[m - 1][y] = (precip[m - 1][y] || 0) + pv
        })
        const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null)
        climate[c.qid] = {
          lat: d.latitude,
          lon: d.longitude,
          elevation: d.elevation,
          monthlyMeanTempC: temp.map((a) => (a.length ? +avg(a).toFixed(1) : null)),
          monthlyPrecipMm: precip.map((o) => (Object.keys(o).length ? +avg(Object.values(o)).toFixed(0) : null)),
          url,
        }
      } catch (e) {
        console.warn(`⚠ 气候数据失败 ${c.enwiki}: ${e.message}`)
      }
    },
    1,
  )

  // 11) World Bank：官方汇率 PA.NUS.FCRF（本币/美元）与 PPP 换算因子 PA.NUS.PPP（本币/国际元）。
  //     原指标“价格水平比”PA.NUS.PPPC.RF 已被 World Bank 归档（API 返回 indicator not found），
  //     按其定义用 PPP 换算因子 ÷ 官方汇率（同一年份）重新计算。
  async function wbSeries(ind) {
    const url = `https://api.worldbank.org/v2/country/all/indicator/${ind}?format=json&per_page=20000&date=2015:2025`
    const rows = (await cachedFetch(url))[1] || []
    const byIso = {}
    for (const r of rows) if (r.value != null && r.countryiso3code) (byIso[r.countryiso3code] ||= {})[Number(r.date)] = { value: r.value, name: r.country.value }
    return { url, byIso }
  }
  log('获取 World Bank 官方汇率 PA.NUS.FCRF 与 PPP 换算因子 PA.NUS.PPP')
  const fxS = await wbSeries('PA.NUS.FCRF')
  const pppS = await wbSeries('PA.NUS.PPP')
  const fx = {}
  for (const [iso, years] of Object.entries(fxS.byIso)) {
    const y = Math.max(...Object.keys(years).map(Number))
    fx[iso] = { value: years[y].value, year: y, name: years[y].name }
  }
  const priceLevel = {}
  for (const [iso, years] of Object.entries(pppS.byIso)) {
    const common = Object.keys(years).map(Number).filter((y) => fxS.byIso[iso]?.[y])
    if (!common.length) continue
    const y = Math.max(...common)
    priceLevel[iso] = { value: years[y].value / fxS.byIso[iso][y].value, year: y, name: years[y].name, ppp: years[y].value, fx: fxS.byIso[iso][y].value }
  }
  const wbUrl = pppS.url
  const fxUrl = fxS.url

  await writeJSON(RAW_PATH, {
    fx,
    fxUrl,
    retrievedAt,
    seeds,
    cityEntities,
    attrEntities,
    countryEntities,
    candidatesByCity,
    typeSupers,
    selected: Object.fromEntries(selected),
    skipped,
    summaries,
    fileByQid,
    imageInfo,
    climate,
    priceLevel,
    worldBankUrl: wbUrl,
  })
  log(`完成。网络请求 ${stats.network}，缓存命中 ${stats.cached}，失败 ${stats.failed}。原始数据：${path.relative(ROOT, RAW_PATH)}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
