// G4 AI 助手的离线回答：服务端 AI 未配置或不可用时使用。不调用外部模型，
// 以当前页面对象的站内资料为上下文，按问题类型做规则化摘要与问答，每条回答附来源链接（04 映射表 G4）。
import { attractionBySlug, attractions } from '../data/attractions'
import { destinationBySlug, destinations } from '../data/destinations'
import { sources } from '../data/sources'
import { areaGuide } from '../data/visits'
import { landscapePath, monthNames } from '../data/vocabulary'
import type { Attraction, Destination } from '../data/types'
import { evidenceText, recommend } from './recommend'
import { heritageText, historicalBackground, milestoneText, visitInfo } from './attractionInfo'
import { asksForSources, fieldGuide, guideTopics, heritageEntries, heritageResults, heritageSources, milestoneSources, missingCareInfo, projectSources, questionPlaces, questionSources, storySource, visitRefs } from './assistantQuery'
import type { FindConditions } from './store'

export type AssistantContext =
  | { kind: 'find'; conditions: FindConditions }
  | { kind: 'destination'; slug: string }
  | { kind: 'attraction'; slug: string }

export interface AnswerLink {
  label: string
  to?: string // 站内路由
  href?: string // 站外来源
}
export interface Answer {
  paragraphs: string[]
  links: AnswerLink[]
}

const src = (id: string): AnswerLink => ({ label: `${sources[id].org} · ${sources[id].sourceTitle}`, href: sources[id].url })
const srcs = (ids: (string | undefined | null)[]) => [...new Set(ids)].filter((x): x is string => !!x && !!sources[x]).map(src)
const months = (m: number[]) => m.map((x) => monthNames[x - 1]).join('、')

export function contextTitle(ctx: AssistantContext): string {
  if (ctx.kind === 'find') return '帮我找目的地'
  if (ctx.kind === 'destination') return `${destinationBySlug[ctx.slug]?.name ?? ''}（目的地详情）`
  return `${attractionBySlug[ctx.slug]?.name ?? ''}（景点详情）`
}

export function presetQuestions(ctx: AssistantContext): string[] {
  if (ctx.kind === 'find') return ['推荐依据是怎么得出的', '参考费用是怎么估算的', '想看自然风光可以去哪', '适宜月份怎么判断']
  if (ctx.kind === 'destination') return ['概括这个目的地', '几月去比较合适', '大概要花多少钱', '有哪些关联景点', '适合什么旅行主题', '信息来源在哪里']
  const a = attractionBySlug[ctx.slug]
  if (!a) return []
  const info = visitInfo(a)
  return ['有什么值得看', ...(info.story ? ['景点解读'] : []), ...(info.milestones ? ['历史节点'] : []),
    ...(info.heritage ? ['世界遗产关联'] : []), ...(info.directions || info.address ? ['怎么去'] : []),
    ...(info.hours ? ['开放时间'] : []), ...(info.duration ? ['游览时长'] : []), ...(info.fee ? ['门票多少钱'] : []),
    ...(info.booking ? ['预约与入场'] : []), ...(info.luggage ? ['行李与寄存'] : []),
    ...(info.mobility ? ['无障碍与亲子'] : []), '信息来源在哪里']
}

type Intent = 'summary' | 'themes' | 'transport' | 'food' | 'attractions' | 'official' | 'sources' | 'landscape' | 'destination' | 'recommend' | 'basis' | 'budget' | 'months' | 'nature' | 'missing'

function detect(q: string): Intent | null {
  if (asksForSources(q)) return 'sources'
  const rules: [Intent, RegExp][] = [
    ['budget', /预算|花费|费用|多少钱|价格|票价|门票价|花多少|贵不贵|便宜|消费水平/],
    ['months', /天气|气候|季节|几月|月份|什么时候去|何时去|气温|下雨|降水/],
    ['missing', /签证|入境|海关|安全|汇率|货币|住宿|酒店|语言/],
    ['official', /官方|官网|入口|预约|购票|买票|开放|几点|营业/],
    ['nature', /自然|风光|山|瀑布|湖|峡谷|户外|徒步/],
    ['basis', /依据|理由|怎么算|为什么推荐|怎么得出|怎么判断/],
    ['recommend', /推荐|去哪|适合我|候选/],
    ['landscape', /景观类型|什么类型|哪种景观|分类/],
    ['themes', /主题|适合什么|适合哪/],
    ['transport', /交通|地铁|公交|出行|换乘|怎么去|轮渡|电车/],
    ['food', /美食|吃|餐|烤鸭|意面|法棍|小贩|鱼市场/],
    ['sources', /来源|出处|核实|更新/],
    ['summary', /概括|介绍|总结|简介|是什么|讲讲|概况/],
    ['destination', /属于|所属|哪个城市|哪个目的地|在哪里|位置|地址/],
    ['attractions', /景点|看什么|玩什么|好玩|值得去|去哪玩/],
  ]
  for (const [intent, re] of rules) if (re.test(q)) return intent
  return null
}

