import { useSyncExternalStore } from 'react'

type InstallPrompt = Event & {
  prompt(): Promise<unknown>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// 浏览器可能在旅客点进安装页之前就发出一次性安装事件。
let promptEvent: InstallPrompt | null = null
const standalone = window.matchMedia('(display-mode: standalone)')
let installed = Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  || /\bTripscapeDesktop\//.test(navigator.userAgent)
const notify = () => window.dispatchEvent(new Event('tripscape:installchange'))
const status = () => installed || standalone.matches ? 'installed' : promptEvent ? 'available' : 'manual'

window.addEventListener('beforeinstallprompt', (event) => {
  if (typeof (event as InstallPrompt).prompt !== 'function') return
  event.preventDefault()
  promptEvent = event as InstallPrompt
  notify()
})
window.addEventListener('appinstalled', () => {
  promptEvent = null
  installed = true
  notify()
})

function subscribe(fn: () => void) {
  window.addEventListener('tripscape:installchange', fn)
  standalone.addEventListener?.('change', fn)
  return () => {
    window.removeEventListener('tripscape:installchange', fn)
    standalone.removeEventListener?.('change', fn)
  }
}
export function useInstallation() {
  return useSyncExternalStore(subscribe, status)
}
export async function install() {
  const event = promptEvent
  if (!event) return
  promptEvent = null
  notify()
  await event.prompt()
  return (await event.userChoice).outcome
}

if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // 浏览器禁用服务工作线程时仍然能正常访问网页。
    })
  }, { once: true })
}
