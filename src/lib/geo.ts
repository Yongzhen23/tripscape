// 地球仪坐标、WebGL 检测与动效偏好
import { useEffect, useState } from 'react'

/** 经纬度 → 单位球面坐标（three.js：y 轴向上；经度 0 朝向 +z，与等距圆柱贴图对齐） */
export function latLonToVec3(lat: number, lon: number, r = 1): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lon + 180) * Math.PI) / 180
  return [-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)]
}

let glCache: boolean | null = null
export function hasWebGL2(): boolean {
  if (glCache !== null) return glCache
  try {
    // 当前 Three.js 渲染器仅支持 WebGL 2。
    glCache = !!document.createElement('canvas').getContext('webgl2')
  } catch {
    glCache = false
  }
  return glCache
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setM(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}
export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)')
