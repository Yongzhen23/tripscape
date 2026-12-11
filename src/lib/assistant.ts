// G4 AI 助手（演示版）：没有后端，不调用外部模型。
// 以当前页面对象的素材正文为上下文，按问题类型做规则化摘要与问答，每条回答附来源链接（04 映射表 G4）。
import { attractionBySlug, attractions } from '../data/attractions'
import { destinationBySlug, destinations } from '../data/destinations'
import { sources } from '../data/sources'
import { landscapePath } from '../data/vocabulary'
import type { Attraction, Destination } from '../data/types'
import { recommend } from './recommend'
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

const src = (id: string): AnswerLink => ({ label: `${id} · ${sources[id].org}`, href: sources[id].url })

export function contextTitle(ctx: AssistantContext): string {
  if (ctx.kind === 'find') return '帮我找目的地'
  if (ctx.kind === 'destination') return `${destinationBySlug[ctx.slug]?.name ?? ''}（目的地详情）`
  return `${attractionBySlug[ctx.slug]?.name ?? ''}（景点详情）`
}

export function presetQuestions(ctx: AssistantContext): string[] {
  if (ctx.kind === 'find') return ['按我填的兴趣标签推荐', '推荐依据是怎么得出的', '为什么旅行预算没有参与筛选', '想看自然风光可以去哪']
  if (ctx.kind === 'destination') return ['概括这个目的地', '适合什么旅行主题', '市内交通怎么安排', '有什么特色美食', '有哪些关联景点', '信息来源在哪里']
  return ['概括这个景点', '属于哪种景观类型', '开放时间和预约怎么查', '官方入口在哪', '它属于哪个目的地']
}

type Intent = 'summary' | 'themes' | 'transport' | 'food' | 'attractions' | 'official' | 'sources' | 'landscape' | 'destination' | 'recommend' | 'basis' | 'budget' | 'nature' | 'missing'

function detect(q: string): Intent | null {
  const rules: [Intent, RegExp][] = [
    ['budget', /预算|花费|费用|多少钱|价格|票价|门票价/],
    ['missing', /签证|入境|海关|安全|天气|气候|季节|几月|月份|汇率|货币|住宿|酒店|语言/],
    ['official', /官方|入口|预约|购票|买票|开放|几点|营业/],
    ['nature', /自然|风光|山|瀑布|湖|峡谷|户外|徒步/],
    ['basis', /依据|理由|怎么算|为什么推荐|怎么得出/],
    ['recommend', /推荐|去哪|适合我|候选/],
    ['landscape', /景观类型|什么类型|哪种景观|分类/],
    ['themes', /主题|适合什么|适合哪/],
    ['transport', /交通|地铁|公交|出行|换乘|怎么去|轮渡|电车/],
    ['food', /美食|吃|餐|烤鸭|意面|法棍|小贩|鱼市场/],
    ['sources', /来源|出处|核实|更新/],
    ['summary', /概括|介绍|总结|简介|是什么|讲讲|概况/],
    ['destination', /属于|所属|哪个城市|哪个目的地|在哪里|位置|地址/],
    ['attractions', /景点|看什么|玩什么/],
  ]
  for (const [intent, re] of rules) if (re.test(q)) return intent
  return null
}

