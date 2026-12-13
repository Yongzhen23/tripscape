// 对现有景点增量采集，不需重跑种子选择、图片或地图。正文先进入本地候选库，
// 复核后再发布；维基导游的价格、开放时间不导入，避免套用同名场所或过期票种。
import path from 'node:path'
import { stat } from 'node:fs/promises'
import { ROOT, CACHE_DIR, cachedFetch, cachePath, chunk, log, pool, readJSON, writeJSON } from './lib.mjs'
import { claimValues } from './claims.mjs'
import { clean, parseTemplates } from './wikivoyage.mjs'
import { areaRoutes, bilingualHistory, historyEditions, milestoneReviews, milestones, stationRoutes } from './attraction-notes.mjs'
import { stories } from './attraction-stories.mjs'
import { fetchOfficialHistory, officialHistory } from './official-history.mjs'
import { fetchHeritage } from './heritage.mjs'

const generated = path.join(ROOT, 'src/data/generated')
const places = await readJSON(path.join(generated, 'attractions.json'))
const cities = await readJSON(path.join(generated, 'cities.json'))
const records = Object.fromEntries(places.map((p) => [p.qid, { guides: [] }]))

async function api(host, params) {
  const url = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params })
  const data = await cachedFetch(url)
  // 命中缓存不能把重跑日期当作新检索日期。
  const { mtime } = await stat(cachePath(url))
  const accessed = mtime.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
  return { data, accessed }
}

const revision = (page, accessed) => {
  const { revid, timestamp } = page.revisions[0]
  return { title: page.title, revision: revid, updated: timestamp.slice(0, 10), accessed }
}

async function encyclopedia(lang, titles) {
  for (const batch of chunk(titles, 18)) {
    const { data, accessed } = await api(`${lang}.wikipedia.org`, {
      action: 'query', redirects: 1, prop: 'extracts|pageprops|revisions', ppprop: 'wikibase_item',
      rvprop: 'ids|timestamp', explaintext: 1, exintro: 1, exlimit: 'max', titles: batch.join('|'),
      ...(lang === 'zh' ? { variant: 'zh-hans' } : {}),
    })
    for (const p of data.query.pages) {
      const record = records[p.pageprops?.wikibase_item]
      if (record && p.extract?.trim()) record[lang] = { ...revision(p, accessed), text: p.extract.trim() }
    }
  }
}

log(`按 QID 核对 ${places.length} 处景点的百科导言、地址与建筑信息`)
const english = []
await Promise.all([
  encyclopedia('zh', places.filter((p) => p.summary?.lang === 'zh').map((p) => p.summary.title)),
  pool(chunk(places, 20), async (batch) => {
    const { data, accessed } = await api('www.wikidata.org', {
      action: 'wbgetentities', ids: batch.map((p) => p.qid).join('|'), props: 'claims|sitelinks|info',
      sitefilter: 'enwiki|zhwikivoyage|enwikivoyage',
    })
    for (const [id, e] of Object.entries(data.entities)) {
      if (e.missing) continue
      const claims = {}
      for (const prop of ['P6375', 'P1619', 'P571', 'P2044', 'P2048']) {
        const current = claimValues(e, prop).filter((c) => !c.qualifiers.P582)
        if (current.length) claims[prop] = current
      }
      records[id].wd = { revision: e.lastrevid, updated: e.modified.slice(0, 10), accessed, claims }
      if (e.sitelinks?.enwiki) english.push(e.sitelinks.enwiki.title)
      records[id].voyage = Object.values(e.sitelinks || {}).filter((x) => x.site.endsWith('wikivoyage'))
    }
  }, 1),
])
await encyclopedia('en', english)
const missing = places.filter((p) => !records[p.qid].zh && !records[p.qid].en)
if (missing.length) throw new Error(`没有匹配百科页面：${missing.map((p) => p.qid).join('、')}`)

// extracts 的非导言模式每次只取一篇，正文留在本地供逐条复核。
async function fullArticle(title, qid, lang = 'en') {
  const { data, accessed } = await api(`${lang}.wikipedia.org`, {
    action: 'query', prop: 'extracts|pageprops|revisions', ppprop: 'wikibase_item',
    rvprop: 'ids|timestamp', explaintext: 1, titles: title,
    ...(lang === 'zh' ? { variant: 'zh-hans' } : {}),
  })
  const page = data.query.pages[0]
  if (page.pageprops?.wikibase_item !== qid || page.title !== title || !page.extract?.trim()) throw new Error(`百科正文不匹配：${qid} ${title}`)
  const article = { ...revision(page, accessed), qid, lang, text: page.extract }
  // 批量导言可能早于后来选读的正文。单独重取这一篇导言，仍须在构建时核对两个修订号。
  const lead = records[qid]?.[lang]
  if (lead && lead.revision !== article.revision) await encyclopedia(lang, [title])
  return article
}

