// 本机状态：收藏、对比栏（localStorage，跨会话）；P1 条件、对比费用口径（sessionStorage，本次会话）；反馈（localStorage）
// “收藏内容保存在当前设备上，不设登录页”（01 网站地图 P6）
import { useSyncExternalStore } from 'react'
import type { AssistantContext } from './assistant'

type Listener = () => void

function createStore<T>(key: string, initial: T, storage: () => Storage | undefined) {
  let value: T = initial
  try {
    const raw = storage()?.getItem(key)
    if (raw) value = JSON.parse(raw) as T
  } catch {
    /* 存储不可用或数据损坏时回到初始值 */
  }
  const listeners = new Set<Listener>()
  const get = () => value
  const set = (next: T | ((prev: T) => T)) => {
    value = typeof next === 'function' ? (next as (p: T) => T)(value) : next
    try {
      storage()?.setItem(key, JSON.stringify(value))
    } catch {
      /* 隐私模式等情况下无法写入，只保留在内存中 */
    }
    listeners.forEach((l) => l())
  }
  const subscribe = (l: Listener) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }
  const use = () => useSyncExternalStore(subscribe, get, get)
  return { get, set, subscribe, use }
}

const local = () => (typeof window === 'undefined' ? undefined : window.localStorage)
const session = () => (typeof window === 'undefined' ? undefined : window.sessionStorage)

// ---------- 收藏（P6） ----------
export type FavType = 'destination' | 'attraction' | 'food'
export interface Favorite {
  type: FavType
  id: string // destination/attraction slug，或美食素材编号 R0056
  savedAt: number
}
export const favoritesStore = createStore<Favorite[]>('tripscape:favorites', [], local)

export function useFavorites() {
  return favoritesStore.use()
}
export function isFavorite(list: Favorite[], type: FavType, id: string) {
  return list.some((f) => f.type === type && f.id === id)
}
export function toggleFavorite(type: FavType, id: string) {
  favoritesStore.set((list) =>
    isFavorite(list, type, id) ? list.filter((f) => !(f.type === type && f.id === id)) : [...list, { type, id, savedAt: Date.now() }],
  )
}
export function removeFavorite(type: FavType, id: string) {
  favoritesStore.set((list) => list.filter((f) => !(f.type === type && f.id === id)))
}

// ---------- 对比栏（G3 / P5）：最多 3 个同层级目的地 ----------
export const COMPARE_MAX = 3
export const compareStore = createStore<string[]>('tripscape:compare', [], local)
export function useCompare() {
  return compareStore.use()
}
/** 返回 false 表示已满 */
export function addToCompare(slug: string): boolean {
  const list = compareStore.get()
  if (list.includes(slug)) return true
  if (list.length >= COMPARE_MAX) return false
  compareStore.set([...list, slug])
  return true
}
export function removeFromCompare(slug: string) {
  compareStore.set((l) => l.filter((s) => s !== slug))
}
export function replaceInCompare(oldSlug: string, newSlug: string) {
  compareStore.set((l) => (l.includes(newSlug) ? l : l.map((s) => (s === oldSlug ? newSlug : s))))
}
export function clearCompare() {
  compareStore.set([])
}

// ---------- P5 费用口径（人数 × 天数） ----------
export const costBasisStore = createStore<{ people: number; days: number }>('tripscape:cost-basis', { people: 2, days: 3 }, session)

// ---------- P1 条件表单（修改条件返回时保留） ----------
export interface FindConditions {
  budget: string // 旅行预算（元/人，全程）；空字符串表示未填
  days: string // 旅行天数；空字符串表示未填
  month: string // 出行月份 '1'..'12'；空字符串表示未定
  themes: string[] // 兴趣标签 = 旅行主题
}
export const emptyConditions: FindConditions = { budget: '', days: '', month: '', themes: [] }
export const findStore = createStore<{ draft: FindConditions; submitted: FindConditions | null }>(
  'tripscape:find',
  { draft: emptyConditions, submitted: null },
  session,
)

// ---------- G5 反馈 ----------
export interface FeedbackRecord {
  page: string
  path: string
  rating: string
  text: string
  time: string
}
export const feedbackStore = createStore<FeedbackRecord[]>('tripscape:feedback', [], local)
export function addFeedback(rec: FeedbackRecord) {
  feedbackStore.set((l) => [...l, rec])
}

// ---------- 界面状态（不持久化）：G4 AI 助手抽屉、G5 反馈弹窗、内嵌短片播放态、使用指南与账户弹窗 ----------
export type AuthDialogMode = 'login' | 'register'
export interface UiState {
  assistant: AssistantContext | null
  feedback: { page: string } | null
  filmPlaying: boolean
  manual: boolean
  auth: AuthDialogMode | null
}
export const uiStore = createStore<UiState>(
  'tripscape:ui',
  { assistant: null, feedback: null, filmPlaying: false, manual: false, auth: null },
  () => undefined,
)
export const openAssistant = (ctx: AssistantContext) => uiStore.set((s) => ({ ...s, assistant: ctx }))
export const closeAssistant = () => uiStore.set((s) => ({ ...s, assistant: null }))
export const openFeedback = (page: string) => uiStore.set((s) => ({ ...s, feedback: { page } }))
export const closeFeedback = () => uiStore.set((s) => ({ ...s, feedback: null }))
export const setFilmPlaying = (filmPlaying: boolean) => uiStore.set((s) => (s.filmPlaying === filmPlaying ? s : { ...s, filmPlaying }))
export const openManual = () => uiStore.set((s) => ({ ...s, manual: true }))
export const closeManual = () => uiStore.set((s) => ({ ...s, manual: false }))
export const openAuth = (mode: AuthDialogMode = 'login') => uiStore.set((s) => ({ ...s, auth: mode }))
export const closeAuth = () => uiStore.set((s) => ({ ...s, auth: null }))

// ---------- 首页舞台记忆（不持久化）：离开首页再回来沿用封面/轮播状态与场景；进入使用指南时重置为封面 ----------
export const heroStageMemory: { mode: 'cover' | 'scenes'; index: number } = { mode: 'cover', index: 0 }
export function resetHeroStage() {
  heroStageMemory.mode = 'cover'
  heroStageMemory.index = 0
}
