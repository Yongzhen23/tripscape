// 植被与自然景观配置：按城市（重点城市按实景特征）或气候带挑选 Kenney CC0 模型，并规划成片的树林、灌木、草丛、花、礁石与船。
// 树叶颜色按物种设定（模型叶片部件单独着色），例如樱花粉、橄榄灰绿、伞松深绿。
import type { DioramaConfig, Exclusion } from './config'
import { HALF, WATER } from './config'
import type { Lot } from './parts'
import { hashStr, makeNoise, mulberry32, pickOne, range } from './util'

export interface Species {
  model: string
  /** 叶片颜色候选 */
  leaf: string[]
  /** 尺寸（高度，世界单位）范围 */
  h: [number, number]
  /** 横向缩放（细高的柏树 < 1） */
  sx?: number
  weight: number
}
export interface Flora {
  trees: Species[]
  /** 树林斑块覆盖率与散植密度 */
  forest: number
  scatter: number
  /** 行道树（沿街区） */
  street?: Species
  bushes: number
  grass: number
  flowers: string[]
  rocks: number
  boats: { ship: number; row: number }
  lanterns: boolean
}

const S = {
  oak: (leaf: string[], w = 1): Species => ({ model: 'nature/tree_oak', leaf, h: [0.32, 0.5], weight: w }),
  round: (leaf: string[], w = 1): Species => ({ model: 'nature/tree_default', leaf, h: [0.3, 0.46], weight: w }),
  detailed: (leaf: string[], w = 1): Species => ({ model: 'nature/tree_detailed', leaf, h: [0.34, 0.52], weight: w }),
  fat: (leaf: string[], w = 1): Species => ({ model: 'nature/tree_fat', leaf, h: [0.28, 0.42], weight: w }),
  umbrella: (w = 1): Species => ({ model: 'nature/tree_plateau', leaf: ['#3f5a36', '#4a6640'], h: [0.42, 0.58], weight: w }),
  cypress: (w = 1): Species => ({ model: 'nature/tree_cone', leaf: ['#2f4a33', '#38553a'], h: [0.42, 0.62], sx: 0.45, weight: w }),
  poplar: (leaf: string[], w = 1): Species => ({ model: 'nature/tree_tall', leaf, h: [0.45, 0.66], weight: w }),
  pine: (w = 1): Species => ({ model: 'nature/tree_pineTallA_detailed', leaf: ['#2f5541', '#365e47'], h: [0.5, 0.8], weight: w }),
  pineRound: (w = 1): Species => ({ model: 'nature/tree_pineRoundC', leaf: ['#3a5f45', '#2f5340'], h: [0.36, 0.55], weight: w }),
  snowPine: (w = 1): Species => ({ model: 'holiday/tree-snow-a', leaf: ['#ffffff'], h: [0.45, 0.7], weight: w }),
  palm: (w = 1): Species => ({ model: 'nature/tree_palmTall', leaf: ['#5d8f45', '#6b9a4c'], h: [0.5, 0.75], weight: w }),
  palmShort: (w = 1): Species => ({ model: 'nature/tree_palmDetailedShort', leaf: ['#5f9448', '#4f8540'], h: [0.32, 0.48], weight: w }),
  palmBend: (w = 1): Species => ({ model: 'nature/tree_palmBend', leaf: ['#5d8f45'], h: [0.45, 0.62], weight: w }),
  olive: (w = 1): Species => ({ model: 'nature/tree_small', leaf: ['#8a9670', '#7d8a66', '#97a07b'], h: [0.2, 0.3], weight: w }),
  sakura: (w = 1): Species => ({ model: 'nature/tree_fat', leaf: ['#f2b8c6', '#eaa6b8', '#f6c9d3'], h: [0.3, 0.42], weight: w }),
  eucalyptus: (w = 1): Species => ({ model: 'nature/tree_tall', leaf: ['#7f9a7a', '#8aa585', '#6f8c6c'], h: [0.5, 0.75], weight: w }),
}
const GREEN = ['#5f8a4f', '#6c9658', '#557f48', '#78a060']
const DRY = ['#8b9a5a', '#9aa666', '#7d8c50']