// --all-articles 供编辑选题；已选编的条目固定使用原选语种。
const articles = process.argv.includes('--all-articles') ? Object.keys(records) : Object.keys(stories)
for (const qid of articles) {
  const record = records[qid]
  const lang = stories[qid] ? stories[qid][3] ?? 'en' : record.en ? 'en' : 'zh'
  if (!record?.[lang]) throw new Error(`未找到景点解读对应的 ${lang} 条目：${qid}`)
  record.article = await fullArticle(record[lang].title, qid, lang)
}

// 解读、历史节点可能使用不同语种的正文，保留各自的版本和原文锚点。
for (const [qid, { lang }] of Object.entries(milestoneReviews)) {
  const record = records[qid]
  if (lang && lang !== record.article?.lang) record.historyArticle = await fullArticle(record[lang].title, qid, lang)
}
const reviewHistory = process.argv.includes('--review-history')
for (const [qid, record] of Object.entries(records)) {
  if (!bilingualHistory[qid] && !(reviewHistory && !milestones[qid] && !officialHistory[qid])) continue
  const [lang, title] = historyEditions[qid] ?? ['zh', record.zh?.title]
  if (title && record.article?.lang === 'en') record.historyArticle = await fullArticle(title, qid, lang)
}

for (const [stationId, title, destinations] of stationRoutes) {
  const { text, qid: stationQid, ...source } = await fullArticle(title, stationId)
  for (const [qid, [anchor]] of Object.entries(destinations)) {
    if (records[qid] && text.includes(anchor)) records[qid].station = { ...source, stationId: stationQid, anchor }
  }
}

// 大城市的景点模板主要在分区页。只请求城市条目、关联景点专页和收录景点所在的分区。
const districts = {
  zh: [
    '北京/东城', '北京/海淀', '北京/怀柔', '上海/浦东', '上海/黄浦', '香港/中西區', '香港/油尖旺區',
    '新加坡/濱海灣', '京都/東山', '京都/洛北', '曼谷/拉达那哥欣', '罗马/古罗马', '罗马/梵蒂冈',
    '巴黎/第一区', '巴黎/第四区', '巴黎/第七区', '巴黎/第八区', '伦敦/威斯敏斯特', '悉尼/市中心',
  ],
  en: [
    'Beijing/Central Dongcheng', 'Beijing/Chongwen', 'Beijing/Haidian', 'Shanghai/Pudong', 'Shanghai/Huangpu',
    'Hong Kong/Central', 'Hong Kong/Kowloon', 'Tokyo/Sumida', 'Tokyo/Minato', 'Tokyo/Ueno', 'Tokyo/Shinjuku',
    'Tokyo/Nihonbashi', 'Kyoto/North', 'Kyoto/Higashiyama', 'Kyoto/South', 'Kyoto/Central', 'Seoul/Jongno',
    'Seoul/Jung', 'Seoul/Yongsan', 'Singapore/Marina Bay', 'Singapore/Orchard', 'Singapore/North and West',
    'Bangkok/Rattanakosin', 'Bangkok/Thonburi', 'Bangkok/Dusit', 'Angkor Archaeological Park',
    'Kuala Lumpur/Golden Triangle', 'Kuala Lumpur/Central', 'Agra/City and Fort', 'Delhi/Central', 'Delhi/Old Delhi',
    'Delhi/South East Delhi', 'Delhi/South Delhi', 'Kathmandu/Central', 'Kathmandu/West', 'Dubai/Jumeirah',
    'Istanbul/Historical Peninsula', 'Istanbul/Galata', 'Rome/Colosseo', 'Rome/Vatican', 'Rome/Old Rome',
    'Rome/Modern Centre', 'Paris/1st arrondissement', 'Paris/4th arrondissement', 'Paris/7th arrondissement',
    'Paris/8th arrondissement', 'Versailles', 'London/Westminster', 'London/Bloomsbury', 'London/City of London',
    'Barcelona/Eixample', 'Barcelona/Ciutat Vella', 'Barcelona/Gràcia', 'Amsterdam/South', 'Amsterdam/Canal District',
    'Prague/Castle and Lesser Town', 'Prague/Old Town and Josefov', 'Prague/New Town and Vysehrad',
    'Vienna/Innere Stadt', 'Vienna/Landstraße', 'Berlin/Mitte', 'Berlin/City West', 'Venice/San Marco',
    'Lisbon/Belém', 'Edinburgh/Old Town', 'Edinburgh/New Town', 'Cairo/Giza', 'Cairo/Midan Tahrir',
    'Luxor/West Bank', 'Manhattan/Financial District', 'Manhattan/Midtown', 'Manhattan/Upper East Side',
    'San Francisco/Golden Gate', 'San Francisco/Financial District', 'San Francisco/SoMa', 'San Francisco/Nob Hill-Russian Hill',
    'Los Angeles/Hollywood', 'Los Angeles/Downtown', 'Los Angeles/West', 'Vancouver/City Centre', 'Vancouver/West End',
    'Toronto/Entertainment and Financial Districts', 'Toronto/Yorkville and the Annex', 'Toronto/Kensington-Chinatown',
    'Mexico City/Centro', 'Mexico City/Chapultepec', 'Teotihuacan', 'Rio de Janeiro/Zona Sul', 'Buenos Aires/Centro',
    'Santiago/Central', 'Santiago/Sanhattan and East', 'Sydney/City Centre', 'Sydney/The Rocks',
    'Melbourne/City Centre', 'Melbourne/Carlton', 'Melbourne/Southbank', 'Auckland/Central',
    'Lisbon/Alfama', 'Lisbon/Parque das Nações', 'Toronto/Yonge-Dundas', 'Hong Kong/Lantau',
    'Hong Kong/Eastern District', 'Lima/Callao', 'Lima/Central Lima', 'Buenos Aires/Puerto Madero',
    'Las Vegas/The Strip', 'Venice/Castello', 'Los Angeles/Westwood', 'Cape Town/City Bowl',
    'Delhi/South East', 'Delhi/South', 'Agra', 'Seoul/Gangnam-Seocho', 'Beijing/Xicheng',
    'London/South Bank', 'London/Mayfair-Marylebone', 'Paris/5th arrondissement',
  ],
}

