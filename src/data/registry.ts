// 把爬取数据的图片与来源登记到 photos / sources 两张表，供详情页“信息来源”表、图片署名、AI 引用统一读取。
// 来源编号规则：{QID}-wd（Wikidata 事实）、-wiki（维基百科摘要）、-voyage（维基导游摘要）、-img（Commons 图片）、
// -climate（Open-Meteo 气候，推导适宜月份）、-cost（World Bank 价格水平，估算参考费用）。
import { genAttractions, genCities, genMeta, type GenAttraction, type GenCity } from './generated'
import { photos } from './photos'
import { sources } from './sources'
import { snapshots } from './attractionDetails'
import type { ExternalSummary, SourceItem } from './types'

const day = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : null)

function summarySource(id: string, s: ExternalSummary, contentType: string, title: string): SourceItem {
  return {
    id,
    title: `${title}${contentType}`,
    contentType,
    org: s.source.split('·')[0].trim(),
    sourceTitle: s.title,
    url: s.url,
    updated: day(s.revisionTimestamp),
    accessed: s.retrievedAt,
    license: s.license,
    licenseUrl: s.licenseUrl,
    language: s.lang === 'zh' ? '中文' : '英语',
    note: s.lang === 'en' ? '英文来源，站内保留英文原文摘要，未做翻译。' : '摘要原文，未改写。',
  }
}