function destSummary(d: Destination): string[] {
  if (d.overview) return d.overview
  if (d.wiki) return [d.wiki.text + (d.wiki.lang === 'en' ? '（英文来源原文）' : '')]
  return [d.summary || '站内暂未收录这个目的地的简介。']
}

function destAnswer(d: Destination, intent: Intent | null): Answer {
  const detail = `/destinations/${d.slug}`
  switch (intent) {
    case 'themes':
      if (!d.themes.length) return { paragraphs: [`站内资料还不足以为${d.name}标引旅行主题。`], links: [{ label: '目的地详情', to: detail }] }
      return {
        paragraphs: [`站内为${d.name}标引的旅行主题有：${d.themes.map((t) => t.theme).join('、')}。依据如下：`, ...d.themes.map((t) => `· ${t.theme}：${evidenceText(t)}${t.sourceId ? `（${t.sourceId}）` : ''}`)],
        links: [{ label: '查看主题依据', to: `${detail}#basics` }, ...srcs([...d.themes.map((t) => t.sourceId), `${d.qid}-wd`])],
      }
    case 'transport':
      if (!d.transport) return missingAnswer(d.name, `${detail}#sources`, '交通指南')
      return { paragraphs: [`${d.transport.title}（${d.transport.id}）：`, ...d.transport.paragraphs], links: [{ label: '查看交通与住宿信息', to: `${detail}#transport` }, src(d.transport.id)] }
    case 'food':
      if (!d.food) return missingAnswer(d.name, `${detail}#sources`, '美食资料')
      return { paragraphs: [`${d.food.name}（${d.food.kind}，${d.food.id}）：`, ...d.food.paragraphs], links: [{ label: '查看美食与地方文化', to: `${detail}#food-${d.food.id}` }, src(d.food.id)] }
    case 'months': {
      const sm = d.suitableMonths
      if (!sm) return missingAnswer(d.name, `${detail}#sources`, '适宜月份')
      return {
        paragraphs: [
          sm.months.length ? `${d.name}的适宜月份：${months(sm.months)}。` : `按本站规则，${d.name}全年没有满足条件的月份。`,
          ...(sm.rule ? [`这是依据气候数据推导的：${sm.rule}。气候均值不代表某一年的实际天气。`] : []),
        ],
        links: [{ label: '查看月均温与降水', to: `${detail}#basics` }, ...srcs([d.qid && `${d.qid}-climate`])],
      }
    }
    case 'budget':
      if (!d.cost) return missingAnswer(d.name, `${detail}#sources`, '参考费用')
      return {
        paragraphs: [
          `${d.name}的参考费用（估算）：每人每天约 ${d.cost.dailyLow}–${d.cost.dailyHigh} 元，花费水平${d.cost.level}。`,
          `口径：含${d.cost.includes}，不含${d.cost.excludes}。计算方法：${d.cost.formula}。${d.cost.assumption}。`,
        ],
        links: [{ label: '查看旅行费用与预算', to: `${detail}#budget` }, ...srcs([d.qid && `${d.qid}-cost`])],
      }
    case 'attractions':
    case 'nature': {
      const list = d.attractions.map((s) => attractionBySlug[s]).filter(Boolean)
      if (!list.length) return { paragraphs: [`本站目前还没有收录位于${d.name}的景点。`], links: [{ label: '浏览全部景点', to: '/attractions' }] }
      return {
        paragraphs: [`${d.name}已关联 ${list.length} 处景点：`, ...list.map((a) => `· ${a.name}${a.landscapeTypes.length ? `（${a.landscapeTypes.join('、')}）` : ''}${a.summary ? `：${a.summary}` : ''}`)],
        links: list.map((a) => ({ label: a.name, to: `/attractions/${a.slug}` })),
      }
    }
    case 'sources':
      return {
        paragraphs: [`${d.name}页面使用了 ${d.sourceIds.length} 项资料：`, ...d.sourceIds.map((x) => `· ${x.role}：${sources[x.id]?.org ?? x.id}`)],
        links: [{ label: '查看信息来源与更新', to: `${detail}#sources` }, ...srcs(d.sourceIds.map((x) => x.id)).slice(0, 4)],
      }
    case 'missing':
      return missingAnswer(d.name, `${detail}#sources`)
    case 'official': {
      const linked = d.attractions.map((slug) => attractionBySlug[slug]).filter((a) => a?.website)
      return {
        paragraphs: [`${d.name}的景点分别安排开放和票务。输入景点名称，就可以问开放时间、预约方式和费用。`],
        links: linked.length ? linked.slice(0, 5).map((a) => ({ label: a.name, to: `/attractions/${a.slug}#official` })) : [{ label: '浏览景点', to: '/attractions' }],
      }
    }
    default:
      return {
        paragraphs: [`${d.name}（${d.country}）：`, ...destSummary(d), ...(d.themes.length ? [`站内标引的旅行主题：${d.themes.map((t) => t.theme).join('、')}。`] : [])],
        links: srcs([d.overviewId, d.qid && `${d.qid}-wiki`]),
      }
  }
}

