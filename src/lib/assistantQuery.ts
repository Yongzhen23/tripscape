import { attractionBySlug, attractions, continentOf } from '../data/attractions'
import { continents, destinations } from '../data/destinations'
import { genCities } from '../data/generated'
import { sources } from '../data/sources'
import type { Attraction, Destination, Heritage } from '../data/types'
import { heritageText, historicalBackground, milestoneText, visitFields, visitInfo } from './attractionInfo'
import { matchPlaces, normalizeName } from './attractionNames'

/** “信息来源在哪里”询问出处，不能把“在哪里”当成问路。 */
export const asksForSources = (text: string) => /来源|出处|参考资料|资料来自|数据来自|核对日期|核对时间|核实|更新/.test(text)
const heritageTerms = /世界遗产|文化遗产|自然遗产|双重遗产|双遗产|世遗|申遗|教科文组织|遗产名录|列入名录|unesco|world heritage/i
const asksHeritage = (text: string) => heritageTerms.test(text) || /北京中轴线|高迪的?(?:建筑)?作品|丝绸之路|列入(?!全国重点文物)|入选名录|入遗/.test(text)
const capacity = /限流|名额|限额|人数上限|限多少人|多少人(?:能|可以)进/
const strollerTerms = /婴儿(?:手?推)?车|儿童推车|童车/
const careRoom = /母婴室|育婴室|哺乳室|喂奶室|婴儿护理室|哺乳空间/
const feeding = /哺乳|喂奶/
const changing = /换纸?尿(?:片|布|裤)(?:台|设施|区)?|尿(?:片|布)台/
const careTerms = new RegExp([careRoom, feeding, changing, /家长室|婴儿护理|婴儿背带|腰凳/].map((r) => r.source).join('|'))
const accessible = new RegExp(`${strollerTerms.source}|${careTerms.source}|无障碍|无台阶|轮椅|行动不便|亲子设施|助行器|手杖|爬楼设备|坡道|电瓶车`)
const accompaniment = /陪同|监护人|独自入|单独入|独自去|自己去|大人带|成人带/
const loanTerms = /借用?|租用?|提供|预留|押金/
const tourTerms = /导览|讲解|导游/
const luggageTerms = /行李|寄存|存包|存放包|代存|储物柜|置物柜|衣帽间|背包|手提包|大包|包袋|拉杆箱|登机箱|旅行箱|箱包|带包|带箱子|取包|雨伞|遮阳伞|自拍杆|三脚架/

// 在景点名或本页上下文后直接输入解读中的细节，如“斗兽场的遮阳篷”。
function matchesStory(text: string, a?: Attraction) {
  const story = a?.details?.story
  if (!story) return false
  const term = text.replace(/^(?:(?:请问|介绍一下|说说|讲讲|关于|的)\s*)+|[呢吗？?。！!]+$/g, '').trim()
  return term.length >= 2 && /\p{Script=Han}|[a-z]{4}/u.test(term) &&
    normalizeName(`${story.title}\n${story.body}`).includes(term)
}

// 只有明确问事件才用年份限定年表。保留“2027年门票”“2027年开放时间”等参观问法。
function eventYear(text: string) {
  const years = [...text.matchAll(/(?<!\d)(公元前|公元|前)?\s*(\d{1,4})\s*年/g)]
  if (years.length !== 1) return
  const [, era, digits] = years[0]
  if (!era && digits.length < 3 && !/发生|年表|历史节点|^\s*\d+年[呢吗？?]?$/.test(text)) return
  return Number(digits) * (era?.endsWith('前') ? -1 : 1)
}

