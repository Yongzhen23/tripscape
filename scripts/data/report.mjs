// 基础构建、增量发布和单独重算共用。本脚本不需要原始缓存，也不重新生成地图。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { runnerImport } from 'vite'
import { ROOT, cov, readJSON, writeJSON } from './lib.mjs'

const dir = path.join(ROOT, 'src/data/generated')
const metaPath = path.join(dir, 'meta.json')
const meta = await readJSON(metaPath)
const cities = await readJSON(path.join(dir, 'cities.json'))
const base = await readJSON(path.join(dir, 'attractions.json'))
const originals = new Map(base.map((a) => [a.qid, a]))
const { module: site } = await runnerImport('./scripts/data/site-data.mjs', { configFile: false })
const { attractions, destinations, photos, sources, visitInfo } = site
assert.equal(attractions.length, base.length, '请先更新景点核心数据')
assert.equal(new Set(attractions.map((a) => a.slug)).size, attractions.length, '景点路径重复')
const landscapeCounts = {}
const officialPages = new Set()
const heritageProjects = new Set()
const historyLanguages = new Map()
const milestones = attractions.flatMap((a) => a.details?.milestones ?? [])
const heritageLinks = attractions.flatMap((a) => a.details?.heritage ?? [])
for (const a of attractions) {
  assert(originals.has(a.qid), `基础数据缺少 ${a.name}，请检查 QID 或重新拆分核心数据`)
  const urls = new Set()
  for (const { id } of a.sourceIds) {
    const source = sources[id]
    assert(source?.url && source.org && source.accessed, `${a.name} 缺少来源：${id}`)
    assert(!urls.has(source.url), `${a.name} 来源重复：${source.url}`)
    urls.add(source.url)
  }
  if (a.visit) {
    assert(a.visit.refs.length && a.visit.checked, `${a.name} 缺少官方核对记录`)
    const bags = a.visit.luggage
    if (bags) {
      assert(bags.text.trim(), `${a.name} 的行李规定缺少适用条件`)
      if (bags.lockers || bags.free || bags.suitcase) assert.equal(bags.storage, true, `${a.name} 的寄存服务标记不完整`)
      if (bags.free === 'lockers') assert.equal(bags.lockers, true, `${a.name} 的免费寄存柜未登记`)
    }
    const mobility = a.visit.mobility
    if (mobility) {
      assert(mobility.text.trim(), `${a.name} 的无障碍信息缺少适用条件`)
      if (mobility.wheelchair) assert.match(mobility.text, /轮椅/, `${a.name} 缺少轮椅借用说明`)
      if (mobility.stroller) assert.match(mobility.text, /婴儿车|童车/, `${a.name} 缺少婴儿车借用说明`)
      if (mobility.wheelchair === 'free' || mobility.stroller === 'free') assert.match(mobility.text, /免费/, `${a.name} 缺少免费借用说明`)
      if (mobility.nursing === 'room') assert.match(mobility.text, /母婴室|育婴室|婴儿护理室|哺乳室|哺乳空间/, `${a.name} 缺少专用哺乳空间说明`)
      if (mobility.nursing === 'allowed') assert.match(mobility.text, /哺乳|喂奶/, `${a.name} 缺少哺乳说明`)
      if (mobility.changing) assert.match(mobility.text, /换纸?尿[片布裤]|尿[片布]台/, `${a.name} 缺少换尿片设施说明`)
    }
    if (a.visit.closed) assert(a.visit.hours && !bags && !mobility, `${a.name} 闭馆期间的参观政策不一致`)
    for (const [, , url] of a.visit.refs) {
      assert(urls.has(url), `${a.name} 未登记官方参观信息来源：${url}`)
      officialPages.add(url)
    }
  }
  if (a.details?.story) {
    const { lang } = a.details.story
    const id = `${a.qid}-${a.wiki.lang === lang ? 'wiki' : 'en'}`
    assert(urls.has(sources[id]?.url) && sources[id].url.startsWith(`https://${lang}.wikipedia.org/w/index.php?oldid=`), `${a.name} 缺少解读对应的百科修订版`)
  }
  if (a.worldHeritage) {
    assert(a.details?.heritage?.length, `请核实 ${a.name} 的世界遗产项目及范围`)
    for (const { id, year, added, scope } of a.details.heritage) {
      assert(urls.has(`https://whc.unesco.org/en/list/${id}/`) && (!added || added > year), `${a.name} 的世界遗产年份或来源缺失`)
      if (scope) assert(urls.has(scope.url), `${a.name} 缺少遗产范围来源`)
      heritageProjects.add(id)
    }
  }
  if (a.details?.milestoneRefs) {
    const refs = a.details.milestoneRefs
    assert(refs.length && a.details.milestones?.length && !a.details.milestoneLang, `${a.name} 机构史料不完整`)
    for (const ref of refs) {
      assert(a.sourceIds.some(({ id, role }) => sources[id].url === ref.url && role.includes('历史节点')), `${a.name} 缺少机构史料来源`)
    }
  } else if (a.details?.milestones) {
    const lang = a.details.milestoneLang
    const secondary = a.details.milestoneArticle
    const langs = lang === 'both' ? [secondary?.lang ?? 'zh', 'en'] : [lang]
    assert(a.sourceIds.filter(({ role }) => role.includes('历史节点')).length === langs.length, `${a.name} 历史节点的百科依据数量不符`)
    for (const language of langs) {
      const article = `${a.qid}-${a.wiki.lang === language ? 'wiki' : language}`
      const wiki = sources[article]?.url
      assert(urls.has(wiki) && sources[article].language && wiki.startsWith(`https://${language}.wikipedia.org/w/index.php?oldid=`) &&
        a.sourceIds.some(({ id, role }) => id === article && role.includes('历史节点')), `${a.name} 缺少历史节点对应的百科修订版`)
      if (secondary?.lang === language) assert(wiki.endsWith(`oldid=${secondary.revision}`), `${a.name} 对照语种的版本错误`)
    }
    if (lang === 'both') {
      assert(!a.details.milestoneProperty && !a.details.milestoneYearOnly, `${a.name} 的双语年表误标为结构化核对`)
      const language = sources[`${a.qid}-${secondary?.lang ?? 'wiki'}`].language
      historyLanguages.set(language, (historyLanguages.get(language) ?? 0) + 1)
    } else {
      const facts = sources[`${a.qid}-facts`]?.url
      assert(a.details.milestoneProperty && urls.has(facts) && facts.startsWith('https://www.wikidata.org/w/index.php?oldid='), `${a.name} 缺少历史日期核对版本`)
    }
  }
  if (a.photoId) {
    const photo = photos[a.photoId]
    assert(photo?.author && photo.license && urls.has(photo.pageUrl), `${a.name} 缺少图片署名或来源`)
    for (const src of [photo.src, photo.thumb]) assert(existsSync(path.join(ROOT, 'public', src)), `缺图：${src}`)
  }
  for (const term of a.landscapeTypes) landscapeCounts[term] = (landscapeCounts[term] ?? 0) + 1
}