function attrAnswer(a: Attraction, intent: Intent | null, question: string): Answer {
  const officialUrl = a.website
  const detail = `/attractions/${a.slug}`
  const info = visitInfo(a)
  const topics = guideTopics(question, a)
  if (intent === 'sources') {
    const ids = questionSources(a, question)
    return {
      paragraphs: [`${a.name}使用 ${ids.length} 项资料，以下列出${ids.length > 5 ? '其中 5 项' : '各项出处'}：`,
        ...ids.slice(0, 5).map(({ id, role }) => `· ${role}：${sources[id].org}《${sources[id].sourceTitle}》`),
        ...(a.visit ? [`官方参观资料核对日期：${a.visit.checked}。`] : [])],
      links: [{ label: '查看全部来源', to: `${detail}#sources` }, ...srcs(ids.map((x) => x.id)).slice(0, 5)],
    }
  }
  const { hours, duration, booking } = topics
  const price = topics.fee || (!topics.visit && intent === 'budget')
  const transport = topics.transport || intent === 'transport'
  const story = a.details?.story
  const reading: Answer = { paragraphs: [], links: [] }
  if (topics.heritage) {
    if (info.heritage) {
      reading.paragraphs.push(...heritageEntries(a, question).map(heritageText))
      reading.links.push({ label: '查看世界遗产关联', to: `${detail}#heritage` }, ...srcs(heritageSources(a, question)))
    } else reading.paragraphs.push('站内还没有收录这处景点与世界遗产名录的关联资料。')
  }
  if (topics.highlight && a.details) {
    reading.paragraphs.push(a.details.highlight)
    if (!topics.visit) reading.links.push({ label: '查看游览看点', to: `${detail}#guide` })
    reading.links.push(...srcs([`${a.qid}-wiki`, `${a.qid}-guide`]))
  }
  if (topics.story) {
    if (info.milestones && topics.milestones) {
      const events = topics.year == null ? info.milestones : milestoneText(a, topics.year)
      reading.paragraphs.push(events || '本站年表未收录这一年的事件。')
      reading.links.push({ label: '查看历史节点', to: `${detail}#story` }, ...srcs(milestoneSources(a)))
    }
    if (topics.background || (topics.dates && !info.milestones) || !story) {
      const background = historicalBackground(a)
      reading.paragraphs.push(background.text)
      reading.links.push({ label: '查看景点概况', to: `${detail}#overview` }, ...srcs(background.ids))
    }
    if (story && topics.storyBody) {
      reading.paragraphs.push(story.title, ...story.body.split('\n'))
      reading.links.unshift({ label: '阅读景点解读', to: `${detail}#story` }, ...srcs([storySource(a)]))
    }
  }
  if (topics.visit || price || transport || (intent === 'official' && !topics.dates && !topics.heritage)) {
    const all = !hours && !duration && !price && !booking && !transport && !topics.luggage && !topics.mobility
    const refs = visitRefs(a, question, topics).map(([org, title, href]) => ({ label: `${org} · ${title}`, href }))
    if (officialUrl && !refs.some((r) => r.href === officialUrl)) refs.push({ label: '官方入口', href: officialUrl })
    const paragraphs: string[] = []
    const links: AnswerLink[] = [{ label: '查看参观指南', to: `${detail}#guide` }]
    if (transport || (all && (info.directions || info.address))) {
      if (info.directions) paragraphs.push(`如何前往：${info.directions}`)
      if (info.address) paragraphs.push(`参考地址：${info.address}`)
      if (!paragraphs.length) paragraphs.push(`${a.name}位于${a.location}，站内还没有收录具体到达路线。`)
      links.push({ label: '地址与地图', to: `${detail}#location` }, ...srcs([`${a.qid}-station`, `${a.qid}-guide`, `${a.qid}-facts`]))
    }
    if (price || (all && info.fee)) {
      paragraphs.push(info.fee ? `参考费用：${info.fee}` : '站内尚未收录这处景点的票价。')
      if (info.fee && !/免费参观|免费入场|普通入场免费|普通参观免费|常规参观免费/.test(info.fee)) {
        if (/学生/.test(question) && !/学生|大学|本科/.test(info.fee)) paragraphs.push('未查到单独的学生票规定。')
        if (/老人|老年|长者/.test(question) && !/老人|老年|长者|退休|[5-9]\d\s*周?岁/.test(info.fee)) paragraphs.push('未查到单独的长者票规定。')
      }
    }
    if (hours || (all && info.hours)) paragraphs.push(info.hours ? `开放时间（当地时间）：${info.hours}` : '站内尚未收录这处景点的开放时间。')
    if (duration || (all && info.duration)) paragraphs.push(info.duration ? `游览时长：${info.duration}` : '站内尚未收录这处景点的游览时长。')
    if (booking || (all && info.booking)) paragraphs.push(info.booking ? `预约与入场：${info.booking}` : `站内尚未收录这处景点的预约要求。${info.inquiry ?? ''}`)
    if (topics.luggage || (info.luggage && all)) {
      paragraphs.push(info.luggage ? `行李与寄存：${info.luggage}` : '站内尚未收录这处景点的行李携带或寄存规定。')
    }
    if (topics.mobility || (info.mobility && all)) {
      const missing = missingCareInfo(a, question)
      if (missing) paragraphs.push(missing)
      paragraphs.push(info.mobility ? `无障碍与亲子：${info.mobility}` : '站内尚未收录这处景点的无障碍与亲子信息。')
    }
    if (info.fee && (price || all)) links.push({ label: '参考费用', to: `${detail}#fees` })
    if (!paragraphs.length) paragraphs.push(officialUrl ? '可在下方官方入口查询最新公告。' : '站内尚未收录这处景点的官方入口。')
    if (a.visit) paragraphs.push(`官方资料核对日期：${a.visit.checked}。出发前请确认当天公告。`)
    if (refs.length > 5) links.push({ label: '查看全部来源', to: `${detail}#sources` })
    return { paragraphs: [...reading.paragraphs, ...paragraphs], links: [...reading.links, ...links, ...refs.slice(0, 5)] }
  }
  if (reading.paragraphs.length) return reading
  if (/多高|海拔|高度/.test(question) && info.scale) {
    return { paragraphs: [`${a.name}${info.scale}`], links: srcs([`${a.qid}-facts`]) }
  }
  switch (intent) {
    case 'landscape':
    case 'themes':
      return {
        paragraphs: [
          a.landscapeTypes.length ? `景观类型：${a.landscapeTypes.map((t) => landscapePath(t).join(' › ')).join('；')}。` : '景观类型：未标注（Wikidata 类型无法对应到标记表的景观类型）。',
          a.themes.length ? `旅行主题：${a.themes.join('、')}。` : '旅行主题：未标注。',
          ...(a.themeNotes?.length ? [`主题依据：${a.themeNotes.map((t) => `${t.theme}——${t.why}`).join('；')}。`] : []),
          '景观类型说明景点的主要观赏对象，旅行主题是用户可选的兴趣偏好，两个维度分开标引。',
        ],
        links: a.landscapeTypes.length ? [{ label: '浏览同类景点', to: `/attractions?type=${encodeURIComponent(a.landscapeTypes[0])}` }] : [],
      }
    case 'destination': {
      const d = a.destination ? destinationBySlug[a.destination] : null
      return d
        ? { paragraphs: [`${a.name}位于${a.location}，所属目的地是${d.name}。`], links: [{ label: `${d.name} 目的地详情`, to: `/destinations/${d.slug}` }] }
        : { paragraphs: [`${a.name}位于${a.location}。本站暂未建设附近城市的目的地页，所以只标注国家/地区。`], links: [{ label: '浏览目的地', to: '/destinations' }] }
    }
    case 'missing':
    case 'months':
      return missingAnswer(a.name, `${detail}#sources`)
    case 'food':
      return {
        paragraphs: [`景点页没有收录美食资料。${a.destination && destinationBySlug[a.destination] ? `可以在所属目的地${destinationBySlug[a.destination].name}的详情页查看。` : ''}`],
        links: a.destination && destinationBySlug[a.destination] ? [{ label: destinationBySlug[a.destination].name, to: `/destinations/${a.destination}` }] : officialUrl ? [{ label: '官方入口', href: officialUrl }] : [],
      }
    default:
      return {
        paragraphs: [
          ...(a.details ? [a.details.highlight] : []),
          ...(intent === 'summary' || !a.details
            ? a.overview ?? [a.details?.introduction ?? a.wiki?.text ?? a.summary] : []),
        ],
        links: [{ label: '查看参观指南', to: `${detail}#guide` }, ...srcs([a.overviewId, `${a.qid}-wiki`, `${a.qid}-guide`, `${a.qid}-en`])],
      }
  }
}

