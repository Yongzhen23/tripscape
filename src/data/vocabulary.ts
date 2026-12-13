// 受控词表（摘自 07_标记表-v2）：旅行主题、景观类型层级、景点专名变体、范围不同的相关词说明
import type { TravelTheme } from './types'

export const sourceLanguages = {
  zh: '中文', en: '英文', es: '西班牙语', pt: '葡萄牙语', fr: '法语',
  it: '意大利语', de: '德语', ca: '加泰罗尼亚语', ja: '日语',
}

/** 旅行主题：兴趣标签的取值（P1-B2、P2-B1、P3-B1 辅助筛选） */
export const travelThemes: TravelTheme[] = ['自然风光', '历史文化', '美食', '城市漫步', '户外体验', '休闲度假']

/** 景观类型层级：P3-B1 主分类。根为“自然景观 / 人文景观”，浏览分类按小组规范用四个主类 */
export interface LandscapeGroup {
  name: string // 主分类
  parent: '自然景观' | '人文景观'
  children: string[] // 子词（狭义词）
  /** 对标记表的扩展（主类或其子词为扩展词条） */
  extension?: boolean
}
export const landscapeGroups: LandscapeGroup[] = [
  { name: '自然景观', parent: '自然景观', children: ['山岳景观', '湖泊景观', '瀑布景观', '峡谷景观', '森林景观', '海滨景观'] },
  { name: '古代建筑', parent: '人文景观', children: ['宫殿建筑', '宫殿园林', '寺庙建筑', '陵墓建筑', '古代防御建筑', '城堡建筑'] },
  { name: '遗址遗迹', parent: '人文景观', children: ['考古遗址', '古城遗址'] },
  { name: '现代建筑', parent: '人文景观', children: ['剧院与演出场馆', '摩天楼与塔', '桥梁'] },
  // —— 以下为对标记表的扩展词条（爬取数据的 Wikidata 类型映射需要；README 与 DATA_REPORT 有说明）
  { name: '宗教建筑', parent: '人文景观', children: [], extension: true },
  { name: '文博场馆', parent: '人文景观', children: ['博物馆与美术馆'], extension: true },
  { name: '城市空间', parent: '人文景观', children: ['纪念地标', '广场与街区', '市场', '公园与园林', '动物园与水族馆'], extension: true },
]

/** 某个景观类型（叶子或主类本身）所属的主分类 */
export function landscapeGroupOf(term: string): LandscapeGroup | undefined {
  return landscapeGroups.find((g) => g.name === term || g.children.includes(term))
}

/** 景观类型的完整路径，例如 “人文景观 › 古代建筑 › 宫殿建筑” */
export function landscapePath(term: string): string[] {
  const g = landscapeGroupOf(term)
  if (!g) return [term]
  if (g.name === '自然景观') return term === g.name ? ['自然景观'] : ['自然景观', term]
  return term === g.name ? ['人文景观', g.name] : ['人文景观', g.name, term]
}

/**
 * 字面相近但范围不同、标记表明确“不作变体”的词。搜索时给出说明，避免误以为是同一对象。
 * targets 只用于引导到相关景点，空数组表示站内没有收录这个地方。
 */
const angkor = ['angkor-wat', 'angkor-thom', 'bayon', 'banteay-srei', 'baphuon', 'ta-prohm']
export const notVariantNotes: { term: string; targets: string[]; note: string; area?: 'angkor' | 'acropolis' }[] = [
  { term: '长城', targets: ['mutianyu'], note: '长城有多个游览段。本站只收录了慕田峪长城，开放时间和票价仅适用于这一段。' },
  ...['八达岭', '居庸关', '金山岭', '司马台'].map((section) => ({
    term: `${section}长城`, targets: [], note: `本站未收录${section}长城。慕田峪长城的参观安排不适用于${section}段。`,
  })),
  { term: '西海大峡谷', targets: ['huangshan'], note: '西海大峡谷位于黄山风景区西部。以下为黄山景区资料，峡谷开放日期另行公告，观光缆车另收费。' },
  ...['恩施', '张家界', '雅鲁藏布', '雅鲁藏布江', '太行', '太行山', '浙西', '金口河', '通灵', '天山', '长江三峡', '铜仁', '南江', '独山子'].map((place) => ({
    term: `${place}大峡谷`, targets: [], note: `本站未收录${place}大峡谷。美国大峡谷国家公园的参观资料不适用于这里。`,
  })),
  { term: '大峡谷西缘', targets: [], note: '大峡谷西缘（Grand Canyon West）与大峡谷国家公园分属不同管理区域。本站未收录西缘的票价和交通。' },
  { term: '大峡谷玻璃桥', targets: [], note: '本站未收录大峡谷玻璃桥。美国大峡谷国家公园的参观资料不适用于玻璃桥。' },
  { term: 'grand canyon west', targets: [], note: '本站未收录大峡谷西缘（Grand Canyon West），不能套用大峡谷国家公园的票价和交通。' },
  { term: '吴哥考古公园', targets: angkor, area: 'angkor', note: '吴哥考古公园包含吴哥窟、吴哥城等多处遗址。通票可用于多个遗址，各处开放时间不同。' },
  { term: '吴哥', targets: angkor, area: 'angkor', note: '“吴哥”可能指整个吴哥考古公园。吴哥窟（吴哥寺）与吴哥城是其中两处不同的遗址。' },
  { term: '雅典卫城', targets: ['parthenon', 'erechtheion', 'temple-of-athena-nike'], area: 'acropolis', note: '雅典卫城是遗址区。帕特农神庙、厄瑞克忒翁神庙和胜利女神神庙共用卫城入场票。' },
  { term: '卫城博物馆', targets: [], note: '本站未收录卫城博物馆。雅典卫城遗址区的门票和开放时间不适用于这座博物馆。' },
  { term: '伊瓜苏瀑布', targets: ['iguazu-argentina'], note: '伊瓜苏瀑布横跨阿根廷和巴西。本站收录了阿根廷一侧的伊瓜苏国家公园。' },
  { term: '巴西侧伊瓜苏瀑布', targets: [], note: '本站未收录伊瓜苏瀑布巴西侧的参观资料。阿根廷侧的门票和开放时间不适用于巴西侧。' },
  { term: '桌山国家公园', targets: ['table-mountain-national-park'], note: '桌山国家公园与开普敦桌山分别收录。开普角、巨石滩等区域单独收费，桌山缆车票价不适用于整个国家公园。' },
  { term: '台北故宫', targets: [], note: '本站未收录台北故宫博物院。北京故宫博物院的开放时间和票价不适用于台北故宫。' },
  { term: '沈阳故宫', targets: [], note: '本站未收录沈阳故宫。北京故宫博物院的开放时间和票价不适用于沈阳故宫。' },
  { term: '黄山市', targets: [], note: '本站未收录黄山市的城市页。“黄山”在本站指黄山风景区。' },
]

export const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
