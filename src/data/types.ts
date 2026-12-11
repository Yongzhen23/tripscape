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
}

export interface ThemeEvidence {
  theme: TravelTheme
  /** 依据：素材编号 + 原文摘句 */
  sourceId: string
  quote: string
}

export interface FoodItem {
  id: string // R0058
  name: string // 页面显示名
  kind: '特色美食' | '饮食街区' | '饮食文化' // 内容类型
  paragraphs: string[]
  destination: string // destination slug
}

export interface Destination {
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
  /** 适宜月份：素材未给出季节或气候信息时为 null（页面隐藏，对比表显示“未收录”） */
  suitableMonths: null | { months: number[]; sourceId: string }
  /** 参考费用：素材未收录，统一为 null */
  referenceCost: null
  /** 封面：借用关联景点照片（标注作者许可）；无图片时为 null，使用排版封面 */
  coverPhotoId: string | null
  attractions: string[] // attraction slugs（P2.1-B5）
  transport: { id: string; title: string; paragraphs: string[] }
  food: FoodItem
}

export interface Attraction {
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