export function floraFor(cfg: DioramaConfig): Flora {
  const base: Flora = { trees: [], forest: 0.5, scatter: 0.4, bushes: 1, grass: 1, flowers: ['nature/flower_redA', 'nature/flower_yellowA'], rocks: 1, boats: { ship: 0, row: 0 }, lanterns: true }
  const water = cfg.boats > 0
  switch (cfg.slug) {
    case 'santorini':
      // 实景：干燥的火山岛，植被稀疏，零星橄榄树与柏树、灌木；海面有帆船
      return { ...base, trees: [S.olive(3), S.cypress(1)], forest: 0.05, scatter: 0.28, bushes: 1.2, grass: 0.5, flowers: ['nature/flower_purpleA'], rocks: 1.6, boats: { ship: 4, row: 2 } }
    case 'beijing':
      // 槐树、柳树（以浅黄绿色圆冠阔叶树表现）、松柏；景山成片树林
      return { ...base, trees: [S.oak(['#5c7d48', '#678a52'], 2), S.detailed(['#93b060', '#a2bb6a'], 1.5), S.pineRound(1)], forest: 0.4, scatter: 0.45, street: S.round(['#6a8c50', '#7a9858']), rocks: 0.5, boats: { ship: 0, row: 0 } }
    case 'rome':
      return { ...base, trees: [S.umbrella(3), S.cypress(2), S.oak(GREEN, 1)], forest: 0.35, scatter: 0.5, street: S.umbrella(), flowers: ['nature/flower_redA'], boats: { ship: 0, row: 0 } }
    case 'paris':
      // 塞纳河沿岸与林荫大道的行道树（悬铃木以浅绿圆冠表现）
      return { ...base, trees: [S.round(['#7a9a5a', '#86a565'], 2), S.oak(GREEN, 1)], forest: 0.25, scatter: 0.3, street: S.round(['#7c9c5c', '#8aa866']), boats: { ship: 1, row: 2 } }
    case 'sydney':
      return { ...base, trees: [S.eucalyptus(3), S.palmShort(1), S.round(DRY, 1)], forest: 0.5, scatter: 0.4, street: S.palmShort(), rocks: 1.4, boats: { ship: 4, row: 2 } }
    case 'singapore':
      return { ...base, trees: [S.palm(2), S.palmShort(2), S.detailed(['#3f7a3a', '#4b8742'], 2), S.fat(['#3d7238', '#4a8040'], 1)], forest: 0.65, scatter: 0.5, street: S.palm(), grass: 1.4, boats: { ship: 3, row: 1 } }
    case 'tokyo':
    case 'kyoto':
    case 'seoul':
      return { ...base, trees: [S.sakura(2), S.pineRound(2), S.round(GREEN, 1)], forest: cfg.slug === 'kyoto' ? 0.6 : 0.35, scatter: 0.4, street: S.sakura(), flowers: ['nature/flower_purpleA', 'nature/flower_redA'], boats: { ship: water ? 2 : 0, row: water ? 1 : 0 } }
  }
  const boats = { ship: water ? 3 : 0, row: water ? 2 : 0 }
  switch (cfg.zone) {
    case 'arid':
      return { ...base, trees: [S.palm(2), S.palmBend(1), S.olive(2)], forest: 0.12, scatter: 0.35, street: S.palmShort(), bushes: 0.7, grass: 0.3, flowers: ['nature/flower_yellowA'], rocks: 1.5, boats }
    case 'tropical':
      return { ...base, trees: [S.palm(2), S.palmShort(2), S.detailed(['#3f7a3a', '#4b8742'], 2)], forest: 0.55, scatter: 0.5, street: S.palm(), grass: 1.3, boats }
    case 'cold':
      return { ...base, trees: [S.pine(2), S.snowPine(1), S.pineRound(1), S.poplar(['#c9a54a', '#b88f3e'], 0.6)], forest: 0.55, scatter: 0.35, street: S.pineRound(), grass: 0.6, boats }
    default:
      if (cfg.continent === '欧洲') return { ...base, trees: [S.oak(GREEN, 2), S.round(GREEN, 2), S.cypress(cfg.country === '意大利' || cfg.country === '希腊' ? 1.5 : 0.3), S.pineRound(1)], forest: 0.4, scatter: 0.4, street: S.round(GREEN), boats }
      if (cfg.continent === '亚洲') return { ...base, trees: [S.round(GREEN, 2), S.pineRound(1.5), S.sakura(0.4)], forest: 0.45, scatter: 0.4, street: S.round(GREEN), boats }
      return { ...base, trees: [S.oak(GREEN, 2), S.poplar(GREEN, 1), S.pineRound(1)], forest: 0.4, scatter: 0.4, street: S.round(GREEN), boats }
  }
}