// 同一句可问多个字段。先去掉景点名，再判断“酒店”“山”“门”等词是否真是问题的一部分。
export function guideTopics(text: string, a?: Attraction) {
  const sources = asksForSources(text)
  const heritage = asksHeritage(text)
  const construction = /建于|建立|建成|建造|修建|兴建|始建|重建|建的|建了|修了|历时|开工|动工|奠基|竣工|完工|建好|创立|成立|设立|建馆|创建|哪个朝代/.test(text)
  const historicalEvent = /出土|被发现|发现的|发掘|开挖|改名|更名|改称|改为博物馆|列入全国重点文物|历史节点|大事记|年表|时间线|发生|发现了什么|什么大事|落成|启用|封顶|揭幕|开幕|首演|开业|开通典礼|通车|奉献典礼|重开典礼|试运行|开馆仪式|正式开[馆放]/.test(text)
  const firstOpening = /(?:首次|最初|第一次|首度).{0,6}开[放馆]|(?:何时|什么时候|哪天|哪一?日).{0,6}(?:重新开[放馆]|重开|[向对]公众开放)|(?:重新开[放馆]|重开|[向对]公众开放).{0,4}(?:何时|什么时候|哪天)/.test(text)
  const year = (historicalEvent || construction || firstOpening || /历史事件|^(?:公元前?|前)?\s*\d{1,4}\s*年[呢吗？?]?$/.test(text)) ? eventYear(text) : undefined
  const dates = year != null || construction || historicalEvent || firstOpening || (!heritage && /哪一?年|几几年/.test(text))
  const background = year == null && (construction || /历史(?!节点|年表|事件|时间线)|背景|来历|由来/.test(text))
  const milestones = dates || text.includes('历史')
  const hours = (!dates && /开放|开馆|哪天|重开|营业/.test(text)) || /闭馆|闭园|几点|关门|开门|营业时间|关馆|最晚|最迟|折返|检查点|登山规定|时段|时间表|入[场馆园]时间|休馆|休息日|能进吗|开不开|开吗|关吗|开着|开到|关到|停运|末班|首班|最早|夜场|夜游|小火车|周[一二三四五六日天末]|星期[一二三四五六日天]|(?:今天|明天|后天|现在|日常|每日|每天|平时|节假日|\d+月\d+[号日]).{0,6}(?:开|关|去|进|营业)|[、和及，]\s*开放时间/.test(text)
  // 婴儿车、轮椅等规定可能出现在寄存、入口或预约信息中。按实际所在栏目取资料。
  const stroller = strollerTerms.test(text)
  const wheelchair = text.includes('轮椅')
  const facility = stroller && !wheelchair ? strollerTerms : wheelchair && !stroller ? /轮椅/ :
    careTerms.test(text) ? careTerms : accessible.test(text) ? accessible : null
  const tour = tourTerms.test(text) && !facility ? (/语音导览/.test(text) ? /语音导览/ : tourTerms) : null
  const accompanied = accompaniment.test(text) && !facility
  const visitData = facility || tour || accompanied ? a?.visit : undefined
  const loan = (stroller || wheelchair) && loanTerms.test(text)
  const luggage = luggageTerms.test(text) || (stroller && !loan && strollerTerms.test(visitData?.luggage?.text ?? ''))
  // 从耗时问法中去掉预约提前量。混合问题仍可单独问“游览多久”。
  const timing = text.replace(/提前\s*(?:多久|多长时间|几[天日]|几个?小时|多少分钟)/g, '')
  const ride = /乘车|坐车|车程|船程|换乘|接驳|摆渡|观光车|小火车|缆车|索道|地铁|公交|班车|巴士|渡轮|轮渡|电车|步行到|走到|骑车到|开车/.test(text)
  const duration = !!tour?.test(visitData?.duration ?? '') || /(?:游览|参观|导览|讲解|停留|逛|玩|一圈|预留|步道).{0,6}(?:时长|时间|多久|多长|小时|分钟|几天|上限)|游览用时|参观用时|停留限制|限时|建议用时|游览路线|[一二两三123半][日天]游|[一二两三123半]天怎么(?:玩|逛|安排)/.test(timing) ||
    (!construction && !ride && !luggage && !/到达|从.+到|排队|等候/.test(timing) &&
      /多久|时长|多长时间|多少时间|几个?小时|多少分钟|用时|耗时|几天(?:合适|够|能逛)/.test(timing))
  const companionFee = accompanied && accompaniment.test(visitData?.fee ?? '')
  const fee = companionFee || !!tour?.test(visitData?.fee ?? '') || /票价|门票|票务|免票|票种|半票|票钱|参考费用|学生票|儿童票|成人票|长者票|[学老儿成全联通套日年人]票|入[场园馆]费/.test(text) ||
    (!luggage && !facility && (/价格|多少[钱元]|多钱|花多少|贵不贵|收费|免费|优惠|半价|价钱|费用/.test(text) ||
      (!accompanied && /学生|儿童|老人|老年|长者|小孩|\d+\s*周?岁/.test(text))))
  const booking = capacity.test(text) || (accompanied && (!companionFee || accompaniment.test(visitData?.booking ?? ''))) ||
    !!tour?.test(visitData?.booking ?? '') || !!facility?.test(visitData?.booking ?? '') ||
    (!facility && /预约|预订|预定|证件|提前多久|提前几天/.test(text)) ||
    /预约与入场|入馆预约|门票预约|团体参观|团队参观|订票|买票|购票|窗口售票|现场票|余票|预售|开售|实名|进场|入[场园馆](?!时间|费)|要约|约票|放票|退票|改签|改期|带什么|检票|候补|爽约|迟到|拍照|摄影|领票|小火车|露营|荒野许可/.test(text)
  const mobility = !!facility && (!stroller || wheelchair || loan || careTerms.test(text) || strollerTerms.test(visitData?.mobility?.text ?? '') || (!luggage && !booking))
  const transport = ride || /交通|出行|到达|抵达|怎么去|怎么走|怎么到|如何去|如何前往|怎么前往|哪站|坐几路|停车|(?<!导览|讲解|游览|无障碍|无台阶)路线|步行|骑车|骑行|从.+到|西海大峡谷/.test(text) ||
    (!luggage && !facility && !sources && /在哪[里儿]|地址|位置/.test(text))
  const highlight = /看点|亮点|值得看|看什么|有什么好看|怎么逛|怎么玩/.test(text)
  const guide = !!tour || /官网|入口|参观指南|攻略/.test(text) || (!heritage && text.includes('官方'))
  const visit = hours || duration || fee || booking || luggage || mobility || transport || guide
  const storyBody = /解读|故事|典故|设计|细节|传说|建筑特色|冷知识/.test(text) ||
    (!visit && !heritage && !dates && !background && (/为什么|为何/.test(text) || matchesStory(text, a)))
  const story = dates || background || storyBody
  return { hours: hours || !!(visit && a?.visit?.closed), duration, fee, booking, luggage, mobility, transport, story, storyBody, dates, year, milestones, background, highlight, heritage, guide, visit, sources }
}

