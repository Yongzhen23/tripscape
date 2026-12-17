import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Heart,
  Layers,
  ListPlus,
  Earth,
  Images,
  Sparkles,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { FILM_PLAY_EVENT, FILM_SECTION_ID } from '../lib/film'
import { openAssistant, setFilmPlaying } from '../lib/store'

const STOPS = [
  { time: 4, label: '看风景', to: '/?scenes=1', Icon: Images },
  { time: 14, label: '转地球', to: '/globe', Icon: Earth },
  { time: 22, label: '找灵感', to: '/find', Icon: Compass },
  { time: 31, label: '搜地点', to: '/search', Icon: Search },
  { time: 38, label: '看景点', to: '/destinations/paris#attractions', Icon: ListPlus },
  { time: 48, label: '看收藏', to: '/favorites', Icon: Heart },
  { time: 56, label: '比花费', to: '/compare', Icon: Layers },
  { time: 66, label: '问助手', to: null, Icon: Sparkles },
] as const

const FILM_SRC = '/media/film/launch.mp4?v=tour-88'
const FALLBACK_DURATION = 88

let cachedFilmBlobUrl: Promise<string> | null = null

async function resolvePlayableFilm(src: string): Promise<string> {
  if (src.startsWith('blob:')) return src
  try {
    const res = await fetch(src, { headers: { Range: 'bytes=0-0' } })
    if (res.status === 200 && res.headers.get('Content-Type')?.startsWith('video/')) {
      return URL.createObjectURL(await res.blob())
    }
    await res.body?.cancel()
  } catch {
    /* 使用原地址播放 */
  }
  return src
}

