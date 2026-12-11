// 受控词表（摘自 07_标记表-v2）：旅行主题、景观类型层级、景点专名变体、范围不同的相关词说明
import type { TravelTheme } from './types'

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
 * key 为用户可能输入的词。
 */
export const notVariantNotes: { term: string; target: string; note: string }[] = [
  { term: '长城', target: 'mutianyu', note: '“长城”范围更广，不作为“慕田峪长城”的变体；本站目前只收录慕田峪长城一段。' },
  { term: '吴哥考古公园', target: 'angkor-wat', note: '吴哥考古公园范围比吴哥窟（吴哥寺单体）更广，不作变体；官方通票覆盖整个公园。' },
  { term: '吴哥', target: 'angkor-wat', note: '“吴哥”可能指整个吴哥考古公园；本站收录的是其中的吴哥窟（吴哥寺）。' },
  { term: '伊瓜苏瀑布', target: 'iguazu-argentina', note: '“伊瓜苏瀑布”横跨阿根廷和巴西两国，不作变体；本站收录的是阿根廷一侧的伊瓜苏国家公园。' },
  { term: '桌山国家公园', target: 'table-mountain', note: '“桌山国家公园”范围更广，不作变体；本站收录的是开普敦桌山。' },
  { term: '台北故宫', target: 'palace-museum', note: '“故宫博物院”仅指北京故宫；台北故宫博物院另行登记，本站未收录。' },
  { term: '沈阳故宫', target: 'palace-museum', note: '“故宫博物院”仅指北京故宫；沈阳故宫另行登记，本站未收录。' },
  { term: '黄山市', target: 'huangshan', note: '“黄山”作变体时仅指黄山风景区；黄山市作为目的地另行登记，本站尚未收录。' },
]

export const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