/** 官方入口保持原顺序；问答的有限引用位置先留给相关专题公告。 */
export function visitRefs(a: Attraction, question: string, topics = guideTopics(question, a)) {
  const visit = a.visit
  const refs = visit?.refs ?? []
  if (refs.length < 2 || !topics.visit || visit?.closed) return refs
  const keywords = question.match(/[\u3400-\u9fff]{2,}|\d{4}/g) ?? []
  const route = question.match(/\b[123]-?[a-d]\b/i)?.[0].replace('-', '').toUpperCase()
  const villa = a.qid === 'Q731126' && (question.includes('别墅') || !visit?.access?.includes('盖蒂中心'))
  const score = (title: string) => {
    let points = 0
    if (villa && title.includes('别墅馆区')) points += 4
    if (/改造|施工|重开/.test(question) && title.includes('闭馆改造')) points += 5
    if (tourTerms.test(question) && tourTerms.test(title)) points += 3
    if (/语音导览|中文导览/.test(question) && /语音导览|支持中文/.test(title)) points += 6
    if (/家庭|亲子/.test(question) && /家庭|亲子/.test(title)) points += 5
    if (accompaniment.test(question) && accompaniment.test(title)) points += 6
    if (question.includes('实名') && title.includes('实名')) points += 5
    if (/团体|团队/.test(question) && /团体|团队/.test(title)) points += 5
    if (topics.luggage && /寄存柜|存包柜|储物柜|置物柜/.test(question) && /寄存柜|存包柜/.test(title)) points += 5
    if (route && title.replaceAll('-', '').includes(route)) points += 6
    if (/经典线|经典路|梯田/.test(question) && title.includes('经典线路')) points += 4
    if (/夜游|日间票/.test(question) && title.includes('夜游')) points += 4
    if (topics.hours && /开放|闭馆|时刻|时段|时间|营业|检查点|入园日历|最后入场|首末班/.test(title)) points += 2
    if (topics.duration && /时长|游览时间|用时|停留/.test(title)) points += 3
    if (topics.duration && title.includes('步行时间')) points++
    if (topics.fee && /票价|门票|票务|费用|优惠|收费|入场费|价目|通票|减免|手续费|参拜费/.test(title)) points += 3
    if (topics.fee && /通用票价/.test(title) && !/优惠|保护区|居民/.test(question)) points += 6
    if (topics.fee && /保护区|附加费/.test(question) && title.includes('保护区入场费')) points += 6
    if (topics.fee && !topics.luggage && !topics.mobility && !tourTerms.test(question) && /寄存柜|语音导览|轮椅租/.test(title) && !/票价|门票|入场费/.test(title)) points -= 3
    if (topics.fee && title.includes('免费')) points++
    if (topics.fee && visit?.fee?.includes('通票') && title.includes('通票')) points += 2
    if (topics.booking && /预约|预订|购票|选票|实名|开售|改签|入场规定|无障碍|轮椅|乘车手续/.test(title)) points += 2
    if (topics.luggage && luggageTerms.test(title)) points += 6
    if (/行李箱|旅行箱|登机箱|拉杆箱/.test(question) && /行李箱|登机箱/.test(title)) points += 4
    if (/预售|开售|放票/.test(question) && /预售|开售|放票/.test(title)) points += 3
    if (/现场|窗口|余票/.test(question) && /现场购票|售票窗口|余票/.test(title)) points += 5
    if (/迟到|提前多久|提前到/.test(question) && /迟到|到场时间/.test(title)) points += 4
    if (/荒野|过夜|露营/.test(question) && title.includes('荒野许可')) points += 5
    if (capacity.test(question) && capacity.test(title)) points += 5
    if (accessible.test(question) && accessible.test(title)) points += 4
    if (careTerms.test(question) && careTerms.test(title)) points += 6
    if (changing.test(question) && changing.test(title)) points += 5
    if (careRoom.test(question) && careRoom.test(title)) points += 5
    if (topics.mobility && /借|租|收费|押金/.test(question) && /借|租|押金/.test(title)) points += 5
    if (strollerTerms.test(question) && strollerTerms.test(title)) points += 6
    if (/轮椅/.test(question) && /轮椅/.test(title)) points += 6
    if (topics.transport && /交通|步行|公交|地址|到达|入口|路线|地铁|抵达|换乘|无障碍|接驳|摆渡|渡轮|车程|小火车/.test(title)) points++
    for (const word of keywords) {
      for (let i = 1; i < word.length; i++) if (title.includes(word.slice(i - 1, i + 1))) points++
    }
    return points
  }
  return refs.map((ref) => ({ ref, score: score(ref[1]) })).sort((a, b) => b.score - a.score).map(({ ref }) => ref)
}

const cityNames = destinations.flatMap((city) => {
  const common = city.name.replace(/(?:都会区|市|都)$/, '')
  const variants = city.aliases.filter((s) => /^[\u3400-\u9fff]{2,}$/.test(s) && s !== '长安')
  if (city.slug === 'rio-de-janeiro') variants.push('里约', 'Rio')
  return [...new Set([city.name, common, city.latin, ...variants].map(normalizeName))]
    .filter((term) => term.length > 1).map((term) => ({ city, term }))
}).sort((a, b) => b.term.length - a.term.length)

// 英文地名和缩写按整词匹配，避免把其他单词中的 uk 等片段当成国家。
function regionIndex(text: string, term: string) {
  const start = text.indexOf(term)
  if (start < 0) return -1
  if (/[a-z]/.test(term) && /[a-z]/.test((text[start - 1] ?? '') + (text[start + term.length] ?? ''))) return -1
  return start
}

