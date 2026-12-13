import data from './generated/attraction-details.json'
import { sources } from './sources'
import { sourceLanguages } from './vocabulary'
import type { Attraction, AttractionDetails, ExternalSummary, SourceItem, Visit } from './types'

interface Revision {
  title: string
  revision: number
  updated: string
  accessed: string
}
type Article = Revision & { lang: 'zh' | 'en' }
interface Snapshot extends AttractionDetails {
  name?: string
  wiki: Article & { text: string }
  en?: Revision
  guide?: Article
  station?: Revision
  wd?: Omit<Revision, 'title'> & { address?: boolean }
}

export const snapshots: Record<string, Snapshot> = data as Record<string, Snapshot>

// 同一 URL 可以同时是原稿、名录和参观资料的来源。保留原编号与原题名，补充本次查阅的用途。
function addSource(ids: Attraction['sourceIds'], role: string, item: SourceItem) {
  const existing = ids.find(({ id }) => sources[id]?.url === item.url)
  if (existing) {
    existing.role += `、${role}`
    const original = sources[existing.id]
    const sourceTitle = item.sourceTitle.startsWith(original.sourceTitle) ? item.sourceTitle : `${original.sourceTitle} · ${item.sourceTitle}`
    sources[existing.id] = { ...original, sourceTitle, accessed: item.accessed, updated: item.updated ?? original.updated }
    return
  }
  sources[item.id] = item
  ids.push({ id: item.id, role })
}

// 固定到采集版本，保留贡献者署名链。与城市页共用的来源表按 QID 登记。
function wikiSource<L extends keyof typeof sourceLanguages>(id: string, pg: Revision & { lang: L }, guide = false) {
  const lang = sourceLanguages[pg.lang]
  const org = `${lang}${guide ? '维基导游' : '维基百科'}贡献者`
  const url = `https://${pg.lang}.${guide ? 'wikivoyage' : 'wikipedia'}.org/w/index.php?oldid=${pg.revision}`
  const common = {
    title: pg.title, url, license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  }
  sources[id] = {
    ...common, id, org, sourceTitle: pg.title, language: lang, updated: pg.updated, accessed: pg.accessed,
    contentType: guide ? '出行资料 · 选编' : '百科资料 · 节选整理',
  }
  return { ...common, lang: pg.lang, source: `${org} ·《${pg.title}》`, revisionTimestamp: pg.updated, retrievedAt: pg.accessed }
}

export function registerDetails(qid: string, s: Snapshot, ids: Attraction['sourceIds']): ExternalSummary {
  const id = `${qid}-wiki`
  const role = s.story?.lang === s.wiki.lang ? '概况、看点与景点解读' : '景点概况与看点'
  const bilingual = s.milestoneLang === 'both'
  const usesLead = bilingual ? !s.milestoneArticle || s.wiki.lang === 'en' : s.milestoneLang === s.wiki.lang
  ids.push({ id, role: role + (usesLead ? '、历史节点' : '') })
  if (s.en) {
    wikiSource(`${qid}-en`, { ...s.en, lang: 'en' })
    const role = s.introduction ? '概况与看点补充资料' : '看点补充资料'
    ids.push({ id: `${qid}-en`, role: (s.story?.lang === 'en' ? `景点解读、${role}` : role) + (bilingual || s.milestoneLang === 'en' ? '与历史节点' : '') })
  }
  if (s.milestoneArticle) {
    const articleId = `${qid}-${s.milestoneArticle.lang}`
    wikiSource(articleId, s.milestoneArticle)
    ids.push({ id: articleId, role: '历史节点双语核对' })
  }
  if (s.guide) {
    wikiSource(`${qid}-guide`, s.guide, true)
    const role = s.directions && !s.station ? '看点与抵达方式' : '游览参考'
    ids.push({ id: `${qid}-guide`, role: s.address && !s.wd?.address ? `${role}、参考地址` : role })
  }
  if (s.station) {
    wikiSource(`${qid}-station`, { ...s.station, lang: 'en' })
    ids.push({ id: `${qid}-station`, role: '车站与步行路线' })
  }
  for (const [index, ref] of (s.milestoneRefs ?? []).entries()) {
    const id = `${qid}-history${index + 1}`
    addSource(ids, '历史节点', {
      id, org: ref.org, url: ref.url, title: ref.title, sourceTitle: ref.title,
      contentType: '机构史料', language: sourceLanguages[ref.lang], license: '依据机构资料整理事实',
      updated: ref.updated ?? null, accessed: ref.accessed,
    })
  }
  for (const entry of s.heritage ?? []) {
    const id = `${qid}-heritage${entry.id}`
    addSource(ids, '世界遗产项目、类别与列入年份', {
      id, org: '联合国教科文组织世界遗产中心', title: entry.title, sourceTitle: `${entry.title}（编号 ${entry.id}）`,
      url: `https://whc.unesco.org/en/list/${entry.id}/`, contentType: '世界遗产名录', language: '英语',
      license: '依据名录及项目资料整理事实', accessed: entry.accessed, updated: null,
    })
    const ref = entry.scope
    if (ref) addSource(ids, '世界遗产范围与组成部分', {
      id: `${id}-scope`, org: ref.org, title: ref.title, sourceTitle: `${entry.title} · ${ref.title}`, url: ref.url,
      contentType: '遗产范围', language: sourceLanguages[ref.lang],
      license: '依据机构资料整理事实', accessed: ref.accessed, updated: ref.updated ?? null,
    })
  }
  if (s.wd) {
    const wdId = `${qid}-facts`
    sources[wdId] = {
      ...sources[`${qid}-wd`], id: wdId, accessed: s.wd.accessed, updated: s.wd.updated,
      url: `https://www.wikidata.org/w/index.php?oldid=${s.wd.revision}`,
      note: s.milestoneProperty ? `主要事件的${s.milestoneYearOnly ? '年份' : '日期'}与 Wikidata ${s.milestoneProperty} 交叉核对，具体日期和事件含义据${s.milestoneLang === 'zh' ? '中文' : '英文'}百科正文整理。` : 'Wikidata P6375、P2048、P2044 中核对过的条目',
    }
    const role = [s.milestoneProperty && (s.milestoneYearOnly ? '历史年份核对' : '历史日期核对'), s.wd.address && '参考地址', s.height && '高度', s.elevation && '海拔'].filter(Boolean).join('、')
    ids.push({ id: wdId, role: role || '地标数据' })
  }
  return { ...wikiSource(id, s.wiki), text: s.wiki.text }
}

export function registerVisit(qid: string, visit: Visit, ids: Attraction['sourceIds']) {
  for (const [index, [org, title, url, updated]] of visit.refs.entries()) {
    const id = `${qid}-visit${index + 1}`
    addSource(ids, '参观信息核对', {
      id, org, title, url, accessed: visit.checked, updated: updated ?? null,
      sourceTitle: title, contentType: '官方参观信息', language: '中文整理', license: '依据官方资料整理事实',
    })
  }
}
