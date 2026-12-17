import { useSyncExternalStore } from 'react'
import {
  compareStore,
  favoritesStore,
  feedbackStore,
  type Favorite,
  type FeedbackRecord,
} from './store'
import { applySoundPref, getSoundPref, subscribeSoundPref } from './sound'

export interface AuthUser {
  id: number
  username: string
  createdAt: number
}

export interface SyncedUserData {
  favorites: Favorite[]
  compare: string[]
  feedback: FeedbackRecord[]
  prefs?: {
    sound?: { enabled: boolean; volume: number }
  }
}

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error'

export interface AuthSnapshot {
  ready: boolean
  available: boolean
  user: AuthUser | null
  syncStatus: SyncStatus
  lastSyncedAt: number | null
}

let snapshot: AuthSnapshot = {
  ready: false,
  available: true,
  user: null,
  syncStatus: 'idle',
  lastSyncedAt: null,
}

const listeners = new Set<() => void>()
let initialized = false
let suppressSync = false
let syncTimer: number | null = null
let syncSeq = 0

function updateSnapshot(patch: Partial<AuthSnapshot>) {
  snapshot = { ...snapshot, ...patch }
  listeners.forEach((fn) => fn())
}

function collectLocalData(): SyncedUserData {
  return {
    favorites: favoritesStore.get(),
    compare: compareStore.get(),
    feedback: feedbackStore.get(),
    prefs: {
      sound: getSoundPref(),
    },
  }
}

function applyCloudData(data: SyncedUserData | null | undefined) {
  if (!data) return
  suppressSync = true
  try {
    favoritesStore.set(Array.isArray(data.favorites) ? data.favorites : [])
    compareStore.set(Array.isArray(data.compare) ? data.compare : [])
    feedbackStore.set(Array.isArray(data.feedback) ? data.feedback : [])
    if (data.prefs?.sound) {
      applySoundPref(data.prefs.sound)
    }
  } finally {
    suppressSync = false
  }
}

async function pushCloudData(keepalive = false) {
  if (!snapshot.user) return
  const ticket = ++syncSeq
  updateSnapshot({ syncStatus: 'saving' })
  try {
    const res = await fetch('/api/user/data', {
      method: 'PUT',
      credentials: 'same-origin',
      keepalive,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(collectLocalData()),
    })
    if (ticket !== syncSeq) return
    if (res.status === 401) {
      // 会话已过期
      updateSnapshot({ user: null, syncStatus: 'idle', lastSyncedAt: null })
      return
    }
    if (!res.ok) {
      updateSnapshot({ syncStatus: 'error' })
      return
    }
    const body = (await res.json()) as { updatedAt?: number }
    updateSnapshot({ syncStatus: 'saved', lastSyncedAt: body.updatedAt ?? Date.now() })
  } catch {
    if (ticket === syncSeq) updateSnapshot({ syncStatus: 'error' })
  }
}

function scheduleSync() {
  if (suppressSync || !snapshot.user) return
  if (syncTimer !== null) window.clearTimeout(syncTimer)
  updateSnapshot({ syncStatus: 'saving' })
  syncTimer = window.setTimeout(() => {
    syncTimer = null
    void pushCloudData(false)
  }, 350)
}

function flushSyncOnLeave() {
  if (syncTimer === null || !snapshot.user) return
  window.clearTimeout(syncTimer)
  syncTimer = null
  void pushCloudData(true)
}

export function syncNow() {
  if (!snapshot.user) return
  if (syncTimer !== null) {
    window.clearTimeout(syncTimer)
    syncTimer = null
  }
  void pushCloudData(false)
}

/** 启动账户会话检测并挂载收藏/对比/反馈自动同步监听（全局调用一次即可） */
export function initAuth() {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  favoritesStore.subscribe(scheduleSync)
  compareStore.subscribe(scheduleSync)
  feedbackStore.subscribe(scheduleSync)
  subscribeSoundPref(scheduleSync)
  window.addEventListener('pagehide', flushSyncOnLeave)

  void fetch('/api/auth/me', { credentials: 'same-origin' })
    .then(async (res) => {
      const ct = res.headers.get('content-type') || ''
      if (!res.ok || !ct.includes('application/json')) {
        updateSnapshot({ ready: true, available: false, user: null })
        return
      }
      const body = (await res.json()) as {
        user?: AuthUser | null
        data?: SyncedUserData | null
        updatedAt?: number | null
      }
      if (body.user) {
        applyCloudData(body.data)
        updateSnapshot({
          ready: true,
          available: true,
          user: body.user,
          syncStatus: 'saved',
          lastSyncedAt: body.updatedAt ?? Date.now(),
        })
      } else {
        updateSnapshot({ ready: true, available: true, user: null, syncStatus: 'idle' })
      }
    })
    .catch(() => {
      updateSnapshot({ ready: true, available: false, user: null })
    })
}

export async function registerAccount(
  username: string,
  password: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, localData: collectLocalData() }),
    })
    const body = (await res.json().catch(() => ({}))) as {
      error?: string
      user?: AuthUser
      data?: SyncedUserData
      updatedAt?: number
    }
    if (!res.ok || !body.user) {
      return { ok: false, error: body.error || '注册失败，请稍后重试' }
    }
    applyCloudData(body.data)
    updateSnapshot({
      ready: true,
      available: true,
      user: body.user,
      syncStatus: 'saved',
      lastSyncedAt: body.updatedAt ?? Date.now(),
    })
    return { ok: true, user: body.user }
  } catch {
    return { ok: false, error: '无法连接账户服务，请稍后重试' }
  }
}

export async function loginAccount(
  username: string,
  password: string,
): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, localData: collectLocalData() }),
    })
    const body = (await res.json().catch(() => ({}))) as {
      error?: string
      user?: AuthUser
      data?: SyncedUserData
      updatedAt?: number
    }
    if (!res.ok || !body.user) {
      return { ok: false, error: body.error || '登录失败，请检查用户名与密码' }
    }
    applyCloudData(body.data)
    updateSnapshot({
      ready: true,
      available: true,
      user: body.user,
      syncStatus: 'saved',
      lastSyncedAt: body.updatedAt ?? Date.now(),
    })
    return { ok: true, user: body.user }
  } catch {
    return { ok: false, error: '无法连接账户服务，请稍后重试' }
  }
}

export async function logoutAccount(): Promise<void> {
  if (syncTimer !== null) {
    window.clearTimeout(syncTimer)
    syncTimer = null
  }
  try {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
  } catch {
    /* 即使网络异常也清除前端登录态 */
  }
  // 退出登录时清空本机缓存的上一位用户数据，避免切换账号时串号
  suppressSync = true
  try {
    favoritesStore.set([])
    compareStore.set([])
    feedbackStore.set([])
  } finally {
    suppressSync = false
  }
  updateSnapshot({ user: null, syncStatus: 'idle', lastSyncedAt: null })
}

export function useAuth(): AuthSnapshot {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => snapshot,
    () => snapshot,
  )
}