/** 点名的景点优先于城市和当前页。“长城”等范围词只在侧别、分段明确时给出相应示例。 */
export function questionPlaces(text: string) {
  const { named: matches, scopes, remaining, query } = matchPlaces(text)
  // “丝绸之路：长安—天山廊道的路网”中的长安是项目题名的一部分，不能用它代替组成遗产的大雁塔。
  const projects = projectGroups.filter(({ terms }) => terms.some((term) => query.includes(term)))
  const named = matches.filter(({ start, end, item }) => !projects.some(({ terms, items }) =>
    !items.includes(item) && terms.some((term) => {
      const pos = query.indexOf(term)
      return pos >= 0 && pos <= start && pos + term.length >= end
    })))
  const sights: { item: Attraction; question: string }[] = []
  const cities: { city: Destination; start: number }[] = []
  let rest = remaining
  if (!named.length && !scopes.length) {
    // 先剔除题名中的城市，再识别用户另行限定的地域。
    if (projects.length) {
      rest = query
      for (const { terms } of projects) for (const term of terms) rest = rest.replaceAll(term, '世界遗产关联')
    }
    for (const { city, term } of cityNames) {
      const start = regionIndex(rest, term)
      if (start < 0) continue
      if (!cities.some((x) => x.city === city)) cities.push({ city, start })
      rest = rest.replaceAll(term, ' '.repeat(term.length))
    }
  }
  // “故宫和奥赛的门票”共用问法；“故宫门票、奥赛几点关门”分别取各自问法。
  const clauses = named.map((m, i) => query.slice(m.end, named[i + 1]?.start))
  const separate = named.length > 1 && clauses.every((q) => {
    const t = guideTopics(q)
    return t.visit || t.story || t.highlight || t.sources || t.heritage
  })
  named.forEach(({ item, input }, i) => {
    const venue = item.qid === 'Q731126' && /别墅|villa/i.test(input) ? '别墅' : ''
    sights.push({ item, question: venue + (separate ? clauses[i] : remaining) })
  })
  for (const scope of scopes) {
    if (scope.area || scope.targets.length !== 1) continue
    const item = attractionBySlug[scope.targets[0]]
    if (item && !sights.some((s) => s.item === item)) sights.push({ item, question: remaining })
  }
  return { query, named, sights, scopes, projects, cities: cities.sort((a, b) => a.start - b.start).map((x) => x.city), remaining: rest.trim() }
}

export function storySource(a: Attraction) {
  return `${a.qid}-${a.wiki?.lang === a.details?.story?.lang ? 'wiki' : 'en'}`
}

export function milestoneSources(a: Attraction) {
  if (a.details?.milestoneRefs || a.details?.milestoneLang === 'both') return a.sourceIds.filter(({ role }) => role.includes('历史节点')).map(({ id }) => id)
  if (!a.details?.milestoneLang) return []
  return [`${a.qid}-${a.wiki?.lang === a.details.milestoneLang ? 'wiki' : 'en'}`, `${a.qid}-facts`]
}

// 同一地点可能属于多个项目。明确问北京中轴线时，只引用该项目和它的范围说明。
export function heritageEntries(a: Attraction, question: string) {
  const entries = a.details?.heritage ?? []
  const named = entries.filter((entry) => question.includes(normalizeName(entry.title)))
  return named.length ? named : entries
}

export function heritageSources(a: Attraction, question = '') {
  const urls = heritageEntries(a, question).flatMap((entry) => {
    const project = `https://whc.unesco.org/en/list/${entry.id}/`
    const scope = entry.scope?.url
    const named = question.includes(entry.title)
    return [
      { url: project, rank: named ? 0 : 2 },
      ...(scope ? [{ url: scope, rank: (named ? 0 : 2) + (/范围|组成|部分|地图|属于|依据/.test(question) ? -1 : 1) }] : []),
    ]
  })
  return urls.sort((x, y) => x.rank - y.rank).flatMap(({ url }) =>
    a.sourceIds.filter(({ id }) => sources[id]?.url === url).map(({ id }) => id))
}

// 未点名单个景点时，按项目归并城市、遗址区和名录查询。扩展时才纳入的部分单独说明。
const projects = new Map<string, { entry: Heritage; items: Attraction[] }>()
for (const item of attractions) {
  for (const entry of item.details?.heritage ?? []) {
    const key = `${entry.id}:${entry.added ?? entry.year}`
    const group = projects.get(key) ?? { entry, items: [] }
    group.items.push(item)
    projects.set(key, group)
  }
}
const projectAliases: Record<number, string[]> = {
  320: ['高迪作品', '高迪的作品', '高迪建筑作品', '高迪的建筑作品'],
  688: ['古京都的历史遗迹', '古都京都文化遗产'],
  1442: ['丝绸之路', '长安—天山廊道'],
}
const projectGroups = [...projects.values()].map((g) => ({
  ...g, terms: [normalizeName(g.entry.title), ...(projectAliases[g.entry.id] ?? [])],
}))
const countryNames = new Map([...attractions, ...destinations].map(({ country }) => [normalizeName(country), country]))
for (const { country } of genCities) {
  if (country?.nameEn) countryNames.set(normalizeName(country.nameEn), country.name)
  if (country?.iso3) countryNames.set(normalizeName(country.iso3), country.name)
}
countryNames.set('韩国', '大韩民国').set('阿联酋', '阿拉伯联合酋长国').set('澳洲', '澳大利亚')
countryNames.set('义大利', '意大利').set('纽西兰', '新西兰')
countryNames.set('uk', '英国').set('u.k.', '英国').set('us', '美国').set('china', '中国').set('uae', '阿拉伯联合酋长国')

