import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Compass, Heart, Layers, MapPin, Play, Search } from 'lucide-react'
import { FILM_PLAY_EVENT, FILM_SECTION_ID } from '../lib/film'
import { setFilmPlaying } from '../lib/store'

const STOPS = [
  { time: 4.8, label: '找灵感', to: '/find', Icon: Compass },
  { time: 10.8, label: '搜地点', to: '/search', Icon: Search },
  { time: 15.6, label: '比花费', to: '/compare', Icon: Layers },
  { time: 24.0, label: '看收藏', to: '/favorites', Icon: Heart },
  { time: 27.6, label: '逛世界', to: '/destinations', Icon: MapPin },
] as const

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

/** 内嵌式 36 秒品牌短片放映区：替代弹窗，直接融入 /guide 与首页的纵向浏览流中 */
export function FilmShowcase({
  variant,
  onNavigate,
}: {
  variant: 'guide' | 'home'
  onNavigate?: () => void
}) {
  const loc = useLocation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const [videoSrc, setVideoSrc] = useState('/media/film/launch.mp4')

  const startPlayback = async (restart = false) => {
    setStarted(true)
    if (!cachedFilmBlobUrl) {
      cachedFilmBlobUrl = resolvePlayableFilm('/media/film/launch.mp4')
    }
    const resolved = await cachedFilmBlobUrl
    setVideoSrc(resolved)
    const v = videoRef.current
    if (!v) return
    if (v.src !== resolved && resolved.startsWith('blob:')) {
      v.src = resolved
    }
    if (restart || v.ended) v.currentTime = 0
    v.play().catch(() => {})
  }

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

  const onTimeUpdate = () => {
    const t = videoRef.current?.currentTime ?? 0
    const idx = STOPS.findIndex((s, i) => t >= s.time && t < (STOPS[i + 1]?.time ?? 100))
    setActiveIdx(idx)
  }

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
              <em lang="en">Tripscape Film · 00:36</em>
            </p>
            <h2 id="inline-film-title">从一句想去，到选好下一站</h2>
          </div>
          <p className="film-showcase-sub">
            36 秒快速了解此程：按季节与预算找灵感、用别称直搜景点、双城比花费，把心动收入下一程。
          </p>
        </div>

        <div className="film-stage-card dark-section">
          <div className="film-player-wrap">
            <video
              ref={videoRef}
              src={videoSrc}
              poster="/media/film/launch-poster.avif"
              controls={started}
              playsInline
              preload="metadata"
              onPlay={() => {
                setStarted(true)
                setPlaying(true)
                setFilmPlaying(true)
              }}
              onPause={() => {
                setPlaying(false)
                setFilmPlaying(false)
              }}
              onEnded={() => {
                setPlaying(false)
                setFilmPlaying(false)
              }}
              onTimeUpdate={onTimeUpdate}
              aria-label="此程发布短片：下一程，去哪里？"
            />
            {!playing && !started && (
              <button
                type="button"
                className="film-poster-play"
                onClick={() => void startPlayback(false)}
                aria-label="播放此程发布短片，时长 36 秒"
              >
                <span className="film-poster-pill">
                  <span className="film-poster-dot" aria-hidden="true">
                    <Play size={15} fill="currentColor" />
                  </span>
                  <strong>播放此程短片</strong>
                  <span className="film-poster-time">00:36</span>
                </span>
                <span className="film-poster-note">点击画面即可播放 · 播放时自动暂停背景音乐</span>
              </button>
            )}
          </div>

          <div className="film-stage-foot">
            <div className="film-stage-meta">
              <span>跟着短片，直接体验这些功能</span>
              <a href="/media/film/launch-credits.txt" target="_blank" rel="noreferrer">
                短片署名与许可
              </a>
            </div>
            <nav className="film-locations" aria-label="短片中的旅行功能">
              {STOPS.map(({ label, to, Icon }, i) => (
                <Link
                  key={to}
                  to={to}
                  aria-current={activeIdx === i ? 'true' : undefined}
                  onClick={onNavigate}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>

        {variant === 'guide' && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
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
