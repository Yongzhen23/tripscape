// 爬取数据（scripts/data → src/data/generated/*.json）的类型声明与读取。
// 由 npm run data:fetch && npm run data:build 生成；字段均带来源、许可与检索日期。
// 前端读取“核心数据”（scripts/data/split.mjs 生成）：practical 只保留对比/推荐用的摘要，完整实用信息按城市从 /data/practical/<slug>.json 按需加载（见 lib/practical.ts）。
import citiesJson from './generated/cities.core.json'
import attractionsJson from './generated/attractions.core.json'
import extraPhotos from './generated/attraction-photos.json'
import extraCityPhotos from './generated/city-photos.json'
import metaJson from './generated/meta.json'
import type { ClimateData, Coord, CostEstimate, DataSourceRef, ExternalSummary, Practical, TravelTheme } from './types'

export interface GenImage {
  src: string
  thumb: string
  width: number
  height: number
  alt: string
  work: string
  author: string
  license: string
  licenseUrl: string | null
  pageUrl: string
  source: string
  retrievedAt: string
}
export interface GenCountry {
  qid: string
  name: string
  nameEn: string | null
  iso3: string | null
  wikidataContinents: string[]
}
export interface GenFactSource {
  name: string
  license?: string
  licenseUrl?: string
  url?: string
  retrievedAt: string
}
export interface GenCity {
  qid: string
  slug: string
  group: string | null
  name: string
  nameLang: string
  nameEn: string | null
  aliases: { zh: string[]; en: string[] }
  description: string | null
  country: GenCountry | null
  continent: string
  coord: Coord | null
  population: { value: number; year: number | null } | null
  website: string | null
  summary: ExternalSummary | null
  guide: ExternalSummary | null
  image: GenImage | null
  climate: (ClimateData & { suitableMonths: number[]; derived: true; rule: string }) | null
  cost: CostEstimate | null
  practical: Practical | null
  themes: { theme: TravelTheme; why: string; evidence: string[] }[]
  attractions: string[]
  sources: { facts: GenFactSource; continent: GenFactSource }
}
export interface GenAttraction {
  qid: string
  slug: string
  group: string | null
  selection: string
  name: string
  nameLang: string
  nameEn: string | null
  aliases: { zh: string[]; en: string[] }
  description: string | null
  wikidataTypes: string[]
  landscapeTypes: string[]
  landscapeGeneric: boolean
  themes: { theme: TravelTheme; why: string }[]
  worldHeritage: boolean
  country: GenCountry | null
  coord: Coord | null
  city: string | null
  cityDistanceKm: number | null
  website: string | null
  sitelinks: number
  summary: ExternalSummary | null
  image: GenImage | null
  sources: { facts: GenFactSource }
}
export interface GenMeta {
  retrievedAt: string
  generatedAt: string
  counts: { cities: number; attractions: number; byContinent: Record<string, number>; imagesMB: number }
  sources: Record<string, DataSourceRef | { name: string; license: string; licenseUrl: string }>
  rules: { selection: string; climate: string; cost: string; practical?: string; themes: { theme: string; why: string }[]; landscapeExtensions: string[]; landscapeGroups: Record<string, string> }
  missing: string[]
}

const cityPhotoByQid: Record<string, GenImage> = extraCityPhotos
export const genCities = (citiesJson as unknown as GenCity[]).map((c) =>
  cityPhotoByQid[c.qid] ? { ...c, image: cityPhotoByQid[c.qid] } : c,
)
const photoByQid: Record<string, GenImage> = extraPhotos
export const genAttractions = (attractionsJson as unknown as GenAttraction[]).map((a) =>
  a.image || !photoByQid[a.qid] ? a : { ...a, image: photoByQid[a.qid] },
)
export const genMeta = metaJson as unknown as GenMeta