/** 已识别的城市从 remaining 中移除，国家和大洲继续限制结果。 */
export function regionOf({ remaining, cities }: ReturnType<typeof questionPlaces>) {
  let rest = remaining
  const countries = new Set<string>()
  for (const [name, country] of countryNames) {
    if (!name || regionIndex(rest, name) < 0) continue
    countries.add(country)
    rest = rest.replaceAll(name, '')
  }
  const regions = continents.filter((name) => rest.includes(name))
  for (const name of regions) rest = rest.replaceAll(name, '')
  const level = cities.length ? 'city' : countries.size ? 'country' : regions.length ? 'continent' : null
  const matches = (item: Attraction | Destination) => {
    if (countries.size && !countries.has(item.country)) return false
    const city = 'destination' in item ? item.destination : item.slug
    if (cities.length && !cities.some((c) => c.slug === city)) return false
    return !regions.length || regions.some((name) => name === ('continent' in item ? item.continent : continentOf(item)))
  }
  return { rest, matches, level, specific: !!level }
}

function heritageCategory(text: string): Heritage['category'] | undefined {
  if (/双重遗产|双遗产/.test(text)) return '文化与自然双重遗产'
  const nature = text.includes('自然遗产')
  const culture = text.includes('文化遗产')
  if (nature !== culture) return nature ? '自然遗产' : '文化遗产'
}

// 标记表将两者合为一类。单独找美术馆时，再核对馆名、别名或百科导言的定义句。
// 国家博物馆（阿姆斯特丹）、阿尔贝蒂娜另据馆藏与展示主线核对。
const artMuseumName = /美术(?:博物)?馆|画廊|艺术(?:史)?博物馆/
function isArtMuseum(a: Attraction) {
  return a.qid === 'Q190804' || a.qid === 'Q371908' || artMuseumName.test(a.name) ||
    a.variants.some((name) => artMuseumName.test(normalizeName(name))) ||
    artMuseumName.test(a.wiki?.text.split('。', 1)[0] ?? '')
}
const asksForList = /哪些|哪几?[处个家座]|多少[处个家座]|全站|本站|站内|全球|全世界|所有|全部|(?:有什么|有没有|有无|的).*(?:景点|场馆|博物馆|博物院|美术馆|画廊|地方)/
const anywhere = /全站|本站|站内|全球|全世界|所有|全部/

// “行李与寄存”是资料栏目，包含禁带规定。问具体服务时，限于明确记录了该服务的地点。
function storageQuery(text: string) {
  const terms = text.replaceAll('行李与寄存', '')
  const lockers = /寄存柜|存包柜|储物柜|置物柜/.test(terms)
  if (!lockers && !/寄存|存包|存放(?:行李|背包|包袋)|存行李|代存/.test(terms)) return
  const suitcase = /行李箱|登机箱|旅行箱/.test(terms)
  const negative = /不能|不可|不提供|不设|不接受|(?<!有)没有|(?<!有)无(?:行李)?(?:寄存|存包|储物柜|置物柜)/.test(terms)
  const free = /免费(?:的|使用)?(?:行李|背包|包袋)?(?:寄存|存包|存放|存行李|储物柜|置物柜|代存)|(?:存包|寄存|寄存柜)免费/.test(terms)
  const subject = suitcase ? '行李箱或登机箱寄存' : lockers ? '寄存柜' : '存包服务'
  const service = (negative ? '明确不提供' : '提供') + (free ? '免费' : '') + subject
  const matches = (a: Attraction) => {
    const bags = a.visit?.luggage
    if (negative) return !free && (bags?.storage === false || (suitcase && bags?.suitcase === false))
    if (!bags?.storage || (suitcase && !bags.suitcase) || (lockers && !bags.lockers)) return false
    return !free || (lockers ? bags.free === 'lockers' : !!bags.free)
  }
  const normalized = text.replaceAll('行李与寄存', '')
    .replace(/(?:行李箱?|登机箱|旅行箱|背包|包袋)?(?:寄存柜|存包柜|储物柜|置物柜|(?:寄存|存放|代存)(?:行李箱?|登机箱|旅行箱|背包|包袋?|处|点)?|存行李箱?|存包)(?:服务)?/g, '行李与寄存')
    .replace(/有没有|有无(?!障碍)|不能|不可(?:以)?|不提供|不设|不接受|没有|免费|使用|接受|无(?=行李与寄存)/g, '')
  return { matches, normalized, service, negative }
}

// 通行、停放、禁带都能描述无障碍条件，但只有明确登记的借用点才能作为设备查询结果。
function mobilityQuery(text: string) {
  const wheelchair = text.includes('轮椅')
  const stroller = strollerTerms.test(text)
  if (!wheelchair && !stroller) return
  if (/不提供|不能|不可|(?<!有)没有|推着|带入|通行|停放|无台阶/.test(text)) return
  const device = text.replace(/婴儿(?:手?推)?车|儿童推车|童车/g, '婴儿车')
  const free = /免费(?:的)?(?:借用?|租借?|租用)?(?:轮椅|婴儿车)|(?:轮椅|婴儿车)(?:借用|租借)?免费/.test(device)
  const paid = /收费|付费/.test(device)
  const subject = [wheelchair && '轮椅', stroller && '婴儿车'].filter(Boolean).join('和')
  const normalized = device.replace(/(?:免费|付费|收费)?的?(?:租借|借用?|租用?|出借)?到?(?:轮椅|婴儿车)(?:可供|可)?(?:免费|付费|收费)?(?:租借|借用?|租用?|出借)?(?:服务|免费|付费|收费)?/g, '无障碍与亲子')
  const matches = (a: Attraction) => {
    const m = a.visit?.mobility
    const available = (status?: string) => free ? status === 'free' : paid ? status === 'paid' : !!status
    return (!wheelchair || available(m?.wheelchair)) && (!stroller || available(m?.stroller))
  }
  return { normalized, matches, subject, service: `提供${free ? '免费' : paid ? '付费' : ''}${subject}借用服务` }
}