function register(item: GenCity | GenAttraction, kind: 'city' | 'attraction') {
  const { qid } = item
  const name = kind === 'attraction' ? snapshots[qid]?.name ?? item.name : item.name
  sources[`${qid}-wd`] = {
    id: `${qid}-wd`,
    title: `${name}结构化数据`,
    contentType: '结构化数据',
    org: 'Wikidata',
    sourceTitle: `${item.nameEn ?? name}（${qid}）`,
    url: `https://www.wikidata.org/wiki/${qid}`,
    updated: null,
    accessed: genMeta.retrievedAt,
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    language: '多语言',
    note: kind === 'city' ? '坐标、国家/地区、人口、官方网站、别名' : '坐标、国家/地区、类型（映射为景观类型）、世界遗产、官方网站、别名',
  }
  if (item.summary) sources[`${qid}-wiki`] = summarySource(`${qid}-wiki`, item.summary, '百科摘要', name)
  if (kind === 'city' && (item as GenCity).guide) sources[`${qid}-voyage`] = summarySource(`${qid}-voyage`, (item as GenCity).guide!, '旅行指南摘要', name)
  const img = item.image
  if (img) {
    sources[`${qid}-img`] = {
      id: `${qid}-img`,
      title: `${name}图片`,
      contentType: '景观图片',
      org: 'Wikimedia Commons',
      sourceTitle: img.work,
      url: img.pageUrl,
      updated: null,
      accessed: img.retrievedAt,
      license: img.license,
      licenseUrl: img.licenseUrl ?? undefined,
      author: img.author,
      language: '无语言内容',
      note: '缩略图压缩为 webp 后本地托管。',
    }
    photos[qid] = {
      id: qid,
      src: img.src,
      thumb: img.thumb,
      alt: img.alt === item.name ? name : img.alt,
      work: img.work,
      author: img.author,
      license: img.license,
      licenseUrl: img.licenseUrl ?? '',
      pageUrl: img.pageUrl,
      width: img.width,
      height: img.height,
      thumbWidth: Math.min(640, img.width),
      srcWidth: Math.min(1120, img.width),
    }
  }
  if (kind === 'city') {
    const c = item as GenCity
    if (c.climate)
      sources[`${qid}-climate`] = {
        id: `${qid}-climate`,
        title: `${name}气候数据`,
        contentType: '气候数据（推导适宜月份）',
        org: 'Open-Meteo（ERA5 再分析）',
        sourceTitle: 'Historical Weather API',
        url: c.climate.source.apiUrl ?? c.climate.source.url,
        updated: null,
        accessed: c.climate.source.retrievedAt,
        license: c.climate.source.license,
        licenseUrl: c.climate.source.licenseUrl,
        language: '无语言内容',
        note: `依据规则推导：${c.climate.rule}`,
      }
    if (c.cost)
      sources[`${qid}-cost`] = {
        id: `${qid}-cost`,
        title: `${c.country?.name ?? ''}价格水平`,
        contentType: '价格水平（估算参考费用）',
        org: 'World Bank Open Data',
        sourceTitle: `PA.NUS.PPP ÷ PA.NUS.FCRF（${c.cost.dataYear} 年）`,
        url: c.cost.source.url,
        updated: String(c.cost.dataYear),
        accessed: c.cost.source.retrievedAt,
        license: c.cost.source.license,
        licenseUrl: c.cost.source.licenseUrl,
        language: '英语',
        note: `估算：${c.cost.formula}。${c.cost.assumption}。`,
      }
    const p = c.practical
    if (p) {
      for (const pg of p.voyagePages)
        sources[`${qid}-wv-${pg.lang}`] = {
          id: `${qid}-wv-${pg.lang}`,
          title: `${name}旅行指南章节`,
          contentType: '交通与住宿信息',
          org: '维基导游 Wikivoyage',
          sourceTitle: `${pg.lang === 'zh' ? '中文' : '英文'}条目《${pg.title}》（抵达 / 周游 / 住宿 / 饮食）`,
          url: pg.url,
          updated: null,
          accessed: pg.retrievedAt,
          license: pg.license,
          licenseUrl: pg.licenseUrl,
          language: pg.lang === 'zh' ? '中文' : '英语',
          note: pg.lang === 'en' ? '英文来源，摘录保留英文原文，未做翻译；价格保留原币种。' : '摘录原文，价格保留原币种。',
        }
      if (p.fx)
        sources[`${qid}-fx`] = {
          id: `${qid}-fx`,
          title: `${c.country?.name ?? ''}官方汇率`,
          contentType: '汇率（换算原文价格）',
          org: 'World Bank Open Data',
          sourceTitle: 'PA.NUS.FCRF Official exchange rate',
          url: p.fx.source.url,
          updated: null,
          accessed: p.fx.source.retrievedAt,
          license: p.fx.source.license,
          licenseUrl: p.fx.source.licenseUrl,
          language: '英语',
          note: `${p.fx.note}。${p.priceRule}`,
        }
      if (p.hubs.airports.length || p.hubs.stations.length)
        sources[`${qid}-hubs`] = {
          id: `${qid}-hubs`,
          title: `${name}机场与火车站`,
          contentType: '交通枢纽',
          org: 'Wikidata',
          sourceTitle: [...p.hubs.airports, ...p.hubs.stations].map((h) => h.qid).join('、'),
          url: (p.hubs.airports[0] ?? p.hubs.stations[0]).url,
          updated: null,
          accessed: p.hubs.source.retrievedAt,
          license: p.hubs.source.license,
          licenseUrl: p.hubs.source.licenseUrl,
          language: '多语言',
          note: p.hubs.source.note,
        }
      if (p.lodging)
        sources[`${qid}-osm`] = {
          id: `${qid}-osm`,
          title: `${name}住宿点`,
          contentType: '住宿点（地图数据）',
          org: 'OpenStreetMap contributors',
          sourceTitle: `城市中心 ${p.lodging.radiusM} 米内 tourism=hotel/guest_house/hostel`,
          url: 'https://www.openstreetmap.org/copyright',
          updated: p.lodging.osmBase ? p.lodging.osmBase.slice(0, 10) : null,
          accessed: p.lodging.source.retrievedAt,
          license: 'ODbL 1.0',
          licenseUrl: p.lodging.source.licenseUrl,
          language: '多语言',
          note: p.lodging.note,
        }
    }
  }
}

for (const c of genCities) register(c, 'city')
for (const a of genAttractions) register(a, 'attraction')

export const registered = true
