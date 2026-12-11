// 内容数据类型：字段名对应作业 2 内容元数据（描述 / 结构 / 管理元数据）

/** 旅行主题（标记表“旅行主题”维度，兴趣标签的取值） */
export type TravelTheme = '自然风光' | '历史文化' | '美食' | '城市漫步' | '户外体验' | '休闲度假'

/** 一项素材（R0001–R0060），保留管理元数据 */
export interface SourceItem {
  id: string // R0001
  title: string // 内容名称
  contentType: string // 内容类型（标记表优选术语）
  org: string // 作者或提供机构（页面以“信息来源”展示）
  sourceTitle: string // 来源页标题或作品名
  url: string // 来源链接
  /** 来源更新日期；素材交接清单中均为“未提供”，页面显示“来源未标注”，不用采集日期代替 */
  updated: string | null
  accessed: string // 本次查阅日期（≠ 更新时间）
  license: string // 使用许可
  licenseUrl?: string
  author?: string // 图片作者
  language: string
  note?: string
}

export interface Photo {
  id: string // R0002
  src: string // /images/R0002.webp
  thumb: string // /images/R0002-800.webp
  alt: string
  work: string // 作品名（Commons 文件名）
  author: string
  license: string
  licenseUrl: string
  pageUrl: string // Commons 文件页
  width: number
  height: number
  /** 缩略图 / 大图的实际宽度（用于 srcset）；缺省为 800 / 1600 */
  thumbWidth?: number
  srcWidth?: number
}

export interface ThemeEvidence {
  theme: TravelTheme
  /** 小组素材依据：素材编号 + 原文摘句 */
  sourceId?: string
  quote?: string
  /** 爬取数据的推导依据（规则说明 + 作为证据的景点 slug） */
  why?: string
  evidence?: string[]
}

export interface FoodItem {
  id: string // R0058
  name: string // 页面显示名
  kind: '特色美食' | '饮食街区' | '饮食文化' // 内容类型
  paragraphs: string[]
  destination: string // destination slug
}

/** 外部来源摘要（维基百科 / 维基导游，CC BY-SA 4.0） */
export interface ExternalSummary {
  text: string
  lang: 'zh' | 'en'
  title: string
  source: string
  url: string
  license: string
  licenseUrl: string
  revisionTimestamp: string | null
  retrievedAt: string
}

export interface DataSourceRef {
  name: string
  url: string
  license: string
  licenseUrl: string
  apiUrl?: string
  retrievedAt: string
}

/** 适宜月份：小组素材（均未收录）或依据气候数据推导 */
export interface SuitableMonths {
  months: number[]
  sourceId?: string
  derived?: boolean
  rule?: string
  source?: DataSourceRef
}

export interface ClimateData {
  monthlyMeanTempC: number[]
  monthlyPrecipMm: number[]
  gridPoint: { lat: number; lon: number; elevation: number }
  source: DataSourceRef
}

/** 参考费用（估算）：每人每天、人民币 */
export interface CostEstimate {
  estimated: true
  currency: 'CNY'
  basis: string
  includes: string
  excludes: string
  dailyLow: number
  dailyHigh: number
  priceLevelRatio: number
  relativeToBase: number
  level: '较低' | '中等' | '较高' | '高'
  dataYear: number
  baseYear: number
  formula: string
  assumption: string
  source: DataSourceRef
}

export interface Coord {
  lat: number
  lon: number
}

/** 小组整理的目的地（group-authored，原 5 个实例） */
export interface GroupDestination {
  code: string // P2.1-01
  slug: string
  name: string
  latin: string
  country: string
  continent: string
  overviewId: string // R0046
  overview: string[]
  summary: string
  themes: ThemeEvidence[]
  /** 适宜月份：素材未给出季节或气候信息时为 null */
  suitableMonths: null | SuitableMonths
  /** 参考费用：素材未收录，统一为 null */
  referenceCost: null
  /** 封面：借用关联景点照片（标注作者许可）；无图片时为 null */
  coverPhotoId: string | null
  attractions: string[] // attraction slugs（P2.1-B5）
  transport: { id: string; title: string; paragraphs: string[] }
  food: FoodItem
}

/** 站内目的地（小组内容 + 爬取数据合并；小组内容优先，爬取内容作为补充字段） */
export interface Destination {
  code: string
  slug: string
  name: string
  latin: string
  country: string
  continent: string
  summary: string
  themes: ThemeEvidence[]
  suitableMonths: null | SuitableMonths
  coverPhotoId: string | null
  attractions: string[]
  /** 是否含小组整理内容 */
  groupAuthored: boolean
  // —— 小组素材（仅原 5 个目的地）
  overviewId?: string
  overview?: string[]
  transport?: { id: string; title: string; paragraphs: string[] }
  food?: FoodItem
  // —— 爬取数据
  qid?: string
  aliases: string[]
  coord?: Coord | null
  population?: { value: number; year: number | null } | null
  website?: string | null
  wiki?: ExternalSummary | null
  voyage?: ExternalSummary | null
  climate?: ClimateData | null
  cost: CostEstimate | null
  /** 实用旅行信息（抵达 / 市内交通 / 住宿 / 餐饮 / 预算分档），缺失为 null */
  practical: Practical | null
  /** 本对象用到的来源编号（sources.ts 中的键） */
  sourceIds: { id: string; role: string }[]
}