// 允许哺乳并不代表有专用房间；换尿片台也独立核实。多个需求同时出现时取交集。
function careQuery(text: string) {
  if (!careTerms.test(text)) return
  const room = careRoom.test(text)
  const nursing = !room && feeding.test(text)
  const diapers = changing.test(text)
  const other = ['家长室', '婴儿护理设施', '婴儿背带', '腰凳'].filter((word) => text.includes(word))
  if (!room && !nursing && !diapers && !other.length) return
  const facilities = [room && '母婴室或哺乳空间', diapers && '换尿片设施', ...other].filter(Boolean)
  const service = [nursing && '可哺乳', facilities.length && `设有${facilities.join('、')}`].filter(Boolean).join('并')
  const normalized = text.replace(/允许(?=哺乳|喂奶)/g, '').replace(/婴儿护理设施/g, '无障碍与亲子')
    .replace(new RegExp(careTerms.source, 'g'), '无障碍与亲子')
  const matches = (a: Attraction) => {
    const m = a.visit?.mobility
    return !!m && (!room || m.nursing === 'room') && (!nursing || !!m.nursing) &&
      (!diapers || m.changing) && other.every((word) => m.text.includes(word))
  }
  return { normalized, service, matches }
}

export function missingCareInfo(a: Attraction, question: string) {
  const m = a.visit?.mobility
  if (!m) return
  const missing = [
    careRoom.test(question) && m.nursing !== 'room' && '专用母婴室或哺乳空间',
    !careRoom.test(question) && feeding.test(question) && !m.nursing && '哺乳安排',
    changing.test(question) && !m.changing && '换尿片设施',
  ].filter(Boolean)
  if (missing.length) return `站内尚未核实这里的${missing.join('、')}。`
}

// 实名买票和提前预约是两件事。仅凭“带证入馆”不推断实名制。
function registrationQuery(text: string) {
  if (!text.includes('实名')) return
  const reserve = /实名制?(?:分时)?预约/.test(text)
  const ticket = /实名制?(?:购票|买票|票)/.test(text)
  const subject = reserve ? '实名预约' : ticket ? '实名购票' : '实名制'
  const normalized = text.replace(/(?:需要?|须要?|必须|要求|实行)?实名制?(?:分时)?(?:预约购票|预约|购票|买票|票)?(?:要求|规定|场所)?/g, '预约与入场')
  const matches = (a: Attraction) => {
    const rule = a.visit?.booking ?? ''
    return rule.includes('实名') && (!reserve || /实名(?:分时)?预约/.test(rule)) &&
      (!ticket || /实名(?:预约)?(?:购票|票|选择日期)/.test(rule))
  }
  return { normalized, subject, matches }
}

// 按栏目找景点时只看实际有值的字段。城市、国家和洲可以与多个栏目取交集。
export function fieldQuery(places: ReturnType<typeof questionPlaces>, current?: Destination | null) {
  if (places.sights.length || places.scopes.length) return
  const region = regionOf(places)
  const global = anywhere.test(region.rest)
  const project = places.projects.length > 0
  const contextual = !project && !global && !region.specific && current
  let text = region.rest.replace(/\s|全站|本站|站内|全球|全世界|所有|全部|这里|当地/g, '')
    .replace(/营业时间|开馆时间/g, '开放时间').replace(/游览用时|参观时长/g, '游览时长')
    .replace(/门票价格|门票|票价|(?<!参考)费用/g, '参考费用')
    .replace(/交通指南|交通/g, '如何前往')
    .replace(/(?:景点)?(?:解读|故事)/g, '景点解读').replace(/历史(?:节点|事件|年表|时间线)?|大事记|年表|时间线/g, '历史节点')
    .replace(/艺术(?:史)?博物馆|美术博物馆/g, '美术馆')
    .replace(/无障碍(?:与亲子|参观|设施|信息|服务|指南|资料)?/g, '无障碍与亲子')
  if (/^(?:公元前?|前)?\d{1,4}年$/.test(text)) text += '历史节点'
  const registration = registrationQuery(text)
  text = (registration?.normalized ?? text).replace(/预约(?!与入场)(?:要求|规则)?/g, '预约与入场')
  const mobility = mobilityQuery(text)
  if (mobility) text = mobility.normalized
  const care = careQuery(text)
  if (care) text = care.normalized
  const storage = storageQuery(text)
  text = storage?.normalized ?? text.replace(/行李(?!与寄存)(?:规定|限制|须知|政策)?/g, '行李与寄存')
  const museums = /博物馆|博物院|美术馆|画廊/.test(text)
  const artOnly = museums && !/博物馆|博物院/.test(text)
  const category = heritageCategory(text)
  text = text.replace(/(?:世界)?(?:文化与自然双重|文化|自然|双重|双)遗产(?:关联)?|世界遗产(?:关联)?|世遗/g, '世界遗产关联')
  const fields = visitFields.filter(({ label }) => text.includes(label))
  if (!fields.length && !(museums && (asksForList.test(text) || region.specific || global))) return
  if (project && !museums && fields.every((field) => field.value === 'heritage')) return
  const year = text.includes('历史节点') ? eventYear(text) : undefined
  if (year != null) text = text.replace(/(?:公元前?|前)?\d{1,4}年/, '')
  for (const { label } of fields) text = text.replaceAll(label, '')
  const rest = text.replace(/请问|哪些|哪几|哪里|哪儿|哪[家处个座]|地方|景点|场馆|博物馆|博物院|美术馆|画廊|收录|提供|同时|一共|多少|有什么|有没有|有无|可以|设有|并且?|[在的有及和与且处个家座能可吗呢、，,?？]/g, '')
  // 名录年份另交给 heritageResults。列表含未知地区时不得回退到当前页或全站。
  const prefix = places.remaining.replace(/^(?:请问)?在?/, '')
  // “某地可以存包吗”中的地名前缀无法识别时返回空结果；“今天可以存包吗”仍按本页回答。
  const unknownPrefix = /^[\p{Script=Han}a-z]{2,12}$/u.test(rest) && prefix.startsWith(rest) &&
    !/^(今天|明天|后天|现在|目前|平时|周末|当天|现场|本馆|馆内|园内|那里|这个|这里)$/.test(rest) &&
    /^(?:有|能|可以|哪里|哪儿|是否|的?(?:景点|场馆|博物馆|美术馆|开放时间|门票|票价|存包|寄存))/.test(prefix.slice(rest.length))
  const unknownPlace = !!rest && (asksForList.test(places.remaining) || unknownPrefix)
  if (rest && (!unknownPlace || (fields.length === 1 && fields[0].value === 'heritage'))) return
  const items = attractions.filter((a) => {
    if (rest) return false
    if (!region.matches(a) || (project && !places.projects.some((p) => p.items.includes(a)))) return false
    if (contextual && a.destination !== contextual.slug) return false
    if (museums && !a.landscapeTypes.includes('博物馆与美术馆') && !/博物馆|博物院/.test(a.name)) return false
    if (artOnly && !isArtMuseum(a)) return false
    if (storage && !storage.matches(a)) return false
    if (mobility && !mobility.matches(a)) return false
    if (care && !care.matches(a)) return false
    if (registration && !registration.matches(a)) return false
    if (year != null && !milestoneText(a, year)) return false
    if (category && !a.details?.heritage?.some((h) => h.category === category)) return false
    const info = visitInfo(a)
    return fields.every(({ value }) => info[value])
  })
  return { fields, items, contextual, storage, mobility, care, registration, museums, artOnly, category, year, specific: project || region.specific || global || unknownPlace }
}

