export const FILM_SECTION_ID = 'tripscape-film'
export const FILM_PLAY_EVENT = 'tripscape:play-film'

/** 平滑滚动到当前页面的内嵌短片区块，并按需自动开始播放；若当前页没有内嵌短片返回 false */
export function scrollToInlineFilm(autoplay = true): boolean {
  if (typeof document === 'undefined') return false
  const el = document.getElementById(FILM_SECTION_ID)
  if (!el) return false
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  if (autoplay) {
    window.dispatchEvent(new CustomEvent(FILM_PLAY_EVENT))
  }
  return true
}