export interface Placed {
  model: string
  x: number
  y: number
  z: number
  h: number
  sx: number
  rot: number
  leaf?: string
}

const near = (x: number, z: number, ex: Exclusion[], pad = 0) => ex.some((e) => (x - e.x) ** 2 + (z - e.z) ** 2 < (e.r + pad) ** 2)
const onLot = (x: number, z: number, lots: Lot[]) => lots.some((l) => Math.abs(l.x - x) < l.w * 0.65 + 0.04 && Math.abs(l.z - z) < l.d * 0.65 + 0.04)

function slopeAt(cfg: DioramaConfig, x: number, z: number) {
  const e = 0.08
  return Math.abs(cfg.height(x + e, z) - cfg.height(x - e, z)) + Math.abs(cfg.height(x, z + e) - cfg.height(x, z - e))
}

/** 规划全部植被、礁石、草花：返回按模型分组的实例 */
export function planNature(cfg: DioramaConfig, flora: Flora, lots: Lot[], scale: number): Placed[] {
  const r = mulberry32(hashStr(cfg.slug) + 101)
  const noise = makeNoise(hashStr(cfg.slug) + 77)
  const out: Placed[] = []
  const total = flora.trees.reduce((s, t) => s + t.weight, 0)
  const pickSpecies = () => {
    let k = r() * total
    for (const t of flora.trees) if ((k -= t.weight) <= 0) return t
    return flora.trees[0]
  }
  const addTree = (sp: Species, x: number, z: number, y: number, k = 1) =>
    out.push({ model: sp.model, x, y: y - 0.01, z, h: range(r, sp.h[0], sp.h[1]) * k * 0.62, sx: sp.sx ?? 1, rot: r() * Math.PI * 2, leaf: pickOne(r, sp.leaf) })
  const landOk = (x: number, z: number, y: number) => y > WATER + 0.04 && !(cfg.snow && y > 1.7) && !near(x, z, cfg.exclusions, 0.05)

  // 1. 树林斑块：噪声大于阈值的区域密植
  if (flora.trees.length) {
    const n = Math.round(2600 * scale)
    for (let i = 0; i < n; i++) {
      const x = range(r, -HALF + 0.12, HALF - 0.12), z = range(r, -HALF + 0.12, HALF - 0.12)
      const y = cfg.height(x, z)
      if (!landOk(x, z, y) || slopeAt(cfg, x, z) > 0.6) continue
      const m = noise(x * 0.55 + 3, z * 0.55 - 2)
      const inForest = m > 0.55 - flora.forest * 0.6
      if (!inForest && r() > flora.scatter * 0.12) continue
      if (onLot(x, z, lots)) continue
      if (out.some((o) => Math.abs(o.x - x) < 0.07 && Math.abs(o.z - z) < 0.07)) continue
      addTree(pickSpecies(), x, z, y, inForest ? 1 : 0.9)
    }
  }
  // 2. 行道树：沿街区边缘
  if (flora.street) {
    for (let i = 0; i < lots.length; i += 3) {
      const l = lots[i]
      if (l.h > 0.5) continue
      const x = l.x + (l.w / 2 + 0.07) * (r() < 0.5 ? 1 : -1), z = l.z + range(r, -l.d / 2, l.d / 2)
      const y = cfg.height(x, z)
      if (!landOk(x, z, y) || onLot(x, z, lots)) continue
      addTree(flora.street, x, z, y, 0.75)
    }
  }
  // 3. 灌木、草丛、花
  const scatterKit = (models: string[], count: number, h: [number, number], leaf?: string[], cond?: (x: number, z: number, y: number) => boolean) => {
    for (let i = 0; i < count; i++) {
      const x = range(r, -HALF + 0.08, HALF - 0.08), z = range(r, -HALF + 0.08, HALF - 0.08)
      const y = cfg.height(x, z)
      if (!landOk(x, z, y) || onLot(x, z, lots) || slopeAt(cfg, x, z) > 0.9) continue
      if (cond && !cond(x, z, y)) continue
      out.push({ model: pickOne(r, models), x, y: y - 0.005, z, h: range(r, h[0], h[1]), sx: 1, rot: r() * 6.28, leaf: leaf ? pickOne(r, leaf) : undefined })
    }
  }
  const leafBush = cfg.zone === 'arid' || cfg.slug === 'santorini' ? ['#8b9460', '#7f8a58', '#9a9a68'] : ['#5a7f48', '#668a50', '#4f7442']
  scatterKit(['nature/plant_bush', 'nature/plant_bushLarge', 'nature/plant_bushDetailed'], Math.round(500 * flora.bushes * scale), [0.06, 0.13], leafBush)
  scatterKit(['nature/grass', 'nature/grass_large'], Math.round(700 * flora.grass * scale), [0.035, 0.07], cfg.zone === 'arid' ? ['#a7a46a', '#b3ab72'] : ['#7c9c55', '#8aa85e', '#6f9050'], (x, z) => noise(x * 1.3, z * 1.3) > -0.2)
  if (flora.flowers.length) scatterKit(flora.flowers, Math.round(260 * scale), [0.03, 0.05], undefined, (x, z) => noise(x * 2 + 9, z * 2) > 0.25)

  // 4. 礁石：海岸线与悬崖脚下
  const rockModels = ['nature/rock_largeA', 'nature/rock_largeC', 'nature/rock_tallB', 'nature/stone_largeB', 'nature/rock_smallA', 'nature/rock_smallFlatA', 'pirate/rocks-a']
  const nRocks = Math.round(1400 * flora.rocks * scale)
  for (let i = 0; i < nRocks; i++) {
    const x = range(r, -HALF + 0.1, HALF - 0.1), z = range(r, -HALF + 0.1, HALF - 0.1)
    const y = cfg.height(x, z)
    const shore = y > WATER - 0.12 && y < WATER + 0.06
    const cliffFoot = slopeAt(cfg, x, z) > 1.2 && y < WATER + 0.4
    if (!(shore || cliffFoot) || near(x, z, cfg.exclusions, 0.1)) continue
    if (r() > 0.35) continue
    out.push({ model: pickOne(r, rockModels), x, y: Math.max(y, WATER - 0.06) - 0.03, z, h: range(r, 0.05, 0.16), sx: 1, rot: r() * 6.28 })
  }
  // 5. 路灯（Holiday Kit 灯笼），夜间发光由灯泡点承担
  return out
}

/** 船：在开阔水面放置帆船与划艇 */
export function planBoats(cfg: DioramaConfig, flora: Flora) {
  const r = mulberry32(hashStr(cfg.slug) + 41)
  const out: Placed[] = []
  const want = [...Array(flora.boats.ship).fill('pirate/ship-small'), ...Array(flora.boats.row).fill('pirate/boat-row-small')] as string[]
  for (let i = 0; i < 600 && out.length < want.length; i++) {
    const x = range(r, -HALF + 0.6, HALF - 0.6), z = range(r, -HALF + 0.6, HALF - 0.6)
    const clear = [0, 0.3, -0.3].every((o) => cfg.height(x + o, z + o) < WATER - 0.1 && cfg.height(x - o, z + o) < WATER - 0.1)
    if (!clear || out.some((b) => Math.hypot(b.x - x, b.z - z) < 0.8)) continue
    const m = want[out.length]
    out.push({ model: m, x, y: WATER - 0.01, z, h: m.includes('ship') ? range(r, 0.42, 0.55) : range(r, 0.08, 0.1), sx: 1, rot: r() * 6.28 })
  }
  return out
}
