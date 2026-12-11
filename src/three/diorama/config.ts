// 城市沙盘配置：地形（高度函数）、配色、建筑密度与风格、地标。
// 重点城市（圣托里尼、北京、罗马、巴黎、悉尼、新加坡）手工调校；其余城市按数据集中的气候带、海滨/内陆、
// 高原、人口与所在大洲生成通用沙盘（规则见 README“3D 沙盘”）。模型是示意，不按真实地形比例。
import type { CityGeo, ClimateZone } from '../../lib/geo'
import { hashStr, makeNoise, smooth, lerp } from './util'

export const HALF = 5 // 底座半边长（世界单位）
export const SEABED = 0.1
export const WATER = 0.42
export const LAND = 0.64

export type LandmarkKind = 'santorini' | 'beijing' | 'rome' | 'paris' | 'sydney' | 'singapore'
export type TreeKind = 'round' | 'conifer' | 'palm' | 'pine'
export interface Exclusion {
  x: number
  z: number
  r: number
}
export interface DioramaConfig {
  slug: string
  label: string
  labelEn: string
  height: (x: number, z: number) => number
  isWater: (x: number, z: number) => boolean
  colors: { land: string; land2: string; cliff: string[]; seabed: string; water: string; waterDeep: string }
  walls: string[]
  roofs: string[]
  roofStyle: 'pitched' | 'flat' | 'mixed'
  trees: { kind: TreeKind; colors: string[]; density: number }
  density: number
  towers: number
  center: { x: number; z: number }
  gridAngle: number
  exclusions: Exclusion[]
  landmark: LandmarkKind | null
  boats: number
  /** 建筑可放置的额外条件（如圣托里尼只在火山口边缘） */
  buildable?: (x: number, z: number, h: number) => number
  mountains: boolean
  snow: boolean
  zone: ClimateZone
  continent: string
  country: string
}

export interface CityInfo {
  slug: string
  name: string
  nameEn: string
  continent: string
  country: string
  population: number | null
  geo: CityGeo | null
}

const ZONE_LAND: Record<ClimateZone, [string, string]> = {
  temperate: ['#c4caa2', '#b5bf92'],
  cold: ['#c9cbbd', '#b9bdaa'],
  arid: ['#dcc39a', '#d1b282'],
  tropical: ['#a7c287', '#94b577'],
}
const CLIFF_DEFAULT = ['#8a7f73', '#a39686', '#6f675f', '#b3a693']

function palettes(info: CityInfo, zone: ClimateZone) {
  const eastAsia = ['中国', '日本', '韩国', '香港', '中国香港'].some((c) => info.country.includes(c)) || ['beijing', 'shanghai', 'xian', 'chengdu', 'hangzhou', 'hong-kong', 'tokyo', 'kyoto', 'seoul'].includes(info.slug)
  if (zone === 'arid') return { walls: ['#e6d3ad', '#dcc195', '#efe2c6', '#d4b385'], roofs: ['#cfb289', '#bfa077'], roofStyle: 'flat' as const, tree: 'palm' as TreeKind }
  if (zone === 'tropical') return { walls: ['#f4f1ea', '#efe4cb', '#e4ece6', '#f1dccb'], roofs: ['#b2593f', '#c4bfb2', '#8f9a9c'], roofStyle: 'mixed' as const, tree: 'palm' as TreeKind }
  if (eastAsia) return { walls: ['#eceae4', '#dddbd3', '#cfcdc4', '#e6e1d4'], roofs: ['#5a6265', '#4a5154', '#6b7375'], roofStyle: 'mixed' as const, tree: 'round' as TreeKind }
  if (info.continent === '欧洲') return { walls: ['#efe6d6', '#e8d6b6', '#e2c79d', '#f3eee4'], roofs: ['#b4613f', '#a35437', '#7d878e'], roofStyle: 'pitched' as const, tree: zone === 'cold' ? ('conifer' as TreeKind) : ('round' as TreeKind) }
  if (info.continent === '北美洲' || info.continent === '南美洲') return { walls: ['#e7e4dd', '#d2d5d4', '#c3c9cb', '#ece3d3'], roofs: ['#6f777a', '#a65a3f', '#8a8f8f'], roofStyle: 'mixed' as const, tree: zone === 'cold' ? ('conifer' as TreeKind) : ('round' as TreeKind) }
  return { walls: ['#eee7da', '#e2d6c0', '#d9d4ca'], roofs: ['#a9573c', '#7d878e'], roofStyle: 'mixed' as const, tree: zone === 'cold' ? ('conifer' as TreeKind) : ('round' as TreeKind) }
}