async function voyage(lang) {
  const pages = cities.flatMap((c) => c.practical?.voyagePages ?? []).filter((pg) => pg.lang === lang)
  const direct = Object.values(records).flatMap((r) => r.voyage || []).filter((p) => p.site === lang + 'wikivoyage')
  const titles = new Set([...pages, ...direct].map((p) => p.title).concat(districts[lang]))
  if (lang === 'en') for (const [article] of Object.values(areaRoutes)) titles.add(article)
  log(`解析 ${titles.size} 篇维基导游候选页面（${lang}）`)
  const seen = new Set()
  for (const batch of chunk([...titles], 10)) {
    const { data, accessed } = await api(`${lang}.wikivoyage.org`, {
      action: 'query', redirects: 1, prop: 'revisions|pageprops', ppprop: 'wikibase_item',
      rvslots: 'main', rvprop: 'ids|timestamp|content', titles: batch.join('|'),
    })
    for (const page of data.query.pages) {
      if (!page.revisions || seen.has(page.pageid)) continue
      seen.add(page.pageid)
      const source = { lang, ...revision(page, accessed) }
      const text = page.revisions[0].slots.main.content.replace(/<!--[\s\S]*?-->/g, '')
      if (lang === 'en') for (const [qid, [article, anchor]] of Object.entries(areaRoutes)) {
        if (article === page.title && records[qid] && text.includes(anchor)) records[qid].routeSource = { ...source, anchor }
      }
      const directRecord = records[page.pageprops?.wikibase_item]
      if (directRecord) {
        const sections = text.split(/^==(?!=)([^=\n]+)==\s*$/m)
        const start = sections.findIndex((s, i) => i % 2 && /^(?:Get in|抵[达達]|交通|到[达達]|前往)$/i.test(s.trim()))
        directRecord.guides.push({
          ...source, intro: clean(sections[0]).slice(0, 650),
          directions: start < 0 ? '' : clean(sections[start + 1]).slice(0, 3000),
        })
      }
      for (const { name, params: p } of parseTemplates(text)) {
        const type = name === 'listing' || name === 'vcard' ? p.type?.toLowerCase() : name
        if (!['see', 'do'].includes(type) || !/^Q\d+$/.test(p.wikidata) || !records[p.wikidata]) continue
        const info = { ...source, name: clean(p.name), address: clean(p.address), directions: p.directions, content: clean(p.content), checked: p.lastedit }
        records[p.wikidata].guides.push(info)
      }
    }
  }
  log(`读取到 ${seen.size} 篇不重复的维基导游页面（${lang}）`)
}
await pool(['zh', 'en'], voyage)
log(`读取 ${await fetchOfficialHistory()} 个机构页面核对历史节点。`)
log(`读取世界遗产中心名录，另查阅 ${await fetchHeritage()} 个项目详情页。`)
await writeJSON(path.join(CACHE_DIR, 'attraction-sources.json'), records)
const all = Object.values(records)
const count = (key) => all.filter((r) => r[key]).length
log(`百科：中文 ${count('zh')} 篇、英文 ${count('en')} 篇；Wikidata ${count('wd')} 处。`)
log(`读取 ${count('article')} 篇景点百科正文，另读 ${count('historyArticle')} 篇其他语种正文核对历史节点。`)
log(`核对 ${stationRoutes.length} 篇车站百科正文，${count('station')} 处匹配出口或换乘路线。`)
log(`${all.filter((r) => r.guides.length || r.routeSource).length} 处有导游候选，其中 ${count('routeSource')} 处匹配街区路线。请核对后再发布。`)