/** 明确指定地区或要求列举时才离开当前景点，例如在故宫页追问“门票和开放时间”。 */
export function fieldGuide(query: string, places: ReturnType<typeof questionPlaces>, current?: Destination | Attraction | null) {
  const onAttraction = current && 'landscapeTypes' in current
  const group = fieldQuery(places, onAttraction ? null : current)
  if (!group) return
  const differentCategory = onAttraction && group.category && !current.details?.heritage?.some((h) => h.category === group.category)
  if (group.fields.length === 1 && group.fields[0].value === 'heritage' && !group.museums && !differentCategory) return
  const list = differentCategory || group.museums || asksForList.test(places.remaining) ||
    (!onAttraction && /哪里|哪儿/.test(places.remaining))
  if (onAttraction && !group.specific && !list) return
  if (group.fields.length === 1 && !list && !group.storage && !group.mobility && !group.care && !group.registration && group.year == null) {
    if (!group.specific && !current) return
    // 城市本身也有预算和交通，不用景点列表覆盖这些问题。
    if (!/历史节点|景点|无障碍|行李|游览时长|参观时长|开放时间|门票|票价|预约|解读|故事|年表/.test(places.remaining)) return
  }
  const title = group.fields.map((f) => {
    if (f.value === 'heritage' && group.category) return `${group.category}关联`
    if (f.value === 'milestones' && group.year != null) return `${group.year < 0 ? '公元前' : ''}${Math.abs(group.year)}年历史节点`
    if (f.value === 'booking' && group.registration) return group.registration.subject
    if (f.value === 'mobility' && (group.mobility || group.care)) return [
      group.mobility && `${group.mobility.subject}借用`, group.care?.service,
    ].filter(Boolean).join('、')
    return f.label
  }).join('、') || '游览看点'
  const limit = 6
  const count = group.items.length
  const kind = group.artOnly ? '美术馆或画廊' : group.museums ? '博物馆或美术馆' : '景点'
  const unit = (group.museums ? '家' : '处') + kind
  const service = [group.registration && `实行${group.registration.subject}`, group.storage?.service, group.mobility?.service, group.care?.service].filter(Boolean).join('，并')
  const caveat = group.mobility ? '请留意借用地点、余量和押金要求。' : group.storage && !group.storage.negative ? '请留意尺寸、票种和适用区域。' : ''
  const found = service ? `有 ${count} ${unit}${service}。${caveat}` :
    group.fields.length ? `有 ${count} ${unit}收录了${title}。` : `本站收录了 ${count} ${unit}。`
  const qualifier = service || (group.fields.length ? `含${title}` : '')
  const summary = count ? `${found}${count > limit ? `以下列出其中 ${limit} 处。` : ''}` :
    `本站在该范围内还没有收录${qualifier ? `${qualifier}的` : ''}${kind}。`
  const searchQuery = group.contextual ? group.contextual.name + query : query
  return {
    title, summary, route: `/search?q=${encodeURIComponent(searchQuery)}`,
    sights: group.items.slice(0, limit).map((item) => {
      const project = places.projects.find((p) => p.items.includes(item))
      const scope = project && (item.details?.heritage?.length ?? 0) > 1 ? project.entry.title : ''
      return { item, question: scope + title }
    }),
  }
}