function towersFor(pop: number | null) {
  if (!pop) return 0.15
  if (pop > 8e6) return 1
  if (pop > 3e6) return 0.65
  if (pop > 1e6) return 0.35
  return 0.12
}

const baseColors = { seabed: '#9c9580', water: '#2c6c86', waterDeep: '#173f55' }

export function buildConfig(info: CityInfo): DioramaConfig {
  const seed = hashStr(info.slug)
  const n = makeNoise(seed)
  const zone: ClimateZone = info.geo?.zone ?? 'temperate'
  const pal = palettes(info, zone)
  const common = {
    slug: info.slug,
    label: info.name,
    labelEn: info.nameEn,
    walls: pal.walls,
    roofs: pal.roofs,
    roofStyle: pal.roofStyle,
    towers: towersFor(info.population),
    gridAngle: (n(3.1, 7.7) * 0.5) as number,
    exclusions: [] as Exclusion[],
    landmark: null as LandmarkKind | null,
    mountains: !!info.geo?.highland,
    snow: zone === 'cold' || !!info.geo?.highland,
    zone,
    continent: info.continent,
    country: info.country,
  }
  const [land, land2] = ZONE_LAND[zone]
  const colors = { land, land2, cliff: CLIFF_DEFAULT, ...baseColors }
  const hills = (x: number, z: number) => n(x * 0.32 + 10, z * 0.32 + 10) * 0.16 + n(x * 1.3, z * 1.3, 2) * 0.03
  const mountain = (x: number, z: number) => (common.mountains ? smooth(-1.4, -4.6, z) * (1.1 + 0.6 * n(x * 0.5 + 3, z * 0.5)) * (0.75 + 0.25 * Math.abs(n(x * 0.9, z * 0.9))) : 0)

  const special = landmarkConfig(info.slug, n)
  if (special) return { ...common, ...special }
  if (info.slug === 'tokyo') common.exclusions = [{ x: -2.6, z: -1.6, r: 0.75 }]
  if (info.slug === 'kyoto') common.exclusions = [{ x: -1.2, z: 0.6, r: 0.8 }]

  if (info.geo?.coastal) {
    // 海滨：前方为海，弯曲的海岸线；海岸带有沙滩坡
    const ph = (seed % 628) / 100
    const zc = (x: number) => 1.1 + 0.75 * Math.sin(x * 0.55 + ph) + 0.35 * n(x * 0.4, 5)
    const height = (x: number, z: number) => {
      const d = zc(x) - z
      const shore = smooth(-0.25, 0.45, d)
      return lerp(SEABED + 0.05 * n(x, z), LAND + hills(x, z) + 0.18 * smooth(0, -4, z) + mountain(x, z), shore)
    }
    return {
      ...common,
      colors,
      height,
      isWater: (x, z) => height(x, z) < WATER,
      trees: { kind: pal.tree, colors: treeColors(zone), density: 0.5 },
      density: 1,
      center: { x: 0, z: -0.6 },
      boats: 4,
    }
  }
  // 内陆：平原或丘陵，高原城市后方有山
  const height = (x: number, z: number) => LAND + hills(x, z) * 1.3 + mountain(x, z)
  return {
    ...common,
    colors,
    height,
    isWater: () => false,
    trees: { kind: pal.tree, colors: treeColors(zone), density: 0.55 },
    density: 1,
    center: { x: 0, z: 0.3 },
    boats: 0,
  }
}

