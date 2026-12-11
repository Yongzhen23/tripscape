// npm run data:build —— 读取 scripts/data/.cache/raw.json（由 data:fetch 生成），输出：
//   src/data/generated/cities.json、attractions.json、meta.json
//   public/images/gen/*.webp（Commons 图片，宽 1120 / 640，webp）
//   docs/DATA_REPORT.md（数量与字段覆盖率）
// 纯离线转换，不发网络请求。
import path from 'node:path'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile, readdir, stat, unlink } from 'node:fs/promises'
import sharp from 'sharp'
import { ROOT, CACHE_DIR, readJSON, writeJSON, slugify, cachePath } from './lib.mjs'
import { LANDSCAPE_RULES, LANDSCAPE_GROUP, THEME_RULES } from './taxonomy.mjs'
import { claimValues } from './claims.mjs'
import { detectCurrency, parseAmounts, makeConverter, median, COUNTRY_CURRENCY } from './pricing.mjs'
import { hasMoney } from './wikivoyage.mjs'

const OUT = path.join(ROOT, 'src/data/generated')
const IMG_DIR = path.join(ROOT, 'public/images/gen')
const raw = await readJSON(path.join(CACHE_DIR, 'raw.json'))
if (!raw) {
  console.error('缺少 scripts/data/.cache/raw.json，请先运行 npm run data:fetch')
  process.exit(1)
}
const { seeds, retrievedAt } = raw
const prac = await readJSON(path.join(CACHE_DIR, 'raw-practical.json'), null)
if (!prac) console.warn('⚠ 缺少 raw-practical.json（npm run data:fetch:practical），实用信息字段将全部为“未收录”')

