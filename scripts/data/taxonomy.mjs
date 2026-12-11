// Wikidata instance-of（P31，经 P279* 上溯）→ 标记表景观类型的映射。
// 按顺序匹配，越靠前越具体；一个景点最多保留 2 个景观类型。
// ext: true 表示该词是本轮对小组标记表“景观类型”的扩展词条（见 README 与 src/data/vocabulary.ts）。
export const LANDSCAPE_RULES = [
  // —— 自然景观（标记表原有子词）
  { qid: 'Q34038', term: '瀑布景观' }, // waterfall
  { qid: 'Q150784', term: '峡谷景观' }, // canyon
  { qid: 'Q169358', term: '峡谷景观' }, // gorge
  { qid: 'Q8502', term: '山岳景观' }, // mountain
  { qid: 'Q23397', term: '湖泊景观' }, // lake
  { qid: 'Q4421', term: '森林景观' }, // forest
  { qid: 'Q40080', term: '海滨景观' }, // beach
  { qid: 'Q39594', term: '海滨景观' }, // bay
  { qid: 'Q46169', term: '自然景观' }, // national park
  { qid: 'Q179049', term: '自然景观' }, // nature reserve
  // —— 人文景观 › 古代建筑 / 遗址遗迹（原有子词）
  { qid: 'Q16560', term: '宫殿建筑' }, // palace
  { qid: 'Q162875', term: '陵墓建筑' }, // mausoleum
  { qid: 'Q381885', term: '陵墓建筑' }, // tomb
  { qid: 'Q12516', term: '陵墓建筑' }, // pyramid
  { qid: 'Q44539', term: '寺庙建筑' }, // temple
  { qid: 'Q5393308', term: '寺庙建筑' }, // Buddhist temple
  { qid: 'Q842402', term: '寺庙建筑' }, // Hindu temple
  { qid: 'Q845945', term: '寺庙建筑' }, // Shinto shrine
  { qid: 'Q57821', term: '古代防御建筑' }, // fortification
  { qid: 'Q16748868', term: '古代防御建筑' }, // city walls
  { qid: 'Q15661340', term: '古城遗址' }, // ancient city
  { qid: 'Q839954', term: '考古遗址' }, // archaeological site
  { qid: 'Q109607', term: '考古遗址' }, // ruins
  // —— 扩展词条（对标记表的扩展）
  { qid: 'Q23413', term: '城堡建筑', ext: true }, // castle
  { qid: 'Q16970', term: '宗教建筑', ext: true }, // church building
  { qid: 'Q32815', term: '宗教建筑', ext: true }, // mosque
  { qid: 'Q34627', term: '宗教建筑', ext: true }, // synagogue
  { qid: 'Q24398318', term: '宗教建筑', ext: true }, // religious building
  { qid: 'Q33506', term: '博物馆与美术馆', ext: true }, // museum
  { qid: 'Q207694', term: '博物馆与美术馆', ext: true }, // art museum
  { qid: 'Q1007870', term: '博物馆与美术馆', ext: true }, // art gallery
  { qid: 'Q153562', term: '剧院与演出场馆', ext: true }, // opera house
  { qid: 'Q24354', term: '剧院与演出场馆', ext: true }, // theatre building
  { qid: 'Q11303', term: '摩天楼与塔', ext: true }, // skyscraper
  { qid: 'Q12518', term: '摩天楼与塔', ext: true }, // tower
  { qid: 'Q12280', term: '桥梁', ext: true }, // bridge
  { qid: 'Q4989906', term: '纪念地标', ext: true }, // monument
  { qid: 'Q5003624', term: '纪念地标', ext: true }, // memorial
  { qid: 'Q174782', term: '广场与街区', ext: true }, // square
  { qid: 'Q79007', term: '广场与街区', ext: true }, // street
  { qid: 'Q15243209', term: '广场与街区', ext: true }, // historic district
  { qid: 'Q37654', term: '市场', ext: true }, // market
  { qid: 'Q1107656', term: '公园与园林', ext: true }, // garden
  { qid: 'Q22698', term: '公园与园林', ext: true }, // park
  { qid: 'Q43501', term: '动物园与水族馆', ext: true }, // zoo
  { qid: 'Q2281788', term: '动物园与水族馆', ext: true }, // public aquarium
  // —— 只说明“是旅游景点”，不对应具体景观类型
  { qid: 'Q570116', term: null }, // tourist attraction
]

/** 景观类型 → 标记表主分类（扩展词条也挂到相应主分类或扩展主分类下） */
export const LANDSCAPE_GROUP = {
  山岳景观: '自然景观', 湖泊景观: '自然景观', 瀑布景观: '自然景观', 峡谷景观: '自然景观', 森林景观: '自然景观', 海滨景观: '自然景观', 自然景观: '自然景观',
  宫殿建筑: '古代建筑', 陵墓建筑: '古代建筑', 寺庙建筑: '古代建筑', 古代防御建筑: '古代建筑', 城堡建筑: '古代建筑',
  考古遗址: '遗址遗迹', 古城遗址: '遗址遗迹',
  宗教建筑: '宗教建筑', 博物馆与美术馆: '文博场馆',
  剧院与演出场馆: '现代建筑', 摩天楼与塔: '现代建筑', 桥梁: '现代建筑',
  纪念地标: '城市空间', 广场与街区: '城市空间', 市场: '城市空间', 公园与园林: '城市空间', 动物园与水族馆: '城市空间',
}

/** 出现这些类型（且没有任何正向类型）时排除：行政区、聚落、组织、高校、车站、机场、河流、体育俱乐部、公司等 */
export const NEGATIVE_CLASSES = [
  'Q486972', // human settlement
  'Q56061', // administrative territorial entity
  'Q4830453', // business
  'Q847017', // sports club
  'Q3918', // university
  'Q2385804', // educational institution
  'Q55488', // railway station
  'Q928830', // metro station
  'Q1248784', // airport
  'Q4022', // river
  'Q165', // sea
  'Q16917', // hospital
  'Q5', // human
]

/**
 * 旅行主题推导规则（可解释、写入数据的 evidence 中）：
 * 依据该城市收录景点的景观类型、世界遗产身份、Wikidata 类型推导。
 */
export const THEME_RULES = [
  { theme: '自然风光', anyTerms: ['山岳景观', '湖泊景观', '瀑布景观', '峡谷景观', '森林景观', '海滨景观', '自然景观'], min: 1, why: '收录景点中有自然景观类景点' },
  { theme: '历史文化', anyTerms: ['宫殿建筑', '陵墓建筑', '寺庙建筑', '古代防御建筑', '城堡建筑', '考古遗址', '古城遗址', '宗教建筑', '博物馆与美术馆'], min: 2, orHeritage: true, why: '收录景点中至少 2 处为古代建筑、遗址遗迹、宗教建筑或博物馆，或含世界遗产' },
  { theme: '城市漫步', anyTerms: ['广场与街区', '市场', '公园与园林', '桥梁', '纪念地标'], min: 2, why: '收录景点中至少 2 处为广场街区、公园、桥梁或纪念地标等城市空间' },
  { theme: '户外体验', anyTerms: ['山岳景观', '峡谷景观', '森林景观', '自然景观'], min: 1, why: '收录景点中有可徒步游览的山岳、峡谷、森林或国家公园' },
  { theme: '休闲度假', anyTerms: ['海滨景观'], min: 1, why: '收录景点中有海滩/海湾' },
  { theme: '美食', anyTerms: ['市场'], min: 1, why: '收录景点中有市场类景点' },
]