function missingAnswer(name: string, to: string, what?: string): Answer {
  return {
    paragraphs: [
      `站内暂时没有${name}的${what ?? '这项资料'}。`,
    ],
    links: [{ label: '查看本页的信息来源', to }],
  }
}

function findAnswer(c: FindConditions, intent: Intent | null): Answer {
  const r = recommend(c)
  switch (intent) {
    case 'basis':
    case 'months':
      return {
        paragraphs: [
          '推荐逐条比较你填的条件：兴趣标签对应目的地的旅行主题（小组素材摘句，或依据收录景点类型推导）；出行月份对应“适宜月份”，由 Open-Meteo 气候数据按“月均温 10–26°C 且月降水 ≤120 毫米”推导。',
          '旅行预算和旅行天数对应“参考费用”（估算）。缺少资料的条件会标为“资料不足”，不会因此把目的地判为不符合。',
        ],
        links: [{ label: '关于此程：来源与更新原则', to: '/about#sources' }],
      }
    case 'budget':
    case 'missing':
      return {
        paragraphs: [
          '参考费用是估算值：以“中国每人每天 300–600 元”为本站设定的基准（含住宿、餐饮、市内交通、门票，不含往返大交通），再乘以目的地所在国相对中国的价格水平（World Bank 价格水平比：PPP 换算因子 PA.NUS.PPP ÷ 官方汇率 PA.NUS.FCRF）。',
          '旅行预算按“元/人·全程”填写，会和“每人每天估算 × 旅行天数”比较。',
        ],
        links: [{ label: '查看收录范围与方法', to: '/about#scope' }],
      }
    case 'nature': {
      const list = destinations.filter((d) => d.themes.some((t) => t.theme === '自然风光')).slice(0, 8)
      return {
        paragraphs: [`标引了“自然风光”的目的地有 ${destinations.filter((d) => d.themes.some((t) => t.theme === '自然风光')).length} 个，例如：${list.map((d) => d.name).join('、')}。`, '也可以直接按景观类型浏览自然景观类景点。'],
        links: [...list.slice(0, 4).map((d) => ({ label: d.name, to: `/destinations/${d.slug}` })), { label: '浏览自然景观', to: `/attractions?type=${encodeURIComponent('自然景观')}` }],
      }
    }
    default: {
      if (!c.themes.length && !c.month && !c.budget)
        return { paragraphs: ['你还没有设置条件。先在表单里选一两个兴趣标签，或填写出行月份和旅行预算，再点击“帮我找目的地”，我可以帮你解释结果。'], links: [] }
      if (r.noMatch)
        return {
          paragraphs: [`已收录的目的地中没有与“${c.themes.join('、')}”对应的资料。`, '可以换一个兴趣标签，或者到“浏览景点”按景观类型查找。'],
          links: [{ label: '浏览景点', to: '/attractions' }],
        }
      const top = r.candidates.slice(0, 6)
      return {
        paragraphs: [
          `按你填写的条件，有 ${r.candidates.length} 个候选目的地，排在前面的是：`,
          ...top.map((x) => `· ${x.item.name}：${x.reasons.filter((y) => y.status === 'hit').map((y) => y.label).join('、') || '无命中条件'}${x.reasons.some((y) => y.status === 'miss') ? `；未命中 ${x.reasons.filter((y) => y.status === 'miss').map((y) => y.label).join('、')}` : ''}`),
          '提交表单可以在结果页看到每个目的地的完整推荐依据。',
        ],
        links: top.map((x) => ({ label: x.item.name, to: `/destinations/${x.item.slug}` })),
      }
    }
  }
}

