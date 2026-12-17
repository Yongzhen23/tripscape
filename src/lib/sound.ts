import { useSyncExternalStore } from 'react'
import { uiStore } from './store'

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext
  }
}

export interface SoundSnapshot {
  enabled: boolean
  volume: number
  requested: boolean
  playing: boolean
  failed: boolean
}

const STORE_KEY = 'tripscape:sound'

function loadPref(): { enabled: boolean; volume: number } {
  if (typeof window === 'undefined') return { enabled: true, volume: 20 }
  try {
    const raw = localStorage.getItem(STORE_KEY) ?? localStorage.getItem('tripscape_sound_1')
    const parsed = raw ? JSON.parse(raw) : null
    const enabled = parsed?.enabled !== false
    const volume = Number.isInteger(parsed?.volume) && parsed.volume >= 1 && parsed.volume <= 100 ? parsed.volume : 20
    return { enabled, volume }
  } catch {
    return { enabled: true, volume: 20 }
  }
}

const initial = loadPref()
let enabled = initial.enabled
let volume = initial.volume
let requested = false
let failed = false
let fadeFrame = 0
let generation = 0
let audio: HTMLAudioElement | null = null
let webAudio: AudioContext | null = null
let gain: GainNode | null = null
let initialized = false

const listeners = new Set<() => void>()

let snapshot: SoundSnapshot = {
  enabled,
  volume,
  requested,
  playing: false,
  failed,
}

function isAudible() {
  if (typeof document === 'undefined') return false
  return requested && enabled && !uiStore.get().filmPlaying && !document.hidden
}

function isPlaying() {
  return Boolean(audio && isAudible() && !audio.paused && !failed)
}

function emit() {
  const nextPlaying = isPlaying()
  if (
    snapshot.enabled === enabled &&
    snapshot.volume === volume &&
    snapshot.requested === requested &&
    snapshot.playing === nextPlaying &&
    snapshot.failed === failed
  ) {
    return
  }
  snapshot = {
    enabled,
    volume,
    requested,
    playing: nextPlaying,
    failed,
  }
  listeners.forEach((fn) => fn())
}

const prefListeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ enabled, volume }))
  } catch {
    /* ignore storage quota / privacy mode */
  }
  prefListeners.forEach((fn) => fn())
}

export function getSoundPref(): { enabled: boolean; volume: number } {
  return { enabled, volume }
}

export function applySoundPref(pref?: { enabled?: boolean; volume?: number } | null) {
  if (!pref || typeof pref !== 'object') return
  let changed = false
  if (typeof pref.enabled === 'boolean' && pref.enabled !== enabled) {
    enabled = pref.enabled
    changed = true
  }
  if (typeof pref.volume === 'number' && Number.isFinite(pref.volume)) {
    const v = Math.max(1, Math.min(100, Math.round(pref.volume)))
    if (v !== volume) {
      volume = v
      changed = true
    }
  }
  if (!changed) return
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ enabled, volume }))
  } catch {
    /* ignore */
  }
  syncSound()
  emit()
}

export function subscribeSoundPref(fn: () => void): () => void {
  prefListeners.add(fn)
  return () => prefListeners.delete(fn)
}

function ensureAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null
  if (!audio) {
    audio = new Audio('/media/music/coast.mp3')
    audio.preload = 'none'
    audio.loop = true
    audio.addEventListener('pause', emit)
    audio.addEventListener('playing', emit)
  }
  if (!initialized) {
    initialized = true
    uiStore.subscribe(() => syncSound())
    document.addEventListener('visibilitychange', () => syncSound())
    window.addEventListener('pagehide', () => {
      ++generation
      audio?.pause()
      emit()
    })
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) syncSound()
    })
  }
  return audio
}

function prepareVolume(el: HTMLAudioElement) {
  el.volume = 0
  if (el.volume === 0 || gain) return
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return
  webAudio = new Ctx()
  gain = webAudio.createGain()
  gain.gain.value = 0
  const source = webAudio.createMediaElementSource(el)
  source.connect(gain).connect(webAudio.destination)
}

function setGain(amount: number) {
  const clamped = Math.max(0, Math.min(1, amount))
  if (gain) gain.gain.value = clamped
  else if (audio) audio.volume = clamped
}

function ramp(dest: number, ms: number) {
  cancelAnimationFrame(fadeFrame)
  const start = performance.now()
  const from = gain ? gain.gain.value : (audio?.volume ?? 0)
  const step = (now: number) => {
    const p = Math.max(0, Math.min(1, (now - start) / ms))
    setGain(from + (dest - from) * (0.5 - Math.cos(Math.PI * p) / 2))
    if (p < 1) fadeFrame = requestAnimationFrame(step)
  }
  fadeFrame = requestAnimationFrame(step)
}

export function syncSound() {
  const el = ensureAudio()
  if (!el) return
  const ticket = ++generation
  cancelAnimationFrame(fadeFrame)
  if (!isAudible()) {
    el.pause()
    setGain(0)
    emit()
    return
  }
  if (!el.paused) {
    ramp(volume / 100, 160)
    emit()
    return
  }
  failed = false
  try {
    prepareVolume(el)
  } catch {
    /* ignore AudioContext errors */
  }
  if (webAudio?.state === 'suspended') {
    webAudio.resume().catch(() => {})
  }
  const promise = el.play()
  emit()
  promise
    .then(() => {
      if (ticket !== generation || !isAudible()) return
      ramp(volume / 100, 1600)
      emit()
    })
    .catch(() => {
      if (ticket !== generation) return
      failed = true
      emit()
    })
}

export function toggleSound(isWelcomeSwitch = false) {
  ensureAudio()
  const currentlyOn = isWelcomeSwitch ? enabled && !failed : snapshot.playing
  enabled = !currentlyOn
  if (enabled && !isWelcomeSwitch) requested = true
  persist()
  syncSound()
  emit()
}

export function setSoundVolume(nextVolume: number) {
  ensureAudio()
  const v = Math.max(0, Math.min(100, Math.round(nextVolume)))
  enabled = v > 0
  if (enabled) volume = v
  requested = true
  persist()
  syncSound()
  emit()
}

/** 从开场指南进入站点时触发：若入站音乐开启则淡入播放《沿海慢行》 */
export function enterSiteWithSound() {
  ensureAudio()
  requested = true
  syncSound()
  emit()
}

export function useSound(): SoundSnapshot {
  return useSyncExternalStore(
    (cb) => {
      ensureAudio()
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => snapshot,
    () => snapshot,
  )
}