function destAnswer(d: Destination, intent: Intent | null): Answer {
  switch (intent) {
    case 'themes':
      return {
        paragraphs: [
          `站内为${d.name}标引的旅行主题有：${d.themes.map((t) => t.theme).join('、')}。依据如下：`,
          ...d.themes.map((t) => `· ${t.theme}：“${t.quote}”（${t.sourceId}）`),
        ],
        links: Array.from(new Set(d.themes.map((t) => t.sourceId))).map(src),
      }
    case 'transport':
      return { paragraphs: [`${d.transport.title}（${d.transport.id}）：`, ...d.transport.paragraphs], links: [{ label: '查看交通与住宿信息', to: `/destinations/${d.slug}#transport` }, src(d.transport.id)] }
    case 'food':
      return {
        paragraphs: [`${d.food.name}（${d.food.kind}，${d.food.id}）：`, ...d.food.paragraphs],
        links: [{ label: '查看美食与地方文化', to: `/destinations/${d.slug}#food-${d.food.id}` }, src(d.food.id)],
      }
    case 'attractions':
    case 'nature': {
      const list = d.attractions.map((s) => attractionBySlug[s])
      if (!list.length)
        return {
          paragraphs: [`本站目前还没有收录位于${d.name}的景点，所以详情页不显示“景点与游览体验”模块。`, `概况素材提到的地点可以作为参考：${d.summary}`],
          links: [{ label: '浏览全部 15 个景点', to: '/attractions' }, src(d.overviewId)],
        }
      return {
        paragraphs: [`${d.name}已关联 ${list.length} 个景点：`, ...list.map((a) => `· ${a.name}（${a.landscapeTypes.join('、')}）：${a.summary}`)],
        links: list.map((a) => ({ label: a.name, to: `/attractions/${a.slug}` })),
      }
    }
    case 'sources':
      return {
        paragraphs: [
          `${d.name}页面使用了 3 项素材：${d.overviewId} 目的地概况、${d.transport.id} 交通指南、${d.food.id} ${d.food.kind}。`,
          '素材来源均未标注更新日期，因此页面的“更新时间”显示为“来源未标注”；查阅日期为 2026-11-19，不代替更新时间。',
        ],
        links: [{ label: '查看信息来源与更新', to: `/destinations/${d.slug}#sources` }, src(d.overviewId), src(d.transport.id), src(d.food.id)],
      }
    case 'budget':
    case 'missing':
      return missingAnswer(d.name, `/destinations/${d.slug}#sources`)
    case 'official':
      return {
        paragraphs: [`${d.name}是城市目的地，没有统一的官方购票入口。景点的预约和购票请在对应景点详情页的“官方入口”查看。`],
        links: d.attractions.length ? d.attractions.map((s) => ({ label: `${attractionBySlug[s].name} 官方入口`, to: `/attractions/${s}#official` })) : [{ label: '浏览景点', to: '/attractions' }],
      }
    default:
      return {
        paragraphs: [`${d.name}（${d.country}）：`, ...d.overview, `站内标引的旅行主题：${d.themes.map((t) => t.theme).join('、')}。`],
        links: [src(d.overviewId)],
      }
  }
}

function attrAnswer(a: Attraction, intent: Intent | null): Answer {
  const official = sources[a.officialId]
  switch (intent) {
    case 'landscape':
    case 'themes':
      return {
        paragraphs: [
          `景观类型：${a.landscapeTypes.map((t) => landscapePath(t).join(' › ')).join('；')}。`,
          `旅行主题：${a.themes.join('、')}。`,
          '景观类型说明景点的主要观赏对象，旅行主题是用户可选的兴趣偏好，两个维度分开标引。',
        ],
        links: [{ label: `浏览同类景点`, to: `/attractions?type=${encodeURIComponent(a.landscapeTypes[0])}` }],
      }
    case 'official':
    case 'budget':
      return {
        paragraphs: [
          '本站没有收录具体的开放时间和票价数字，这类信息容易变化，请以官方页面为准。',
          a.guide.booking,
          ...(a.guide.feeNote ? [a.guide.feeNote] : []),
          '本站不提供预订交易。',
        ],
        links: [{ label: `${official.org} · ${official.sourceTitle}`, href: official.url }, { label: '查看参观指南', to: `/attractions/${a.slug}#guide` }],
      }
    case 'destination': {
      const d = a.destination ? destinationBySlug[a.destination] : null
      return d
        ? { paragraphs: [`${a.name}位于${a.location}，所属目的地是${d.name}。`], links: [{ label: `${d.name} 目的地详情`, to: `/destinations/${d.slug}` }] }
        : { paragraphs: [`${a.name}位于${a.location}。本站暂未建设该地的目的地页，所以只标注国家/地区。`], links: [{ label: '浏览目的地', to: '/destinations' }] }
    }
    case 'sources':
      return {
        paragraphs: [`本页使用 3 项素材：${a.overviewId} 景点概况、${a.photoId} 景观图片、${a.officialId} 官方入口。`, '素材来源均未标注更新日期，页面显示“来源未标注”。'],
        links: [src(a.overviewId), src(a.photoId), src(a.officialId)],
      }
    case 'missing':
      return missingAnswer(a.name, `/attractions/${a.slug}#official`)
    case 'food':
    case 'transport':
      return {
        paragraphs: [`景点页没有收录${intent === 'food' ? '美食' : '交通'}资料。${a.destination ? `可以在所属目的地${destinationBySlug[a.destination].name}的详情页查看。` : '官方入口页面一般会说明抵达方式。'}`],
        links: a.destination ? [{ label: destinationBySlug[a.destination].name, to: `/destinations/${a.destination}` }] : [{ label: '官方入口', href: official.url }],
      }
    default:
      return { paragraphs: [`${a.name}（${a.location}）：`, ...a.overview], links: [src(a.overviewId)] }
  }
}