// 地名和栏目都按完整词匹配。除掉名录用语后若还留有未知地名，不能改查全站或当前页。
function unrecognizedScope(text: string) {
  return text
    .replace(/unesco|world heritage|世界|文化|自然|双重|双遗产|遗产|申遗|世遗|名录|教科文组织|联合国/g, '')
    .replace(/全站|本站|站内|网站|全球|全国|全部|所有|各地|这里|当地|这[个座处家]|本地|当前/g, '')
    .replace(/相关|关联|项目|景点|地点|地方|城市|国家|地区|宫殿|建筑|部分|范围|组成|类别|类型|资料|出处|来源/g, '')
    .replace(/收录|列[为入出]|入选|入遗|包括|属于|成为|评为|值得去|查询|查找|介绍|推荐|看看|查一下|请问|帮我|告诉我|去哪[里儿]?|能看到/g, '')
    .replace(/\d{4}\s*年?|哪一年|哪年|哪些|多少|哪里|为什么|为何|如何|何时|什么|时候|时间|年份|目前|一共|还是|有没有|是不是|可以/g, '')
    .replace(/[的有是哪几处个项和及与呢吗了在我想看请给这它都也被全按从何年时共算么嘛\p{P}\s]/gu, '').length > 0
}

export function heritageResults(query: string, places = questionPlaces(query), current?: Destination | null) {
  const q = normalizeName(query)
  const { projects: named, scopes, sights, remaining } = places
  // “雅典卫城”同时是名录项目和售票区域。只有明确询问遗产时，才把名录放在参观指南前。
  if (scopes.some((s) => s.area) && guideTopics(remaining).visit && !asksHeritage(q)) return null
  // 与景点同名时保留景点问答；完整的名录题名（如“明清故宫”）可以独立查询。
  if (sights.length && (!named.length || guideTopics(remaining).visit || !places.named.length ||
    !places.named.every(({ input, item }) => named.some(({ entry, items }) =>
      items.includes(item) && entry.title !== item.name && entry.title.length > 2 && normalizeName(entry.title).includes(normalizeName(input)))))) return null
  if (!named.length && !asksHeritage(q)) return null
  const targets = scopes.length ? scopes.flatMap((s) => s.targets) : null
  const region = regionOf(places)
  const unknown = !targets && (!named.length || !sights.length) && unrecognizedScope(region.rest)
  // 当前景点的“世界遗产和历史节点”是两个栏目，不把第二个栏目视作未知地名。
  if (unknown && fieldQuery(places)?.fields.some(({ value }) => value !== 'heritage')) return null
  const global = anywhere.test(q)
  const contextual = !named.length && !targets && !region.specific && !unknown && !global && current
  const year = q.match(/(\d{4})\s*年/)?.[1]
  const category = heritageCategory(q)
  const results = (unknown ? [] : named.length ? named : projectGroups).flatMap(({ entry, items }) => {
    if ((category && entry.category !== category) || (year && String(entry.added ?? entry.year) !== year)) return []
    const matches = items.filter((a) => targets ? targets.includes(a.slug) :
      (contextual ? a.destination === contextual.slug : region.matches(a)))
    if (!matches.length) return []
    const url = `https://whc.unesco.org/en/list/${entry.id}/`
    return [{ entry, items: matches, url, text: `${matches.map((a) => a.name).join('、')}：${heritageText(entry)}` }]
  })
  const count = new Set(results.map(({ entry }) => entry.id)).size
  const items = new Set(results.flatMap((g) => g.items))
  const summary = count ? `站内有 ${items.size} 处相关景点，涉及 ${count} 项世界遗产。` : '站内暂无符合条件的世界遗产关联资料。'
  const searchQuery = contextual ? contextual.name + query : query
  return { results, items, summary, searchQuery, specific: Boolean(named.length || region.specific || targets || global || unknown || asksForList.test(q) || /去哪|哪里|哪儿|的景点/.test(q)) }
}

export function projectSources(groups: NonNullable<ReturnType<typeof heritageResults>>['results']) {
  const seen = new Set<string>()
  return groups.flatMap(({ url, entry }) => [
    { name: `世界遗产中心 · ${entry.title}`, url },
    ...(entry.scope ? [{ name: `${entry.scope.org} · ${entry.scope.title}`, url: entry.scope.url }] : []),
  ]).filter(({ url }) => !seen.has(url) && seen.add(url))
}

/** 复用来源表的编号和角色（含与小组原稿合并的官网），仅调整回答时的次序。 */
export function preferredSources(a: Attraction, question: string) {
  const topics = guideTopics(question, a)
  const refs = topics.visit ? visitRefs(a, question, topics).map(([, , url]) => a.sourceIds.find(({ id }) => sources[id]?.url === url)?.id) : []
  const heritage = topics.heritage ? heritageSources(a, question) : []
  const history = topics.milestones ? milestoneSources(a) : []
  // 引用栏只展示前五个链接。问题横跨参观与历史时，两类依据都要保留位置。
  const preferred = [
    ...refs.slice(0, 1),
    ...heritage.slice(0, 1),
    ...history.slice(0, 1),
    ...(topics.storyBody ? [storySource(a)] : []),
    ...(topics.highlight ? [`${a.qid}-wiki`, `${a.qid}-guide`] : []),
    ...(topics.fee && topics.booking ? refs.slice(1, 2) : []),
    ...heritage.slice(1),
    ...history.slice(1),
    ...(topics.background || (topics.dates && !a.details?.milestones) ? historicalBackground(a).ids : []),
    ...(topics.transport ? [`${a.qid}-station`, `${a.qid}-guide`] : []),
    ...refs.slice(1),
  ]
  return [...new Set(preferred)].filter((id): id is string => !!id && !!sources[id])
}

export function questionSources(a: Attraction, question: string) {
  const preferred = preferredSources(a, question)
  const rank = (id: string) => preferred.includes(id) ? preferred.indexOf(id) : preferred.length
  return [...a.sourceIds].sort((x, y) => rank(x.id) - rank(y.id))
}