function treeColors(zone: ClimateZone) {
  if (zone === 'arid') return ['#7f8f55', '#93a062', '#6f7f4a']
  if (zone === 'tropical') return ['#4f8a4a', '#5f9a52', '#3f7a44']
  if (zone === 'cold') return ['#3f5f4a', '#4d6b52', '#5a7558']
  return ['#5f8a55', '#6f9860', '#557d4c', '#7c9a5c']
}

type SpecialCfg = Partial<DioramaConfig> & Pick<DioramaConfig, 'height' | 'isWater' | 'colors' | 'trees' | 'density' | 'center' | 'boats'>

function landmarkConfig(slug: string, n: (x: number, y: number, o?: number) => number): SpecialCfg | null {
  switch (slug) {
    case 'santorini': {
      // 火山口（caldera）：新月形岛屿，内侧是高耸的分层火山岩悬崖，中间是卡美尼小岛
      const cx = -0.6, cz = 1.9, R = 3.7
      const nk = { x: -0.4, z: 2.3 }
      const height = (x: number, z: number) => {
        const dx = x - cx, dz = z - cz
        const r = Math.hypot(dx, dz)
        const a = Math.atan2(dz, dx)
        // 西南方向留出通往外海的缺口
        const ad = Math.abs(Math.atan2(Math.sin(a - 2.35), Math.cos(a - 2.35)))
        const gap = smooth(0.62, 0.3, ad)
        const rim = R + 0.25 * n(a * 2, 1)
        const inside = smooth(rim - 0.05, rim + 0.22, r)
        const outward = Math.max(0, r - rim)
        const top = 2.15 + 0.18 * n(x * 0.6, z * 0.6) - outward * 0.32
        let h = lerp(SEABED - 0.02, Math.max(LAND - 0.05, top), inside * (1 - gap * 0.92))
        const dn = Math.hypot(x - nk.x, (z - nk.z) * 1.15)
        if (dn < 0.75) h = Math.max(h, lerp(SEABED, 0.66 + 0.12 * n(x * 3, z * 3), smooth(0.75, 0.25, dn)))
        return h
      }
      const rimR = (x: number, z: number) => Math.hypot(x - cx, z - cz)
      return {
        colors: { land: '#e4d9c4', land2: '#d3c3a6', cliff: ['#5b3b33', '#8b5d48', '#c8b79f', '#3b3534', '#a0705a', '#6e4a3c'], seabed: '#5f7478', water: '#22607f', waterDeep: '#123a52' },
        walls: ['#fbfaf6', '#f6f3ec', '#fffdf8'],
        roofs: ['#fbfaf6'],
        roofStyle: 'flat',
        height,
        isWater: (x, z) => height(x, z) < WATER,
        trees: { kind: 'round', colors: ['#7e8a52', '#93965f'], density: 0.12 },
        density: 0,
        towers: 0,
        center: { x: 2, z: -2 },
        boats: 5,
        landmark: 'santorini',
        exclusions: [],
        mountains: false,
        snow: false,
        buildable: (x, z) => {
          const r = rimR(x, z)
          return r > R + 0.15 && r < R + 1.5 ? 1 : 0
        },
      }
    }
    case 'beijing': {
      // 内陆平原：故宫（护城河、红墙黄瓦）、景山、天坛；灰瓦胡同与东侧高楼
      const moat = (x: number, z: number) => {
        const ax = Math.abs(x + 0.6), az = Math.abs(z + 0.4)
        const outer = Math.max(ax / 1.75, az / 2.25)
        return outer > 1 && outer < 1.09
      }
      const height = (x: number, z: number) => (moat(x, z) ? SEABED + 0.12 : LAND + n(x * 0.3, z * 0.3) * 0.03 + (Math.hypot(x + 0.6, z + 3.4) < 0.9 ? 0.32 * smooth(0.9, 0.1, Math.hypot(x + 0.6, z + 3.4)) : 0))
      return {
        colors: { land: '#d6ceb6', land2: '#c9c0a3', cliff: ['#8f8273', '#a5967f', '#7a6f63', '#b7a88f'], seabed: '#9c9479', water: '#557f86', waterDeep: '#36606a' },
        walls: ['#e3e0d8', '#d3d0c7', '#c9c6bd'],
        roofs: ['#5d6466', '#4e5557', '#6a7173'],
        roofStyle: 'pitched',
        height,
        isWater: moat,
        trees: { kind: 'round', colors: ['#4f6f4a', '#5d7d52', '#46644a'], density: 0.55 },
        density: 1.1,
        towers: 0.7,
        center: { x: 3.6, z: 0.5 },
        boats: 0,
        landmark: 'beijing',
        exclusions: [
          { x: -0.6, z: -0.4, r: 2.7 },
          { x: 2.7, z: 2.9, r: 1.25 },
        ],
        gridAngle: 0,
      }
    }
    case 'rome':
    case 'paris': {
      const isRome = slug === 'rome'
      const rc = isRome ? (x: number) => 0.75 * Math.sin(x * 0.62 + 0.9) - 0.2 : (x: number) => 0.85 * Math.sin(x * 0.42 - 0.4) + 0.15 * Math.sin(x * 1.3)
      const w = isRome ? 0.34 : 0.4
      const height = (x: number, z: number) => {
        const d = Math.abs(z - rc(x))
        const bank = smooth(w, w + 0.07, d)
        return lerp(SEABED + 0.08, LAND + n(x * 0.35, z * 0.35) * (isRome ? 0.12 : 0.03) + (isRome ? 0.12 * smooth(1.5, 4.5, -z) : 0), bank)
      }
      return isRome
        ? {
            colors: { land: '#c9c49c', land2: '#bdb68a', cliff: ['#9a8a74', '#b19f84', '#857664', '#c2ae8e'], seabed: '#8f8a6a', water: '#5d8577', waterDeep: '#3b6457' },
            walls: ['#e6c08a', '#dca870', '#ecd3a6', '#d99a63', '#f0e2c4'],
            roofs: ['#b4583a', '#a74f33', '#c0673f'],
            roofStyle: 'pitched',
            height,
            isWater: (x, z) => height(x, z) < WATER,
            trees: { kind: 'pine', colors: ['#4d6b3f', '#5c7a47'], density: 0.45 },
            density: 1,
            towers: 0,
            center: { x: 0, z: 0 },
            boats: 0,
            landmark: 'rome',
            exclusions: [
              { x: 2.3, z: 2.2, r: 1.15 },
              { x: -2.7, z: -2.3, r: 1.6 },
            ],
          }
        : {
            colors: { land: '#cfcbb4', land2: '#c1bea3', cliff: ['#a39a88', '#b9ae98', '#8f877a', '#c9bea6'], seabed: '#8e8b74', water: '#557a83', waterDeep: '#355a63' },
            walls: ['#ece2cc', '#e4d7bb', '#efe8d8', '#ddcfb2'],
            roofs: ['#76828b', '#6a757e', '#848f97'],
            roofStyle: 'pitched',
            height,
            isWater: (x, z) => height(x, z) < WATER,
            trees: { kind: 'round', colors: ['#6b8a55', '#7a985f', '#5f7f4e'], density: 0.45 },
            density: 1.15,
            towers: 0.1,
            center: { x: 0.5, z: -1 },
            boats: 3,
            landmark: 'paris',
            exclusions: [
              { x: -2.4, z: 1.7, r: 1.0 },
              { x: 2.2, z: -2.6, r: 0.6 },
            ],
            gridAngle: 0.35,
          }
    }
    case 'sydney': {
      // 海港：中部是港湾，南岸（后方，中央商务区）有伸入水中的便利朗角（歌剧院），西侧海港大桥连接南北两岸
      const hz = (x: number) => 0.15 + 0.25 * Math.sin(x * 0.7)
      const hw = (x: number) => 1.35 - 0.35 * Math.exp(-((x + 1.9) ** 2) / 0.8) + 0.25 * n(x * 0.5, 2)
      const height = (x: number, z: number) => {
        const d = Math.abs(z - hz(x)) - hw(x)
        let landness = smooth(-0.15, 0.35, d)
        const pen = ((x - 0.9) / 0.62) ** 2 + ((z + 1.0) / 0.95) ** 2
        if (pen < 1) landness = Math.max(landness, smooth(1, 0.55, pen))
        return lerp(SEABED, LAND + n(x * 0.4, z * 0.4) * 0.1 + 0.1 * smooth(2, 4.5, Math.abs(z)), landness)
      }
      return {
        colors: { land: '#bfc59a', land2: '#aeb684', cliff: ['#b0916b', '#c5a77e', '#987b5c', '#d0b48c'], seabed: '#7f8f86', water: '#2f7590', waterDeep: '#174a63' },
        walls: ['#ece6da', '#e0d4bf', '#d5d8d6', '#efe2cf'],
        roofs: ['#a6553c', '#b5603f', '#7e8689'],
        roofStyle: 'mixed',
        height,
        isWater: (x, z) => height(x, z) < WATER,
        trees: { kind: 'round', colors: ['#6f8a5a', '#7f9a63', '#5f7a52'], density: 0.5 },
        density: 1,
        towers: 0.9,
        center: { x: 0.4, z: -3.3 },
        boats: 6,
        landmark: 'sydney',
        exclusions: [
          { x: 0.9, z: -0.95, r: 0.8 },
          { x: -1.9, z: -1.7, r: 0.4 },
          { x: -1.9, z: -2.3, r: 0.3 },
          { x: -1.9, z: 1.3, r: 0.4 },
          { x: -1.9, z: 1.85, r: 0.3 },
        ],
        gridAngle: 0.1,
      }
    }
    case 'singapore': {
      // 滨海湾：左前方是海湾，东岸为滨海湾金沙与滨海湾花园，北岸为中央商务区高楼
      const height = (x: number, z: number) => {
        const bay = ((x + 0.9) / 3.0) ** 2 + ((z - 2.3) / 2.2) ** 2
        const sea = smooth(3.9, 4.4, z)
        const landness = Math.min(smooth(0.85, 1.05, bay), 1 - sea)
        return lerp(SEABED, LAND + n(x * 0.4, z * 0.4) * 0.05, landness)
      }
      return {
        colors: { land: '#a6c08a', land2: '#94b179', cliff: ['#9e8f78', '#b4a48a', '#8a7d6a', '#c1b196'], seabed: '#7a8f86', water: '#2f7b8a', waterDeep: '#18505e' },
        walls: ['#eef0ee', '#dfe5e6', '#f2ece0', '#d3dcde'],
        roofs: ['#b0563e', '#c8c3b6', '#8f9a9c'],
        roofStyle: 'mixed',
        height,
        isWater: (x, z) => height(x, z) < WATER,
        trees: { kind: 'palm', colors: ['#4f8a4a', '#5f9a52', '#3f7a44'], density: 0.55 },
        density: 1,
        towers: 1,
        center: { x: -1.6, z: -1.6 },
        boats: 4,
        landmark: 'singapore',
        exclusions: [
          { x: 2.55, z: 1.3, r: 1.25 },
          { x: 3.3, z: 3.5, r: 1.1 },
        ],
      }
    }
  }
  return null
}