function formatTime(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function findStopIndex(t: number): number {
  for (let i = STOPS.length - 1; i >= 0; i--) {
    if (t >= STOPS[i].time) return i
  }
  return -1
}

/** 内嵌式 88 秒品牌短片放映区：纯净无遮挡画幅 + 纸感极简进度控制栏 */
export function FilmShowcase({
  variant,
  onNavigate,
}: {
  variant: 'guide' | 'home'
  onNavigate?: () => void
}) {
  const loc = useLocation()
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)

  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [ended, setEnded] = useState(false)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(FALLBACK_DURATION)
  const [dragging, setDragging] = useState(false)
  const [hoverPos, setHoverPos] = useState<{ pct: number; time: number } | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const total = duration > 0 ? duration : FALLBACK_DURATION
  const progress = Math.min(1, Math.max(0, currentTime / total))
  const activeIdx = findStopIndex(currentTime)

  const ensureSource = async () => {
    if (!cachedFilmBlobUrl) {
      cachedFilmBlobUrl = resolvePlayableFilm(FILM_SRC)
    }
    const resolved = await cachedFilmBlobUrl
    // 整段响应会转成 blob，只在此处切换一次，避免重渲染时中断首次播放。
    const v = videoRef.current
    if (v && v.src !== resolved && resolved.startsWith('blob:')) {
      v.src = resolved
    }
    return v
  }

  const startPlayback = async (restart = false) => {
    setStarted(true)
    setEnded(false)
    const v = await ensureSource()
    if (!v) return
    if (restart || v.ended) {
      v.currentTime = 0
      setCurrentTime(0)
    }
    v.play().catch(() => {})
  }

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (!started || v.paused || v.ended) {
      void startPlayback(v.ended)
    } else {
      v.pause()
    }
  }

  const seekToRatio = async (ratio: number, autoStart = false) => {
    const clamped = Math.min(1, Math.max(0, ratio))
    const targetTime = clamped * total
    setCurrentTime(targetTime)
    setEnded(clamped >= 0.999)
    const v = videoRef.current
    if (v) {
      if (!started && autoStart) {
        setStarted(true)
        await ensureSource()
      }
      if (Number.isFinite(v.duration) && v.duration > 0) {
        v.currentTime = clamped * v.duration
      } else {
        v.currentTime = targetTime
      }
      if (autoStart && v.paused) {
        v.play().catch(() => {})
      }
    }
  }

  const ratioFromClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width <= 0) return 0
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  }

  const onTrackPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
    const ratio = ratioFromClientX(e.clientX)
    void seekToRatio(ratio, false)
  }

  const onTrackPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const ratio = ratioFromClientX(e.clientX)
    setHoverPos({ pct: ratio * 100, time: ratio * total })
    if (dragging) {
      void seekToRatio(ratio, false)
    }
  }

  const onTrackPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    setDragging(false)
  }

  const onTrackKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      void seekToRatio((currentTime + 3) / total)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      void seekToRatio((currentTime - 3) / total)
    } else if (e.key === 'Home') {
      e.preventDefault()
      void seekToRatio(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      void seekToRatio(1)
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      togglePlay()
    }
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
  }

  const toggleFullscreen = async () => {
    const stage = stageRef.current
    const v = videoRef.current
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (stage?.requestFullscreen) {
        await stage.requestFullscreen()
      } else if (v && 'webkitEnterFullscreen' in v) {
        ;(v as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.()
      }
    } catch {
      /* 浏览器阻止全屏时忽略 */
    }
  }

  // 播放时用 rAF 驱动 60fps 丝滑进度条，避免原生 timeupdate 顿挫
  useEffect(() => {
    if (!playing || dragging) return
    let raf = 0
    const tick = () => {
      const v = videoRef.current
      if (v) setCurrentTime(v.currentTime)
      raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [playing, dragging])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(document.fullscreenElement === stageRef.current)
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  // 响应同页按钮发出的“滚动并播放”事件
  useEffect(() => {
    const onRequestPlay = () => {
      void startPlayback(false)
    }
    window.addEventListener(FILM_PLAY_EVENT, onRequestPlay)
    return () => {
      window.removeEventListener(FILM_PLAY_EVENT, onRequestPlay)
      setFilmPlaying(false)
    }
  }, [])

  // 从其他内页跳转到 /#tripscape-film 时自动平滑定位并播放
  useEffect(() => {
    const state = loc.state as { autoplayFilm?: boolean } | null
    if (loc.hash === `#${FILM_SECTION_ID}` && state?.autoplayFilm) {
      const t = window.setTimeout(() => {
        sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        void startPlayback(false)
      }, 120)
      return () => window.clearTimeout(t)
    }
  }, [loc.hash, loc.state])

  // 滑出视口较远时自动暂停视频，避免离开后继续出声
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && videoRef.current && !videoRef.current.paused) {
          videoRef.current.pause()
        }
      },
      { threshold: 0.05 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const hoverStopIdx = hoverPos ? findStopIndex(hoverPos.time) : -1
  const hoverLabel = hoverPos
    ? `${formatTime(hoverPos.time)}${hoverStopIdx >= 0 ? ` · ${STOPS[hoverStopIdx].label}` : ''}`
    : ''

  return (
    <section
      ref={sectionRef}
      id={FILM_SECTION_ID}
      aria-labelledby="inline-film-title"
      className={`film-showcase ${variant === 'guide' ? 'is-guide' : 'is-home'}`}
    >
      <div className="container-page">
        <div className="film-showcase-head">
          <div>
            <p className="film-showcase-eyebrow">
              <span aria-hidden="true" />
              此程短片
              <em lang="en">Tripscape Film · 01:28</em>
            </p>
            <h2 id="inline-film-title">从一句想去，到选好下一站</h2>
          </div>
          <p className="film-showcase-sub">
            转一转地球，去巴黎看看。收好喜欢的风景，算算两个人的旅费，再问问 AI 助手，想看艺术，哪两座博物馆值得去？
          </p>
        </div>

        <div ref={stageRef} className={`film-stage ${isFullscreen ? 'is-fullscreen' : ''}`}>
          <div className="film-screen">
            <video
              ref={videoRef}
              src={FILM_SRC}
              poster="/media/film/launch-poster.avif?v=tour-88"
              playsInline
              preload="none"
              onClick={togglePlay}
              onLoadedMetadata={(e) => {
                const d = e.currentTarget.duration
                if (Number.isFinite(d) && d > 0) setDuration(d)
              }}
              onTimeUpdate={(e) => {
                if (!dragging) setCurrentTime(e.currentTarget.currentTime)
              }}
              onPlay={() => {
                setStarted(true)
                setEnded(false)
                setPlaying(true)
                setFilmPlaying(true)
              }}
              onPause={() => {
                setPlaying(false)
                setFilmPlaying(false)
              }}
              onEnded={() => {
                setPlaying(false)
                setEnded(true)
                setCurrentTime(total)
                setFilmPlaying(false)
              }}
              aria-label="此程发布短片：下一程，去哪里？"
            />
            {!playing && !started && (
              <button
                type="button"
                className="film-poster-play"
                onClick={() => void startPlayback(false)}
                aria-label="播放此程发布短片，时长 88 秒"
              >
                <span className="film-poster-pill">
                  <span className="film-poster-dot" aria-hidden="true">
                    <Play size={15} fill="currentColor" />
                  </span>
                  <strong>播放此程短片</strong>
                  <span className="film-poster-time">01:28</span>
                </span>
                <span className="film-poster-note">点击画面即可播放 · 播放时自动暂停背景音乐</span>
              </button>
            )}
          </div>

          <div className="film-dock" aria-label="视频播放控制">
            <button
              type="button"
              className="film-dock-play"
              onClick={togglePlay}
              aria-label={playing ? '暂停短片' : ended ? '重播短片' : '播放短片'}
            >
              {playing ? (
                <Pause size={15} fill="currentColor" aria-hidden="true" />
              ) : ended ? (
                <RotateCcw size={15} aria-hidden="true" />
              ) : (
                <Play size={15} fill="currentColor" className="translate-x-[1px]" aria-hidden="true" />
              )}
            </button>

            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="短片播放进度"
              aria-valuemin={0}
              aria-valuemax={Math.round(total)}
              aria-valuenow={Math.round(currentTime)}
              aria-valuetext={`${formatTime(currentTime)} / ${formatTime(total)}`}
              className={`film-scrub ${dragging ? 'is-dragging' : ''}`}
              onPointerDown={onTrackPointerDown}
              onPointerMove={onTrackPointerMove}
              onPointerUp={onTrackPointerUp}
              onPointerLeave={() => {
                if (!dragging) setHoverPos(null)
              }}
              onKeyDown={onTrackKeyDown}
            >
              {hoverPos && (
                <span
                  className="film-scrub-tip"
                  style={{ left: `${Math.min(92, Math.max(8, hoverPos.pct))}%` }}
                  aria-hidden="true"
                >
                  {hoverLabel}
                </span>
              )}
              <span className="film-scrub-rail">
                <span className="film-scrub-fill" style={{ width: `${progress * 100}%` }} />
                {STOPS.map(({ time, label }) => (
                  <span
                    key={label}
                    className={`film-scrub-mark ${currentTime >= time ? 'is-passed' : ''}`}
                    style={{ left: `${Math.min(99, (time / total) * 100)}%` }}
                    aria-hidden="true"
                  />
                ))}
                <span className="film-scrub-knob" style={{ left: `${progress * 100}%` }} aria-hidden="true" />
              </span>
            </div>

            <span className="film-dock-time" aria-hidden="true">
              {formatTime(currentTime)} <em>/</em> {formatTime(total)}
            </span>

            <div className="film-dock-actions">
              <button
                type="button"
                className="film-dock-icon"
                onClick={toggleMute}
                aria-label={muted ? '取消静音' : '静音'}
              >
                {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="film-dock-icon"
                onClick={() => void toggleFullscreen()}
                aria-label={isFullscreen ? '退出全屏' : '全屏观看'}
              >
                {isFullscreen ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        <nav className="film-chapters" aria-label="短片中的旅行功能">
          {STOPS.map(({ label, to, Icon, time }, i) => {
            const active = activeIdx === i
            const props = {
              className: `film-chapter-pill ${active ? 'is-active' : ''}`,
              'aria-current': active || undefined,
            }
            const contents = (
              <>
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
                <small className="film-chapter-time">{formatTime(time)}</small>
                <ArrowUpRight size={13} className="film-chapter-arrow" aria-hidden="true" />
              </>
            )
            if (!to) {
              return (
                <button
                  key={label}
                  type="button"
                  {...props}
                  aria-label="问助手，了解片中的巴黎"
                  aria-haspopup="dialog"
                  onClick={() => {
                    videoRef.current?.pause()
                    openAssistant({ kind: 'destination', slug: 'paris' })
                  }}
                >
                  {contents}
                </button>
              )
            }
            return (
              <Link key={to} to={to} {...props} onClick={() => {
                videoRef.current?.pause()
                onNavigate?.()
              }}>
                {contents}
              </Link>
            )
          })}
        </nav>

        {variant === 'guide' && (
          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-line/70 pt-6">
            <p className="text-sm text-ink-3">看完短片后，随时从首页或直接搜索开始规划你的下一站。</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/search" onClick={onNavigate} className="btn btn-secondary">
                直接搜索目的地
              </Link>
              <Link to="/" onClick={onNavigate} className="btn btn-primary">
                <span>进入此程首页</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
