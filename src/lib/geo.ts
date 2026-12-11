// 地理工具：经纬度 → 地球仪坐标、迷你地图投影（与 scripts/build-maps.mjs 一致）、WebGL 检测、动效偏好
import { useEffect, useState } from 'react'
import geoJson from '../data/generated/geo.json'

export type ClimateZone = 'tropical' | 'arid' | 'temperate' | 'cold'
export interface CityGeo {
  coastKm: number | null
  coastal: boolean | null
  zone: ClimateZone | null
  elevation: number | null
  highland: boolean | null
}
export const geoRules = (geoJson as unknown as { rules: Record<string, string> }).rules
const geoCities = (geoJson as unknown as { cities: Record<string, CityGeo> }).cities
export const cityGeo = (slug: string): CityGeo | null => geoCities[slug] ?? null
export const zoneLabel: Record<ClimateZone, string> = { tropical: '热带', arid: '干旱', temperate: '温和', cold: '寒冷' }

/** 经纬度 → 单位球面坐标（three.js：y 轴向上；经度 0 朝向 +z，与等距圆柱贴图对齐） */
export function latLonToVec3(lat: number, lon: number, r = 1): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180
  const theta = ((lon + 180) * Math.PI) / 180
  return [-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)]
}

// 迷你地图：与 scripts/build-maps.mjs 相同的局部等距投影
export const MAP_HALF_W = 5
export const MAP_W = 480
export const MAP_H = 360
export function miniMapXY(center: { lat: number; lon: number }, p: { lat: number; lon: number }): [number, number] {
  const k = Math.cos((center.lat * Math.PI) / 180)
  const halfH = (MAP_HALF_W * MAP_H) / MAP_W
  return [MAP_W / 2 + (((p.lon - center.lon) * k) / MAP_HALF_W) * (MAP_W / 2), MAP_H / 2 - ((p.lat - center.lat) / halfH) * (MAP_H / 2)]
}
/** 两点距离（公里，球面） */
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180
  const s = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(s))
}

let glCache: boolean | null = null
export function hasWebGL(): boolean {
  if (glCache !== null) return glCache
  try {
    const c = document.createElement('canvas')
    glCache = !!(c.getContext('webgl2') || c.getContext('webgl'))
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
export const useIsMobile = () => useMediaQuery('(max-width: 767px)')