function missingAnswer(name: string, to: string): Answer {
  return {
    paragraphs: [
      `站内关于${name}的素材没有包含这项信息（如适宜月份、参考费用、住宿、签证、天气、安全提醒等），所以页面上隐藏了相应模块，我也不会编造答案。`,
      '这类信息变化较快，建议直接查阅官方来源。',
    ],
    links: [{ label: '查看本页的信息来源', to }],
  }
}

function findAnswer(c: FindConditions, intent: Intent | null): Answer {
  const r = recommend(c)
  switch (intent) {
    case 'basis':
      return {
        paragraphs: [
          '推荐只使用素材里有数据的字段：你选的兴趣标签与目的地的旅行主题逐条比对，每个命中都附有素材原文作为依据。',
          '出行月份对应目的地的“适宜月份”，旅行预算和旅行天数对应“参考费用”。这两类资料目前都未收录，所以暂不参与筛选，也不会因此把目的地判为不符合。',
        ],
        links: [{ label: '关于此程：来源与更新原则', to: '/about#sources' }],
      }
    case 'budget':
    case 'missing':
      return {
        paragraphs: ['五个目的地的素材都没有参考费用和适宜月份的数据。为了不编造数字，旅行预算、旅行天数和出行月份会在结果页回显，但暂不参与筛选。'],
        links: [{ label: '查看已收录的素材范围', to: '/about#scope' }],
      }
    case 'nature':
      return {
        paragraphs: [
          '目的地里，悉尼的概况素材提到海岸线和邦迪海滩，标引了“自然风光”。',
          '如果更想看自然景观，可以直接浏览景点：黄山风景区、九寨沟、大峡谷国家公园、伊瓜苏国家公园（阿根廷）和开普敦桌山都属于自然景观。',
        ],
        links: [{ label: '悉尼', to: '/destinations/sydney' }, { label: '浏览自然景观', to: `/attractions?type=${encodeURIComponent('自然景观')}` }],
      }
    default: {
      if (!c.themes.length)
        return {
          paragraphs: ['你还没有选择兴趣标签。先在左侧表单勾选一两个旅行主题（如“历史文化”“美食”），再点击“帮我找目的地”，我可以帮你解释结果。'],
          links: [],
        }
      if (r.noMatch)
        return {
          paragraphs: [`已收录的目的地中没有与“${c.themes.join('、')}”对应的素材。`, '可以换一个兴趣标签，或者到“浏览景点”按景观类型查找。'],
          links: [{ label: '浏览景点', to: '/attractions' }],
        }
      return {
        paragraphs: [
          `按你选择的兴趣标签“${c.themes.join('、')}”，有 ${r.candidates.length} 个目的地命中：`,
          ...r.candidates.map((x) => `· ${x.item.name}：命中 ${x.matched.join('、')}${x.missed.length ? `；未命中 ${x.missed.join('、')}` : ''}`),
          '表单仍是推荐的主要方式，提交表单可以看到每个目的地的推荐依据。',
        ],
        links: r.candidates.map((x) => ({ label: x.item.name, to: `/destinations/${x.item.slug}` })),
      }
    }
  }
}

export function answer(ctx: AssistantContext, question: string): Answer {
  const intent = detect(question)
  if (ctx.kind === 'destination') {
    const d = destinationBySlug[ctx.slug]
    if (d) return destAnswer(d, intent)
  }
  if (ctx.kind === 'attraction') {
    const a = attractionBySlug[ctx.slug]
    if (a) return attrAnswer(a, intent)
  }
  if (ctx.kind === 'find') return findAnswer(ctx.conditions, intent)
  return { paragraphs: ['暂时无法回答这个问题。'], links: [] }
}

export const coverage = { destinations: destinations.length, attractions: attractions.length }