const count = (fn) => cov(attractions, fn)
const { coverage, retrievedAt, counts, rules, rejectedImages } = meta
coverage.attractions = {
  中文名称: count((a) => /\p{Script=Han}/u.test(a.name)),
  坐标: count((a) => a.coord),
  国家地区: count((a) => a.country),
  所属城市目的地: count((a) => a.destination),
  景观类型: count((a) => a.landscapeTypes.length),
  旅行主题: count((a) => a.themes.length),
  世界遗产关联: count((a) => a.details?.heritage?.length),
  图片_许可合规: count((a) => a.photoId),
  中文概况: count((a) => a.overview?.length || a.details?.introduction || a.wiki?.lang === 'zh'),
  百科导言: count((a) => a.wiki?.text),
  百科导言_较基础摘要加长: count((a) => a.wiki?.text.length > (originals.get(a.qid).summary?.text.length ?? 0)),
  另写中文概况: count((a) => a.details?.introduction),
  游览看点: count((a) => a.details?.highlight),
  景点解读: count((a) => a.details?.story),
  景点解读_含延伸段落: count((a) => a.details?.story?.body.includes('\n')),
  历史节点: count((a) => a.details?.milestones?.length),
  维基导游关联: count((a) => a.details?.guide),
  如何前往: count((a) => visitInfo(a).directions),
  参考地址: count((a) => visitInfo(a).address),
  高度: count((a) => a.details?.height != null),
  海拔: count((a) => a.details?.elevation != null),
  官方入口: count((a) => a.website),
  官方参观信息: count((a) => a.visit),
  开放时间: count((a) => visitInfo(a).hours),
  游览时长: count((a) => visitInfo(a).duration),
  参考费用: count((a) => visitInfo(a).fee),
  预约与入场: count((a) => visitInfo(a).booking),
  行李与寄存: count((a) => visitInfo(a).luggage),
  可存包: count((a) => a.visit?.luggage?.storage),
  明确无存包服务: count((a) => a.visit?.luggage?.storage === false),
  设有寄存柜: count((a) => a.visit?.luggage?.lockers),
  免费存包: count((a) => a.visit?.luggage?.free),
  免费寄存柜: count((a) => a.visit?.luggage?.free === 'lockers'),
  可寄存行李箱或登机箱: count((a) => a.visit?.luggage?.suitcase),
  明确不可寄存行李箱或登机箱: count((a) => a.visit?.luggage?.storage === false || a.visit?.luggage?.suitcase === false),
  无障碍与亲子: count((a) => visitInfo(a).mobility),
  可借用轮椅: count((a) => a.visit?.mobility?.wheelchair),
  免费借用轮椅: count((a) => a.visit?.mobility?.wheelchair === 'free'),
  可借用婴儿车: count((a) => a.visit?.mobility?.stroller),
  免费借用婴儿车: count((a) => a.visit?.mobility?.stroller === 'free'),
  母婴室或专用哺乳空间: count((a) => a.visit?.mobility?.nursing === 'room'),
  可哺乳_未核实专用房间: count((a) => a.visit?.mobility?.nursing === 'allowed'),
  换尿片设施: count((a) => a.visit?.mobility?.changing),
  开放时间与门票: count((a) => visitInfo(a).hours && visitInfo(a).fee),
}
const dates = (list) => [...new Set(list.filter(Boolean))].sort().join('、') || '—'
meta.attractionReport = {
  asOf: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }),
  checked: dates(attractions.map((a) => a.visit?.checked)),
  officialPages: officialPages.size,
  milestones: milestones.length,
  heritageLinks: heritageLinks.length,
  heritageProjects: heritageProjects.size,
  supplementalPhotos: count((a) => photos[a.photoId]?.src.startsWith('/images/attractions/')).n,
}
const { asOf, checked, supplementalPhotos } = meta.attractionReport
const historyBreakdown = [...historyLanguages].sort((a, b) => b[1] - a[1]).map(([lang, n]) => `${lang} ${n} 处`).join('、')
const extTerms = rules.landscapeExtensions
const cityPages = cities.flatMap((c) => c.practical?.voyagePages ?? [])
const table = (obj) => [
  '| 字段 | 覆盖 | 比例 |', '|---|---|---|',
  ...Object.entries(obj).map(([k, v]) => `| ${k.replace(/_(.+)$/, '（$1）')} | ${v.n} / ${v.total} | ${v.pct} |`),
].join('\n')
const report = `# 数据报告（自动生成）

> 由 \`npm run data:report\` 生成于 ${asOf}。基础数据检索于 ${retrievedAt}，城市实用信息检索于 ${dates(cityPages.map((p) => p.retrievedAt))}。重新构建会覆盖本文件。

## 数量

- 城市目的地：**${cities.length}** 个（${Object.entries(counts.byContinent).map(([k, v]) => `${k} ${v}`).join('、')}）
- 景点：**${attractions.length}** 处，其中 ${coverage.attractions.所属城市目的地.n} 处与目的地双向关联。
- 小组原稿：${destinations.filter((d) => d.groupAuthored).length} 个目的地、${count((a) => a.groupAuthored).n} 处景点。合并时优先显示原稿。
- 本地图片：基础采集 ${base.concat(cities).filter((x) => x.image).length} 张（${counts.imagesMB} MB），另有 ${supplementalPhotos} 张 Commons 景点补图，均包含大图和缩略图。

## 城市字段覆盖率

${table(coverage.cities)}

## 景点字段覆盖率

统计小组原稿、基础采集、Wiki 补充与官方记录合并后的站内字段，逐项按景点去重。官网入口含 Wikidata 登记的网站；“官方参观信息”仅计已查阅并写入具体内容的景点，共使用 ${officialPages.size} 个不同的官方页面，核对日期：${checked}。

${table(coverage.attractions)}

- 参考费用含免费范围、分区票、联票和指定导览等，按原币种标注。预约与入场不计只提供查询链接的原稿。开放时间含闭馆安排。未收录的票价不代表免费。
- 游览时长包括官方建议、明确的停留规则、导览及步道用时。保留路线、票种和时限，不把局部行程当作整个景区的游览时长。
- 行李与寄存包括禁止携带、尺寸限制和无寄存处等规定。免费存包含免费寄存柜，不计单独提供的免费存衣或婴儿车停放。柜台代存不算寄存柜。行李箱须有明确依据，拒收范围包括明确不提供任何存包服务的地点。各行可重叠，未明确的服务不推定为有或无，尺寸、票种、路线限制见各景点正文。
- 无障碍与亲子统计有专门说明的景点，含通行限制及部分区域无法进入的情况。借用数量只计已确认提供的服务，不计单纯通行、停放或咨询。免费借用仍可能需要押金或证件；仅知可借、未核实价格的项目不计免费。
- 母婴室或专用哺乳空间、仅确认允许哺乳分别统计。换尿片设施须单独核对，不从母婴室、家长室或无障碍卫生间的名称推断。
- 历史节点共 ${milestones.length} 条。${count((a) => a.details?.milestoneProperty).n} 处逐条核对百科正文，主要事件另与 Wikidata P1619 或 P571 交叉核对（${count((a) => a.details?.milestoneProperty && !a.details.milestoneYearOnly).n} 处核对到日、${count((a) => a.details?.milestoneYearOnly).n} 处核对到年）；${count((a) => a.details?.milestoneLang === 'both').n} 处将英文维基百科与另一语种正文逐条比对（${historyBreakdown}）；${count((a) => a.details?.milestoneRefs).n} 处据 ${new Set(attractions.flatMap((a) => a.details?.milestoneRefs?.map((r) => r.url) ?? [])).size} 个机构历史页面核对。区分落成、开幕、试运行、公众开放及重开等事件，保留约数、并列说法、年代区间和原始日期精度。
- 世界遗产关联共 ${heritageLinks.length} 条，涉及 ${heritageProjects.size} 项不同的名录项目，表中按景点去重统计。一个项目可包括多个景点或仅包括建筑的一部分；后续纳入的部分另标年份。名录年份不当作景点建成年份或精确到日的历史节点。
- Wiki 资料按 QID 关联，保留所用修订号；看点、到达提示和中文概况经复核整理。景点解读另行读取百科全文，核对修订号和原文片段后发布。维基导游模板中的营业时间与价格不作为官方记录。限期字段按场馆当地日期判断，过期时回退到常规说明或隐藏。

## 景观类型分布

${Object.entries(landscapeCounts).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `- ${k}${extTerms.includes(k) ? '（扩展词条）' : ''}：${v}`).join('\n')}
- 只能确定为“旅游景点”、未映射景观类型：${count((a) => !a.landscapeTypes.length).n}

## 推导规则

- **景点收录**：${rules.selection}
- **适宜月份**：${rules.climate}。热带或全年炎热/多雨的城市可能没有任何月份满足规则，页面如实显示。
- **参考费用（估算）**：${rules.cost}。
- **旅行主题**：${rules.themes.map((r) => `${r.theme}——${r.why}`).join('；')}。小组原有目的地优先使用小组素材里的主题依据。
- **景观类型扩展词条**：${extTerms.join('、')}。

## 城市实用信息

- ${cities.filter((c) => c.practical?.voyagePages.length).length} 个城市有 Wikivoyage 条目（中文 ${cityPages.filter((p) => p.lang === 'zh').length}、英文 ${cityPages.filter((p) => p.lang === 'en').length}）。Get in/抵达、Get around/周游、Sleep/住宿、Eat/饮食、Buy/购物等章节保留原文摘录。
- **${rules.practical}**
- 大城市的英文 Wikivoyage 常把住宿和餐饮放在分区子页，主条目只有概述，所以能换算价格的城市少于有章节的城市。
- OSM 住宿点：城市中心半径 2500 米内 tourism=hotel / guest_house / hostel 且有名称的要素，每城最多 16 个（酒店 10、民宿 3、青旅 3，按优先级补足）。Overpass 查询失败的城市不缓存，重跑 \`npm run data:fetch:practical\` 可增量补齐。

## 未能获取的字段

- 缺少官网参观信息：${attractions.filter((a) => !a.visit).map((a) => a.name).join('、') || '无'}。未关联目的地页：${attractions.filter((a) => !a.destination).map((a) => a.name).join('、') || '无'}。
- 景观类型暂无合适词条：${attractions.filter((a) => !a.landscapeTypes.length).map((a) => a.name).join('、') || '无'}。其他缺失字段见上表，未核实的票价、时段、时长等不补估计值。
${meta.missing.map((m) => `- ${m}`).join('\n')}
${rejectedImages.length ? `- 未使用的原始候选图（许可不符，部分已另选补图）：${rejectedImages.map((r) => `${r.name}（${r.license}）`).join('、')}` : ''}

## 来源与许可

| 来源 | 用途 | 许可 |
|---|---|---|
| Wikidata | 坐标、地址、高度、海拔、历史日期核对、国家、人口、官网、别名、类型、世界遗产、图片文件名、机场与车站 | CC0 1.0 |
| 多语种维基百科 | 城市简介、景点百科导言、中文概况、看点、景点解读、历史节点与车站路线 | CC BY-SA 4.0（署名并链接原文） |
| 维基导游 Wikivoyage | 城市指南、交通、住宿与餐饮分档、购物、景点看点与到达说明 | CC BY-SA 4.0 |
| 联合国教科文组织世界遗产中心 | [世界遗产名录](https://whc.unesco.org/en/list/xml/)与各项目页，核对项目范围、类别与列入年份 | 整理事实，逐项链接名录页 |
| 场馆、景区和管理机构官网 | 历史、开放、游览时长、预约、交通、票价、行李与无障碍服务 | 整理事实并逐处标注来源和核对日期 |
| Wikimedia Commons | 图片（每张单独记录作者与许可） | CC0 / CC BY / CC BY-SA / 公有领域 |
| Open-Meteo Historical Weather API（ERA5） | 月均气温、月降水 → 适宜月份 | CC BY 4.0 |
| World Bank Open Data（PA.NUS.PPP、PA.NUS.FCRF） | 价格水平比、参考费用估算、原文价格换算人民币 | CC BY 4.0 |
| OpenStreetMap（Overpass API） | 城市中心附近住宿点名称、类型、星级、网站 | ODbL 1.0（© OpenStreetMap contributors） |
`
await writeJSON(metaPath, meta)
await writeFile(path.join(ROOT, 'docs/DATA_REPORT.md'), report)
console.log(`已核对 ${attractions.length} 处景点，${coverage.attractions.官方参观信息.n} 处有官网参观信息。`)