export function answer(ctx: AssistantContext, question: string): Answer {
  const places = questionPlaces(question)
  const { scopes, cities, remaining } = places
  const intent = detect(remaining)
  const current = ctx.kind === 'destination' ? destinationBySlug[ctx.slug] : null
  const group = fieldGuide(question, places, ctx.kind === 'attraction' ? attractionBySlug[ctx.slug] : current)
  const sights = group?.sights ?? places.sights
  const heritage = !group && heritageResults(question, places, current)
  const result: Answer = { paragraphs: scopes.map((s) => s.note), links: [] }
  if (group) {
    result.paragraphs.push(group.summary)
    if (!sights.length) return result
    result.links.push({ label: '查看全部匹配的景点', to: group.route })
  }
  if (heritage && (heritage.specific || ctx.kind !== 'attraction')) {
    const shown = heritage.results.slice(0, 6)
    result.paragraphs.push(heritage.summary, ...shown.map((g) => g.text))
    if (shown.length) result.links.push(
      { label: '查看相关景点', to: `/search?q=${encodeURIComponent(heritage.searchQuery)}` },
      ...projectSources(shown).map(({ name, url }) => ({ label: name, href: url })),
    )
    if (!scopes.some((s) => s.area) || !guideTopics(remaining).visit) return result
  }
  if (sights.length || scopes.length || cities.length) {
    const append = (name: string, reply: Answer) => {
      result.paragraphs.push(`${name}：`, ...reply.paragraphs)
      for (const link of reply.links) {
        if (result.links.some((l) => link.href ? l.href === link.href : l.to === link.to)) continue
        result.links.push(link.to && sights.length + cities.length > 1 ? { ...link, label: `${name} · ${link.label}` } : link)
      }
    }
    for (const { targets, area } of scopes) {
      if (area) {
        const visit = areaGuide(area, guideTopics(remaining))
        result.paragraphs.push(...visit.lines, `官方资料核对日期：${visit.checked}。`)
        for (const [org, title, href] of visit.refs) result.links.push({ label: `${org} · ${title}`, href })
      }
      if (area && !sights.length) for (const slug of targets) {
        const a = attractionBySlug[slug]
        if (a) result.links.push({ label: a.name, to: `/attractions/${slug}#guide` })
      }
    }
    for (const { item, question: part } of sights) append(item.name, attrAnswer(item, detect(part), part))
    if (group) return result
    for (const city of cities.slice(0, 3)) {
      const local = intent !== 'sources' && /门票|票价|预约|开馆|开放时间/.test(remaining) ? 'official' : intent
      append(city.name, destAnswer(city, local))
    }
    if (!result.links.length) result.links.push({ label: '浏览景点', to: '/attractions' })
    return result
  }
  if (ctx.kind === 'destination') {
    const d = destinationBySlug[ctx.slug]
    if (d) return destAnswer(d, intent)
  }
  if (ctx.kind === 'attraction') {
    const a = attractionBySlug[ctx.slug]
    if (a) return attrAnswer(a, intent, remaining)
  }
  if (ctx.kind === 'find') return findAnswer(ctx.conditions, intent)
  return { paragraphs: ['暂时无法回答这个问题。'], links: [] }
}

export const coverage = { destinations: destinations.length, attractions: attractions.length }