/** 小组整理的景点（group-authored，原 15 个实例） */
export interface GroupAttraction {
  code: string // P3.1-01
  slug: string
  name: string // 优选术语
  variants: string[] // 标记表变体
  landscapeTypes: string[] // 景观类型（最贴切的子词）
  themes: TravelTheme[]
  country: string
  location: string // 地理归属（来自概况正文）
  destination: string | null // 有目的地页时的 slug
  overviewId: string
  overview: string[]
  summary: string
  photoId: string
  officialId: string
  guide: {
    /** 预约要求：仅写素材里说到的内容 */
    booking: string
    /** 游览建议：摘自概况素材正文 */
    tips: string[]
    /** 参考费用相关的适用条件（素材里有说明时） */
    feeNote?: string
  }
}

/** 站内景点（小组内容 + 爬取数据合并） */
export interface Attraction {
  code: string
  slug: string
  name: string
  /** 标记表变体 + Wikidata 别名（只用于搜索匹配） */
  variants: string[]
  landscapeTypes: string[]
  themes: TravelTheme[]
  /** 爬取景点的主题推导依据 */
  themeNotes?: { theme: TravelTheme; why: string }[]
  country: string
  location: string
  destination: string | null
  summary: string
  photoId: string | null
  groupAuthored: boolean
  // —— 小组素材
  overviewId?: string
  overview?: string[]
  officialId?: string
  guide?: GroupAttraction['guide']
  // —— 爬取数据
  qid?: string
  nameEn?: string | null
  coord?: Coord | null
  cityDistanceKm?: number | null
  worldHeritage?: boolean
  website?: string | null
  wiki?: ExternalSummary | null
  sourceIds: { id: string; role: string }[]
}

// ---------------- 实用旅行信息（补充 1：Wikivoyage 章节 / Wikidata 交通枢纽 / OSM 住宿点 / 原文价格分档） ----------------
export interface VoyagePage {
  lang: 'zh' | 'en'
  title: string
  url: string
  revid: number | null
  name: string
  license: string
  licenseUrl: string
  retrievedAt: string
}
export interface TransportSection {
  title: string
  intro: string | null
  modes: { title: string; text: string | null; url: string }[]
  url: string
  lang: 'zh' | 'en'
  page: VoyagePage
}
export interface PriceExample {
  name: string
  price: string
  currency: string
}
export interface PriceTier {
  key: 'budget' | 'mid' | 'splurge'
  label: '经济' | '舒适' | '高端'
  title: string
  url: string
  summary: string | null
  priceSnippets: string[]
  /** 可换算价格的条目数 */
  n: number
  /** 下限中位数（人民币，按 World Bank 汇率换算，取整到 10 元）；条目 < 2 时为 null */
  medianCNY: number | null
  examples: PriceExample[]
  listings: { name: string; price: string | null; url: string | null }[]
}
export interface PricedSection {
  lang: 'zh' | 'en'
  page: VoyagePage
  title: string
  url: string
  intro: string | null
  priceSnippets: string[]
  tiers: PriceTier[]
  untiered: { n: number; medianCNY: number; minCNY: number; maxCNY: number; examples: PriceExample[] } | null
  listings: { name: string; price: string | null; url: string | null; address: string | null }[]
  listingCount: number
}
export interface Hub {
  qid: string
  name: string
  nameEn: string | null
  iata?: string
  sitelinks: number
  url: string
}
export interface LodgingItem {
  osm: string
  name: string
  nameLocal: string
  nameEn: string | null
  type: 'hotel' | 'guest_house' | 'hostel'
  stars: number | null
  website: string | null
  wikidata: string | null
  lat: number | null
  lon: number | null
}
export interface Practical {
  /** true：核心数据里的精简版（长文本与条目列表已去掉），完整版见 /data/practical/<slug>.json */
  lite?: boolean
  voyagePages: VoyagePage[]
  getIn: TransportSection | null
  getAround: TransportSection | null
  buy: { title: string; url: string; intro: string | null; lang: 'zh' | 'en'; page: VoyagePage } | null
  sleep: PricedSection | null
  eat: PricedSection | null
  dailyBudget: { text: string; section: string; url: string; lang: 'zh' | 'en' }[]
  fx: { note: string; currency: string; source: DataSourceRef } | null
  priceRule: string
  hubs: { airports: Hub[]; stations: Hub[]; source: { name: string; license: string; licenseUrl: string; note: string; retrievedAt: string } }
  lodging: {
    total: number
    counts: { hotel: number; guest_house: number; hostel: number }
    radiusM: number
    items: LodgingItem[]
    osmBase: string | null
    source: DataSourceRef & { attribution: string }
    note: string
  } | null
}
