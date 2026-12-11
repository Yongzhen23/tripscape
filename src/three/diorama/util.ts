// 程序化沙盘的工具：可复现随机数（按城市 slug 播种，同一城市每次生成同样的模型）与二维值噪声
export function hashStr(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export type Rng = () => number
export const range = (r: Rng, a: number, b: number) => a + (b - a) * r()
export const pickOne = <T,>(r: Rng, arr: T[]) => arr[Math.floor(r() * arr.length)]

/** 值噪声（平滑插值），返回约 [-1, 1] */
export function makeNoise(seed: number) {
  const perm = new Uint8Array(512)
  const r = mulberry32(seed)
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]
  const val = (x: number, y: number) => perm[(perm[x & 255] + y) & 511] / 127.5 - 1
  const fade = (t: number) => t * t * (3 - 2 * t)
  const n2 = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const xf = x - xi, yf = y - yi
    const u = fade(xf), v = fade(yf)
    const a = val(xi, yi), b = val(xi + 1, yi), c = val(xi, yi + 1), d = val(xi + 1, yi + 1)
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
  }
  return (x: number, y: number, oct = 3) => {
    let s = 0, amp = 1, f = 1, norm = 0
    for (let i = 0; i < oct; i++) {
      s += n2(x * f, y * f) * amp
      norm += amp
      amp *= 0.5
      f *= 2
    }
    return s / norm
  }
}
export const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