// ---------- 来源与许可常量 ----------
const SRC = {
  wikidata: { name: 'Wikidata', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/' },
  wikipedia: { name: '维基百科 Wikipedia', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  wikivoyage: { name: '维基导游 Wikivoyage', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
  openMeteo: {
    name: 'Open-Meteo Historical Weather API（ERA5 再分析）',
    url: 'https://open-meteo.com/en/docs/historical-weather-api',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  osm: { name: 'OpenStreetMap（经 Overpass API 查询）', url: 'https://www.openstreetmap.org/copyright', license: 'ODbL 1.0', licenseUrl: 'https://opendatacommons.org/licenses/odbl/1-0/', attribution: '© OpenStreetMap contributors' },
  worldBankFx: {
    name: 'World Bank Open Data · Official exchange rate (LCU per US$, period average)',
    url: 'https://data.worldbank.org/indicator/PA.NUS.FCRF',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  worldBank: {
    name: 'World Bank Open Data · PPP conversion factor, GDP (PA.NUS.PPP) ÷ Official exchange rate (PA.NUS.FCRF)',
    url: 'https://data.worldbank.org/indicator/PA.NUS.PPP',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
}

// ---------- 工具 ----------
const ZH_ORDER = ['zh-cn', 'zh-hans', 'zh-sg', 'zh']
function label(e) {
  for (const l of ZH_ORDER) if (e?.labels?.[l]) return { text: e.labels[l].value, lang: 'zh' }
  if (e?.labels?.en) return { text: e.labels.en.value, lang: 'en' }
  return { text: e?.id || '', lang: 'und' }
}
const enLabel = (e) => e?.labels?.en?.value || null
function aliases(e) {
  const zh = new Set()
  for (const l of ZH_ORDER) for (const a of e?.aliases?.[l] || []) zh.add(a.value)
  for (const l of ZH_ORDER) if (e?.labels?.[l]) zh.add(e.labels[l].value)
  const en = new Set((e?.aliases?.en || []).map((a) => a.value))
  if (e?.labels?.en) en.add(e.labels.en.value)
  return { zh: [...zh], en: [...en] }
}
const coord = (e) => {
  const v = claimValues(e, 'P625')[0]?.value
  return v ? { lat: +v.latitude.toFixed(5), lon: +v.longitude.toFixed(5) } : null
}
function haversineKm(a, b) {
  if (!a || !b) return null
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLon = ((b.lon - a.lon) * Math.PI) / 180
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(s)))
}
const stripHtml = (s) =>
  s
    ? s
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim()
    : null
const wdUrl = (q) => `https://www.wikidata.org/wiki/${q}`
const wdField = (qid, prop) => ({ ...SRC.wikidata, url: `${wdUrl(qid)}${prop ? '#' + prop : ''}`, retrievedAt })

function population(e) {
  const vals = claimValues(e, 'P1082')
  if (!vals.length) return null
  // 取 point in time（P585）最新的一条
  const withYear = vals.map((v) => ({
    value: Number(v.value.amount),
    year: v.qualifiers.P585?.[0]?.datavalue?.value?.time ? Number(v.qualifiers.P585[0].datavalue.value.time.slice(1, 5)) : null,
  }))
  withYear.sort((a, b) => (b.year || 0) - (a.year || 0))
  return withYear[0]
}

// 只接受许可明确为 CC0 / CC BY / CC BY-SA / 公有领域 的图片
function licenseOk(lic) {
  if (!lic) return false
  const l = lic.trim()
  return /^cc0/i.test(l) || /^cc[ -]by(-sa)?([ -]\d(\.\d)?)?([ -][a-z-]+)?$/i.test(l) || /^public domain$/i.test(l) || /^pd([ -]|$)/i.test(l)
}

// ---------- 图片 ----------
await mkdir(IMG_DIR, { recursive: true })
const usedImages = new Set()
async function buildImage(qid, alt) {
  const file = raw.fileByQid[qid]
  const info = file && raw.imageInfo[file]
  if (!info || info.downloadFailed || !info.thumbUrl) return null
  if (!licenseOk(info.license)) return { rejected: info.license || '许可未标注' }
  const cached = cachePath(info.thumbUrl, { kind: 'buffer' })
  if (!existsSync(cached)) return null
  const base = `/images/gen/${qid}`
  const big = path.join(IMG_DIR, `${qid}.webp`)
  const small = path.join(IMG_DIR, `${qid}-640.webp`)
  usedImages.add(`${qid}.webp`).add(`${qid}-640.webp`)
  let width = info.thumbWidth
  let height = info.thumbHeight
  if (!existsSync(big) || !existsSync(small)) {
    const buf = await readFile(cached)
    if (!buf.length) return null
    const img = sharp(buf, { failOn: 'none' }).rotate()
    const meta = await img.metadata()
    await img.clone().resize({ width: 1120, withoutEnlargement: true }).webp({ quality: 55, effort: 5 }).toFile(big)
    await img.clone().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 58, effort: 5 }).toFile(small)
    width = meta.width
    height = meta.height
  } else {
    const m = await sharp(big).metadata()
    width = m.width
    height = m.height
  }
  return {
    src: `${base}.webp`,
    thumb: `${base}-640.webp`,
    width,
    height,
    alt,
    work: info.file,
    author: stripHtml(info.artist) || '作者未标注',
    license: info.license,
    licenseUrl: info.licenseUrl || null,
    pageUrl: info.pageUrl,
    source: 'Wikimedia Commons',
    retrievedAt,
  }
}

// ---------- 摘要 ----------
function summaryOf(s) {
  if (!s) return null
  const base = s.project === 'wikivoyage' ? SRC.wikivoyage : SRC.wikipedia
  return {
    text: s.extract.trim(),
    lang: s.lang,
    title: s.title,
    source: `${base.name}（${s.lang === 'zh' ? '中文' : '英文'}）·《${s.title}》`,
    url: s.url,
    license: base.license,
    licenseUrl: base.licenseUrl,
    revisionTimestamp: s.revisionTimestamp,
    retrievedAt,
  }
}

// ---------- 国家 ----------
const COUNTRY_OVERRIDE = { Q148: '中国' } // Wikidata 简体标签为“中华人民共和国”，站内沿用小组素材的“中国”
const CONTINENT = { Q48: '亚洲', Q46: '欧洲', Q15: '非洲', Q49: '北美洲', Q18: '南美洲', Q538: '大洋洲', Q55643: '大洋洲', Q3960: '大洋洲', Q51: '南极洲', Q27611: '北美洲' }
function countryOf(e) {
  const cq = claimValues(e, 'P17')[0]?.value?.id
  if (!cq) return null
  const ce = raw.countryEntities[cq]
  return {
    qid: cq,
    name: COUNTRY_OVERRIDE[cq] || label(ce).text,
    nameEn: enLabel(ce),
    // P298 缺失时（例如“荷兰”Q55 的代码在“荷兰王国”Q29999 上），按英文国名匹配 World Bank 国家名
    iso3: claimValues(ce, 'P298')[0]?.value || Object.entries(raw.fx || {}).find(([, v]) => v.name === enLabel(ce))?.[0] || null,
    wikidataContinents: claimValues(ce, 'P30').map((v) => CONTINENT[v.value.id]).filter(Boolean),
  }
}

// ---------- 景观类型 ----------
function landscapeOf(types) {
  const sup = new Set(types.flatMap((t) => raw.typeSupers[t] || []))
  const terms = []
  let generic = false
  for (const r of LANDSCAPE_RULES) {
    if (!sup.has(r.qid)) continue
    if (r.term === null) generic = true
    else if (!terms.includes(r.term)) terms.push(r.term)
  }
  // “自然景观”（国家公园等）与更具体的自然子类同时出现时只保留子类
  const specific = terms.filter((t) => !(t === '自然景观' && terms.some((x) => x !== t && LANDSCAPE_GROUP[x] === '自然景观')))
  return { terms: specific.slice(0, 2), generic }
}
const NATURE = ['山岳景观', '湖泊景观', '瀑布景观', '峡谷景观', '森林景观', '海滨景观', '自然景观']
const HERITAGE = ['宫殿建筑', '陵墓建筑', '寺庙建筑', '古代防御建筑', '城堡建筑', '考古遗址', '古城遗址', '宗教建筑', '博物馆与美术馆']
const URBAN = ['广场与街区', '市场', '公园与园林', '桥梁', '纪念地标']
function attractionThemes(terms, isWHS) {
  const out = []
  const has = (list) => terms.some((t) => list.includes(t))
  if (has(NATURE)) out.push({ theme: '自然风光', why: `景观类型为${terms.filter((t) => NATURE.includes(t)).join('、')}` })
  if (has(HERITAGE) || isWHS)
    out.push({ theme: '历史文化', why: [has(HERITAGE) && `景观类型为${terms.filter((t) => HERITAGE.includes(t)).join('、')}`, isWHS && '列入世界遗产（Wikidata P1435）'].filter(Boolean).join('；') })
  if (has(URBAN)) out.push({ theme: '城市漫步', why: `景观类型为${terms.filter((t) => URBAN.includes(t)).join('、')}` })
  if (has(['山岳景观', '峡谷景观', '森林景观', '自然景观'])) out.push({ theme: '户外体验', why: '山岳、峡谷、森林或国家公园类景点' })
  if (has(['海滨景观'])) out.push({ theme: '休闲度假', why: '海滩或海湾' })
  if (has(['市场'])) out.push({ theme: '美食', why: '市场类景点' })
  return out
}

// ---------- 实用信息（补充 1）：Wikivoyage 章节 + Wikidata 交通枢纽 + OSM 住宿点 + 价格分档 ----------
const TIER_LABEL = { budget: '经济', mid: '舒适', splurge: '高端' }
const PRICE_RULE =
  '价格分档：取 Wikivoyage 条目“住宿 / 餐饮”章节中按 Budget/Mid-range/Splurge（经济/中档/高档）分节的 listing 条目，解析其 price 字段中币种可识别的金额（只换算目的地本币或美元），区间取下限；每档取下限的中位数，按 World Bank 官方汇率（PA.NUS.FCRF，2015 年以来最新年份年均值）换算成人民币并取整到 10 元。原文价格与币种原样保留。条目不足 2 个的档位不显示。'
function voyageMeta(v) {
  return v ? { lang: v.lang, title: v.title, url: v.url, revid: v.revid, ...SRC.wikivoyage, retrievedAt: prac.retrievedAt } : null
}
function pickSection(vz, ve, key, ok = (x) => !!x) {
  if (vz && ok(vz[key])) return { ...vz[key], lang: 'zh', page: voyageMeta(vz) }
  if (ve && ok(ve[key])) return { ...ve[key], lang: 'en', page: voyageMeta(ve) }
  return null
}
function priceStats(listings, conv) {
  const rows = []
  for (const l of listings) {
    if (!l.price || !hasMoney(l.price)) continue
    const cur = detectCurrency(l.price, conv.local)
    const amt = parseAmounts(l.price)
    if (!cur || !amt) continue
    const lowCNY = conv.toCNY(amt[0], cur)
    // 明显异常（解析错误或非价格数字）的值不参与统计
    if (lowCNY == null || lowCNY < 5 || lowCNY > 20000) continue
    rows.push({ name: l.name, price: l.price, currency: cur, lowCNY, highCNY: conv.toCNY(amt[1], cur) })
  }
  return rows
}
const r10 = (x) => Math.round(x / 10) * 10
function tierPrices(sec, conv) {
  if (!sec) return null
  const tiers = []
  for (const t of sec.tiers || []) {
    const rows = priceStats(t.listings, conv)
    tiers.push({
      key: t.tier,
      label: TIER_LABEL[t.tier],
      title: t.title,
      url: t.url,
      summary: t.summary,
      priceSnippets: t.priceSnippets,
      n: rows.length,
      medianCNY: rows.length >= 2 ? r10(median(rows.map((r) => r.lowCNY))) : null,
      examples: rows.slice(0, 4).map(({ name, price, currency }) => ({ name, price, currency })),
      listings: t.listings.slice(0, 5).map(({ name, price, url }) => ({ name, price, url })),
    })
  }
  const untieredRows = tiers.length ? [] : priceStats(sec.listings || [], conv)
  return {
    lang: sec.lang,
    page: sec.page,
    title: sec.title,
    url: sec.url,
    intro: sec.intro,
    priceSnippets: sec.priceSnippets,
    tiers,
    untiered: untieredRows.length >= 2 ? { n: untieredRows.length, medianCNY: r10(median(untieredRows.map((r) => r.lowCNY))), minCNY: r10(Math.min(...untieredRows.map((r) => r.lowCNY))), maxCNY: r10(Math.max(...untieredRows.map((r) => r.highCNY ?? r.lowCNY))), examples: untieredRows.slice(0, 5).map(({ name, price, currency }) => ({ name, price, currency })) } : null,
    listings: (sec.listings || []).slice(0, 6).map(({ name, price, url, address }) => ({ name, price, url, address })),
    listingCount: sec.listingCount,
  }
}
function practicalOf(qid, country) {
  if (!prac) return null
  const v = prac.voyage[qid] || {}
  const vz = v.zh
  const ve = v.en
  const conv = makeConverter(raw.fx || {}, country?.iso3)
  const hasModes = (x) => x && (x.modes?.length || x.intro)
  const hasTiered = (x) => x && (x.tiers?.length || x.listings?.length || x.intro)
  // 住宿 / 餐饮：哪个语言版本可换算的有价条目更多就用哪个
  const pickPriced = (key) => {
    const cands = [vz && hasTiered(vz[key]) && { ...vz[key], lang: 'zh', page: voyageMeta(vz) }, ve && hasTiered(ve[key]) && { ...ve[key], lang: 'en', page: voyageMeta(ve) }].filter(Boolean)
    if (!cands.length) return null
    const score = (c) => priceStats([...(c.tiers || []).flatMap((t) => t.listings), ...(c.listings || [])], conv).length + (c.tiers?.length ? 0.5 : 0)
    return cands.sort((a, b) => score(b) - score(a))[0]
  }
  const sleep = tierPrices(pickPriced('sleep'), conv)
  const eat = tierPrices(pickPriced('eat'), conv)
  const h = prac.hubs[qid] || { airports: [], stations: [] }
  const o = prac.osm[qid]
  const lodging =
    o && !o.error
      ? {
          total: o.total,
          counts: o.counts,
          radiusM: o.radiusM,
          items: o.items,
          osmBase: o.osmBase,
          source: { ...SRC.osm, apiUrl: o.endpoint, retrievedAt: prac.retrievedAt },
          note: 'OpenStreetMap 不含价格信息；星级仅在 OSM 有 stars 标签时显示。按“有 Wikidata 关联 / 有星级 / 有网站”优先、各类型限额挑选。',
        }
      : null
  const dailyBudget = [...(vz?.dailyBudget || []).map((d) => ({ ...d, lang: 'zh' })), ...(ve?.dailyBudget || []).map((d) => ({ ...d, lang: 'en' }))].slice(0, 3)
  return {
    voyagePages: [voyageMeta(vz), voyageMeta(ve)].filter(Boolean),
    getIn: pickSection(vz, ve, 'getIn', hasModes),
    getAround: pickSection(vz, ve, 'getAround', hasModes),
    buy: pickSection(vz, ve, 'buy'),
    sleep,
    eat,
    dailyBudget,
    fx: conv.rateNote ? { note: conv.rateNote, currency: conv.local, source: { ...SRC.worldBankFx, apiUrl: raw.fxUrl, retrievedAt } } : null,
    priceRule: PRICE_RULE,
    hubs: {
      airports: h.airports.map((a) => ({ ...a, url: wdUrl(a.qid) })),
      // Wikidata 标签偶有错误（例如被误改成无关名称）：只保留标签像车站的条目
      stations: h.stations.filter((a) => /站|驛|駅|station|bahnhof|gare|stazione|estaci|terminal|termini|centraal|hauptbahnhof|nádraží|garda|stasiun/i.test(`${a.name} ${a.nameEn ?? ''}`) && !/^\d{4}年/.test(a.name)).map((a) => ({ ...a, url: wdUrl(a.qid) })),
      source: { ...SRC.wikidata, note: '机场：P931（服务地点）= 该城市且有 P238 IATA 代码；火车站：城市坐标 15 公里内的铁路车站（不含地铁站），按维基站点链接数排序', retrievedAt: prac.retrievedAt },
    },
    lodging,
  }
}

// ---------- 组装 ----------
const cityQidToSlug = {}
const usedSlugs = new Set()
function uniqueSlug(s, suffix) {
  let slug = s || 'item'
  if (usedSlugs.has(slug) && suffix) slug = `${slug}-${suffix}`
  let i = 2
  while (usedSlugs.has(slug)) slug = `${s}-${i++}`
  usedSlugs.add(slug)
  return slug
}
const citySeeds = seeds.cities.filter((c) => c.qid && raw.cityEntities[c.qid])
for (const c of citySeeds) cityQidToSlug[c.qid] = uniqueSlug(c.group || slugify(enLabel(raw.cityEntities[c.qid]) || c.enwiki))

// 景点
const attractions = []
const rejectedImages = []
for (const [qid, sel] of Object.entries(raw.selected)) {
  const e = raw.attrEntities[qid]
  if (!e || e.missing !== undefined) continue
  const seed = seeds.attractions.find((a) => a.qid === qid)
  const types = claimValues(e, 'P31').map((v) => v.value.id)
  const { terms, generic } = landscapeOf(types)
  const isWHS = claimValues(e, 'P1435').some((v) => v.value.id === 'Q9259')
  const lab = label(e)
  const cityCoord = sel.cityQid ? coord(raw.cityEntities[sel.cityQid]) : null
  const c = coord(e)
  const img = await buildImage(qid, lab.text)
  if (img?.rejected) rejectedImages.push({ qid, name: lab.text, license: img.rejected })
  const slug = uniqueSlug(seed?.group || slugify(enLabel(e) || lab.text), sel.cityQid ? cityQidToSlug[sel.cityQid] : null)
  attractions.push({
    qid,
    slug,
    group: seed?.group || null,
    selection: sel.reason === 'seed' ? '种子列表（小组原有景点）' : `按知名度自动收录（Wikidata 维基站点链接数 ${sel.sitelinks}）`,
    name: lab.text,
    nameLang: lab.lang,
    nameEn: enLabel(e),
    aliases: aliases(e),
    description: e.descriptions?.['zh-cn']?.value || e.descriptions?.['zh-hans']?.value || e.descriptions?.zh?.value || null,
    wikidataTypes: types,
    landscapeTypes: terms,
    landscapeGeneric: !terms.length && generic,
    themes: attractionThemes(terms, isWHS),
    worldHeritage: isWHS,
    country: countryOf(e),
    coord: c,
    city: sel.cityQid ? cityQidToSlug[sel.cityQid] : null,
    cityDistanceKm: haversineKm(c, cityCoord),
    website: claimValues(e, 'P856')[0]?.value || null,
    sitelinks: Object.keys(e.sitelinks || {}).length,
    summary: summaryOf(raw.summaries[qid]?.wiki),
    image: img && !img.rejected ? img : null,
    sources: {
      facts: wdField(qid),
    },
  })
}

// 城市
const cl = seeds.climateRule
const cm = seeds.costModel
const basePL = raw.priceLevel[cm.baseCountryIso3]
const cities = []
for (const s of citySeeds) {
  const e = raw.cityEntities[s.qid]
  const slug = cityQidToSlug[s.qid]
  const lab = label(e)
  const country = countryOf(e)
  const mine = attractions.filter((a) => a.city === slug)
  // 气候与适宜月份
  const clim = raw.climate[s.qid]
  let climate = null
  if (clim && clim.monthlyMeanTempC.every((x) => x != null)) {
    const months = []
    clim.monthlyMeanTempC.forEach((t, i) => {
      const p = clim.monthlyPrecipMm[i]
      if (t >= cl.minTemp && t <= cl.maxTemp && p != null && p <= cl.maxPrecipMm) months.push(i + 1)
    })
    climate = {
      monthlyMeanTempC: clim.monthlyMeanTempC,
      monthlyPrecipMm: clim.monthlyPrecipMm,
      suitableMonths: months,
      derived: true,
      rule: `月平均气温 ${cl.minTemp}–${cl.maxTemp}°C 且月降水量 ≤ ${cl.maxPrecipMm} 毫米（${cl.years[0]}–${cl.years[1]} 年逐日数据汇总）`,
      gridPoint: { lat: clim.lat, lon: clim.lon, elevation: clim.elevation },
      source: { ...SRC.openMeteo, apiUrl: clim.url, retrievedAt },
    }
  }
  // 参考费用（估算）
  let cost = null
  const pl = country?.iso3 && raw.priceLevel[country.iso3]
  if (pl && basePL) {
    const ratio = pl.value / basePL.value
    const r10 = (x) => Math.round(x / 10) * 10
    cost = {
      estimated: true,
      currency: 'CNY',
      basis: '每人每天',
      includes: '住宿、餐饮、市内交通、景点门票',
      excludes: '往返大交通、购物',
      dailyLow: r10(cm.baseLowCNY * ratio),
      dailyHigh: r10(cm.baseHighCNY * ratio),
      priceLevelRatio: +pl.value.toFixed(3),
      relativeToBase: +ratio.toFixed(2),
      level: cm.levels.find((l) => ratio <= l.max).label,
      dataYear: pl.year,
      baseYear: basePL.year,
      formula: `${cm.baseLowCNY}–${cm.baseHighCNY} 元 ×（${country.name}价格水平比 ${pl.value.toFixed(3)} ÷ 中国价格水平比 ${basePL.value.toFixed(3)}），取整到 10 元；价格水平比 = PPP 换算因子 ÷ 官方汇率（${pl.year} 年）`,
      assumption: `基准“中国每人每天 ${cm.baseLowCNY}–${cm.baseHighCNY} 元”是本站设定的估算假设，不是统计数据`,
      source: { ...SRC.worldBank, apiUrl: raw.worldBankUrl, retrievedAt },
    }
  }
  // 旅行主题（依据收录景点推导）
  const themes = []
  for (const r of THEME_RULES) {
    const ev = mine.filter((a) => a.landscapeTypes.some((t) => r.anyTerms.includes(t)))
    const heritage = r.orHeritage ? mine.filter((a) => a.worldHeritage) : []
    if (ev.length >= r.min || heritage.length) {
      themes.push({ theme: r.theme, why: r.why, evidence: [...new Set([...ev, ...heritage].map((a) => a.slug))] })
    }
  }
  const img = await buildImage(s.qid, lab.text)
  if (img?.rejected) rejectedImages.push({ qid: s.qid, name: lab.text, license: img.rejected })
  const pop = population(e)
  const voyage = summaryOf(raw.summaries[s.qid]?.voyage)
  cities.push({
    qid: s.qid,
    slug,
    group: s.group || null,
    name: lab.text,
    nameLang: lab.lang,
    nameEn: enLabel(e),
    aliases: aliases(e),
    description: e.descriptions?.['zh-cn']?.value || e.descriptions?.['zh-hans']?.value || e.descriptions?.zh?.value || null,
    country,
    continent: s.continent,
    coord: coord(e),
    population: pop,
    website: claimValues(e, 'P856')[0]?.value || null,
    summary: summaryOf(raw.summaries[s.qid]?.wiki),
    guide: voyage,
    image: img && !img.rejected ? img : null,
    climate,
    cost,
    practical: practicalOf(s.qid, country),
    themes,
    attractions: mine.map((a) => a.slug),
    sources: {
      facts: wdField(s.qid),
      continent: { name: '种子列表 seeds.json（按 Wikidata 国家所属大洲 P30 核对）', retrievedAt },
    },
  })
}

// 清理不再使用的生成图片
for (const f of await readdir(IMG_DIR)) if (!usedImages.has(f)) await unlink(path.join(IMG_DIR, f))
let imgBytes = 0
for (const f of usedImages) if (existsSync(path.join(IMG_DIR, f))) imgBytes += (await stat(path.join(IMG_DIR, f))).size

// ---------- 覆盖率 ----------
const pct = (n, d) => (d ? `${((n / d) * 100).toFixed(0)}%` : '—')
const cov = (list, fn) => {
  const n = list.filter(fn).length
  return { n, total: list.length, pct: pct(n, list.length) }
}
const coverage = {
  cities: {
    中文名称: cov(cities, (c) => c.nameLang === 'zh'),
    坐标: cov(cities, (c) => c.coord),
    国家地区: cov(cities, (c) => c.country),
    人口: cov(cities, (c) => c.population),
    官方网站: cov(cities, (c) => c.website),
    简介_任意语言: cov(cities, (c) => c.summary),
    简介_中文: cov(cities, (c) => c.summary?.lang === 'zh'),
    旅行指南摘要_Wikivoyage: cov(cities, (c) => c.guide),
    图片_许可合规: cov(cities, (c) => c.image),
    气候数据: cov(cities, (c) => c.climate),
    适宜月份_至少1个月: cov(cities, (c) => c.climate?.suitableMonths.length),
    参考费用_估算: cov(cities, (c) => c.cost),
    旅行主题_至少1个: cov(cities, (c) => c.themes.length),
    抵达方式_Wikivoyage: cov(cities, (c) => c.practical?.getIn),
    市内交通_Wikivoyage: cov(cities, (c) => c.practical?.getAround),
    住宿章节_Wikivoyage: cov(cities, (c) => c.practical?.sleep),
    住宿分档_原文分节: cov(cities, (c) => c.practical?.sleep?.tiers.length),
    住宿价格_可换算: cov(cities, (c) => c.practical?.sleep?.tiers.some((t) => t.medianCNY) || c.practical?.sleep?.untiered),
    餐饮章节_Wikivoyage: cov(cities, (c) => c.practical?.eat),
    餐饮价格_可换算: cov(cities, (c) => c.practical?.eat?.tiers.some((t) => t.medianCNY) || c.practical?.eat?.untiered),
    每日花费原文_Wikivoyage: cov(cities, (c) => c.practical?.dailyBudget.length),
    机场_Wikidata: cov(cities, (c) => c.practical?.hubs.airports.length),
    火车站_Wikidata: cov(cities, (c) => c.practical?.hubs.stations.length),
    住宿点_OSM: cov(cities, (c) => c.practical?.lodging?.items.length),
    签证入境: cov(cities, () => false),
  },
  attractions: {
    中文名称: cov(attractions, (a) => a.nameLang === 'zh'),
    坐标: cov(attractions, (a) => a.coord),
    国家地区: cov(attractions, (a) => a.country),
    所属城市目的地: cov(attractions, (a) => a.city),
    景观类型: cov(attractions, (a) => a.landscapeTypes.length),
    旅行主题: cov(attractions, (a) => a.themes.length),
    世界遗产: cov(attractions, (a) => a.worldHeritage),
    官方网站: cov(attractions, (a) => a.website),
    简介_任意语言: cov(attractions, (a) => a.summary),
    简介_中文: cov(attractions, (a) => a.summary?.lang === 'zh'),
    图片_许可合规: cov(attractions, (a) => a.image),
    开放时间与门票: cov(attractions, () => false),
  },
}
const byContinent = {}
for (const c of cities) byContinent[c.continent] = (byContinent[c.continent] || 0) + 1
const extTerms = [...new Set(LANDSCAPE_RULES.filter((r) => r.ext).map((r) => r.term))]
const landscapeCounts = {}
for (const a of attractions) for (const t of a.landscapeTypes) landscapeCounts[t] = (landscapeCounts[t] || 0) + 1

const meta = {
  retrievedAt,
  generatedAt: new Date().toISOString(),
  counts: { cities: cities.length, attractions: attractions.length, byContinent, imagesMB: +(imgBytes / 1048576).toFixed(1) },
  coverage,
  sources: SRC,
  rules: {
    selection: `每个城市以 Wikidata 坐标为中心、种子列表中的半径（${seeds.minSitelinks} 个以上维基站点链接、未标记拆除 P576）检索条目，按站点链接数从高到低，选出类型可映射到景观类型或“旅游景点”的条目，每城 ${seeds.attractionsPerCity} 个（含小组原有景点）；排除行政区、聚落、组织、高校、车站、机场、河流等。`,
    climate: climateRuleText(),
    cost: `${cm.baseLowCNY}–${cm.baseHighCNY} 元（中国基准，本站假设）× 目的地所在国价格水平比 ÷ 中国价格水平比（World Bank PPP 换算因子 PA.NUS.PPP ÷ 官方汇率 PA.NUS.FCRF，取两者都有数据的 2015 年以来最新年份；原指标 PA.NUS.PPPC.RF 已被 World Bank 归档），取整到 10 元；花费水平按相对倍数划分：${cm.levels.map((l, i) => `${i ? '≤' : '≤'}${l.max === 99 ? '以上' : l.max}：${l.label}`).join('；')}`,
    themes: THEME_RULES.map((r) => ({ theme: r.theme, why: r.why })),
    landscapeExtensions: extTerms,
    practical: PRICE_RULE,
    landscapeGroups: LANDSCAPE_GROUP,
  },
  missing: [
    '签证/入境要求（未找到可靠的开放数据源）',
    '景点开放时间与门票价格（无可靠开放来源，详情页链接官方入口）',
    '“经济 / 舒适 / 高端”每人每天总预算：没有找到许可允许再发布的开放旅行花费数据集；不以假设数字冒充。站内只提供 ① World Bank 价格水平比 × 公开公式的单一估算区间、② Wikivoyage 原文给出的住宿/餐饮分档价格（换算为人民币）',
    'OSM 住宿点价格（OpenStreetMap 不收录价格）',
  ],
  rejectedImages,
}
function climateRuleText() {
  return `月平均气温 ${cl.minTemp}–${cl.maxTemp}°C 且月降水量 ≤ ${cl.maxPrecipMm} 毫米的月份记为“适宜月份”（依据 Open-Meteo ERA5 ${cl.years[0]}–${cl.years[1]} 年逐日气温与降水汇总推导）`
}

await writeJSON(path.join(OUT, 'cities.json'), cities)
await writeJSON(path.join(OUT, 'attractions.json'), attractions)
await writeJSON(path.join(OUT, 'meta.json'), meta)

// ---------- DATA_REPORT.md ----------
const table = (obj) =>
  ['| 字段 | 覆盖 | 比例 |', '|---|---|---|', ...Object.entries(obj).map(([k, v]) => `| ${k.replace(/_/g, '（').replace(/（(.+)$/, '（$1）')} | ${v.n} / ${v.total} | ${v.pct} |`)].join('\n')
const report = `# 数据报告（自动生成）

> 由 \`npm run data:build\` 生成于 ${meta.generatedAt.slice(0, 10)}；数据检索日期 ${retrievedAt}。请勿手工编辑，重跑脚本会覆盖。

## 数量

- 城市目的地：**${cities.length}** 个（${Object.entries(byContinent)
  .map(([k, v]) => `${k} ${v}`)
  .join('、')}）
- 景点：**${attractions.length}** 处（其中小组原有景点 ${attractions.filter((a) => a.group).length} 处；挂到城市目的地的 ${attractions.filter((a) => a.city).length} 处）
- 小组整理内容（group-authored）：5 个目的地、15 处景点，与爬取数据合并时小组内容优先显示
- 本地图片：${usedImages.size / 2} 张 × 2 个尺寸，共 ${meta.counts.imagesMB} MB（public/images/gen/）

## 城市字段覆盖率

${table(coverage.cities)}

## 景点字段覆盖率

${table(coverage.attractions)}

## 景观类型分布

${Object.entries(landscapeCounts)
  .sort((a, b) => b[1] - a[1])
  .map(([k, v]) => `- ${k}${extTerms.includes(k) ? '（扩展词条）' : ''}：${v}`)
  .join('\n')}
- 只能确定为“旅游景点”、未映射景观类型：${attractions.filter((a) => !a.landscapeTypes.length).length}

## 推导规则

- **景点收录**：${meta.rules.selection}
- **适宜月份**：${meta.rules.climate}。热带或全年炎热/多雨的城市可能没有任何月份满足规则，页面如实显示。
- **参考费用（估算）**：${meta.rules.cost}。
- **旅行主题**：${THEME_RULES.map((r) => `${r.theme}——${r.why}`).join('；')}。小组原有 5 个目的地仍使用小组素材里的主题依据。
- **景观类型扩展词条**（对标记表的扩展）：${extTerms.join('、')}。

## 实用信息（补充 1）

- Wikivoyage 条目解析：${cities.filter((c) => c.practical?.voyagePages.length).length} 个城市有 Wikivoyage 条目（中文 ${cities.filter((c) => c.practical?.voyagePages.some((p) => p.lang === 'zh')).length}、英文 ${cities.filter((c) => c.practical?.voyagePages.some((p) => p.lang === 'en')).length}）。章节映射：Get in/抵达 → 抵达方式；Get around/周游 → 市内交通；Sleep/住宿 → 住宿分档；Eat/饮食 → 餐饮分档；Buy/购物。只摘录原文句子（保留原语言），不翻译、不改写。
- **${PRICE_RULE}**
- 大城市的英文 Wikivoyage 常把具体住宿/餐饮条目放在分区子页面，主条目只有概述，因此“可换算价格”覆盖率低于“有章节”覆盖率；未覆盖的城市页面显示“未收录”。
- OSM 住宿点：城市中心半径 2500 米内 tourism=hotel / guest_house / hostel 且有名称的要素，每城最多 16 个（酒店 10、民宿 3、青旅 3 的限额后按优先级补足）。Overpass 公共实例不稳定，查询失败的城市不缓存，重跑 \`npm run data:fetch:practical\` 可增量补齐。
- 机场与火车站：Wikidata（CC0）。

## 未能获取的字段

${meta.missing.map((m) => `- ${m}`).join('\n')}
${rejectedImages.length ? `- 因许可不在 CC0 / CC BY / CC BY-SA / 公有领域范围内而未使用的图片：${rejectedImages.map((r) => `${r.name}（${r.license}）`).join('、')}` : ''}

## 来源与许可

| 来源 | 用途 | 许可 |
|---|---|---|
| Wikidata | 坐标、国家、人口、官网、别名、类型、世界遗产、图片文件名 | CC0 1.0 |
| 维基百科（中文优先，其次英文） | 城市与景点简介摘要 | CC BY-SA 4.0（署名并链接原文） |
| 维基导游 Wikivoyage | 城市旅行指南摘要 | CC BY-SA 4.0 |
| Wikimedia Commons | 图片（每张单独记录作者与许可） | CC0 / CC BY / CC BY-SA / 公有领域 |
| Open-Meteo Historical Weather API（ERA5） | 月均气温、月降水 → 适宜月份 | CC BY 4.0 |
| World Bank Open Data（PA.NUS.PPP ÷ PA.NUS.FCRF） | 价格水平比 → 花费水平、参考费用估算 | CC BY 4.0 |
| World Bank Open Data（PA.NUS.FCRF） | 官方汇率 → Wikivoyage 原文价格换算人民币 | CC BY 4.0 |
| 维基导游 Wikivoyage（章节与 listing） | 抵达方式、市内交通、住宿/餐饮分档与原文价格、购物 | CC BY-SA 4.0（署名并链接原文段落） |
| OpenStreetMap（Overpass API） | 城市中心附近住宿点名称、类型、星级、网站 | ODbL 1.0（© OpenStreetMap contributors） |
| Wikidata（P931 / P238 / 铁路车站） | 机场（IATA）与主要火车站 | CC0 1.0 |

检索日期：基础数据 ${retrievedAt}；实用信息 ${prac?.retrievedAt ?? '—'}（均为运行机器本地日期，Asia/Shanghai）。
`
await writeFile(path.join(ROOT, 'docs/DATA_REPORT.md'), report)
console.log(`城市 ${cities.length}，景点 ${attractions.length}，图片 ${meta.counts.imagesMB} MB，许可不符的图片 ${rejectedImages.length}`)
