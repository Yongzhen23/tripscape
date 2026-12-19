import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Compass, Film, Image as ImageIcon, Info, MapPin, Maximize2, Pause, Play, X } from 'lucide-react'
import { HERO_SLIDES, type HeroSlide } from '../data/heroSlides'
import { heroStageMemory, uiStore } from '../lib/store'
import { scrollToInlineFilm } from '../lib/film'
import { useFromState } from '../lib/nav'
import { CoverImage } from './CoverImage'

const DURATION_MS = 8500
const COUNT = HERO_SLIDES.length
const pad2 = (n: number) => String(n).padStart(2, '0')
const wrap = (n: number) => ((n % COUNT) + COUNT) % COUNT
/** 当前场景与前后相邻场景才挂载海报与视频地址 */
const isNear = (i: number, index: number) => {
  const d = Math.abs(i - index)
  return Math.min(d, COUNT - d) <= 1
}

type StageMode = typeof heroStageMemory.mode
/** 离开首页再回来沿用上次的封面/轮播状态与场景；进入使用指南时重置（与 HTML 版 stageState 一致） */
const memory = heroStageMemory

function SlideCredit({ slide }: { slide: HeroSlide }) {
  return (
    <>
      <a href={slide.creditUrl} target="_blank" rel="noreferrer">
        {slide.creditAuthor}
      </a>
      {' · '}
      <a href={slide.licenseUrl} target="_blank" rel="noreferrer license">
        {slide.license}
      </a>
    </>
  )
}

function LightboxDialog({ slide, onClose }: { slide: HeroSlide; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={`${slide.title}大图预览`}
      className="lightbox-dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="lightbox-frame">
        <CoverImage src={slide.image} alt={`${slide.title} · ${slide.place}`} />
        <div className="lightbox-bar">
          <div>
            <strong>
              {slide.title} <em lang="en">{slide.en}</em>
            </strong>
            <div className="mt-0.5 text-xs text-white/75">
              {slide.place} · <SlideCredit slide={slide} />
            </div>
          </div>
          <button type="button" className="lightbox-close" onClick={onClose}>
            <X size={16} aria-hidden="true" />
            关闭预览
          </button>
        </div>
      </div>
    </dialog>
  )
}

/** 短片封面首屏：平板 + 手机样机、标题与两个入口（播放短片 / 直接看风景） */
function FilmCover({ onPlay, onScenes }: { onPlay: () => void; onScenes: () => void }) {
  return (
    <div className="film-intro" data-cover="c">
      <div className="container-page premiere">
        <div className="film-copy">
          <div className="film-kicker">
            此程短片 <i aria-hidden="true" /> <em lang="en">Tripscape Film</em>
          </div>
          <h1>
            从一眼心动<span>到一路风景</span>
          </h1>
          <p>
            <span className="promise-first">不卖票、无推广，</span>用可核实的资料帮你看清下一座城。
          </p>
          <div className="film-actions">
            <button type="button" className="start-film" onClick={onPlay} aria-label="播放此程短片，88 秒">
              <Play size={18} fill="currentColor" aria-hidden="true" />
              播放短片 <span aria-hidden="true">01:28</span>
            </button>
            <button type="button" className="pass-film" onClick={onScenes}>
              直接看风景
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="product-preview" aria-hidden="true">
          <div className="devices">
            <div className="device tablet">
              <CoverImage src="/media/editorial/tablet.avif" alt="" width={1380} height={930} fetchPriority="high" />
            </div>
            <div className="device phone">
              <CoverImage src="/media/editorial/phone.avif" alt="" width={585} height={1223} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** P0-B1 & P0-B2：首页短片封面 → 十景实拍视频轮播舞台 */
export function HeroStage() {
  const from = useFromState()
  const ui = uiStore.use()
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const [mode, setModeState] = useState<StageMode>(memory.mode)
  const [index, setIndex] = useState(memory.index)
  const [paused, setPaused] = useState(reducedMotion)
  const [photoMode, setPhotoMode] = useState(reducedMotion)
  const [inView, setInView] = useState(true)
  const [hidden, setHidden] = useState(false)
  const [lightbox, setLightbox] = useState<HeroSlide | null>(null)
  const [playingVideos, setPlayingVideos] = useState<Record<string, boolean>>({})
  /** 已经显示过的场景保留海报，避免切回时闪烁 */
  const [visited, setVisited] = useState<Set<number>>(() => new Set([memory.index]))

  const rootRef = useRef<HTMLElement>(null)
  const progressRef = useRef<HTMLElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])
  const elapsedRef = useRef(0)
  const swipeRef = useRef<{ x: number; y: number } | null>(null)
  const focusOnEnterRef = useRef(false)

  // 点「直接看风景」后被点的按钮随封面卸载，焦点移到轮播的第一个操作上（与 HTML 版一致）
  useEffect(() => {
    if (mode !== 'scenes' || !focusOnEnterRef.current) return
    focusOnEnterRef.current = false
    rootRef.current?.querySelector<HTMLElement>('.story-actions a, .story-actions button')?.focus({ preventScroll: true })
  }, [mode])

  const scenes = mode === 'scenes'
  const blocked = Boolean(ui.assistant || ui.feedback || ui.filmPlaying || ui.manual || ui.auth || lightbox)
  const activePlaying = scenes && inView && !paused && !photoMode && !blocked && !hidden
  const slide = HERO_SLIDES[index]

  const setMode = useCallback((next: StageMode) => {
    memory.mode = next
    setModeState(next)
  }, [])

  const goTo = useCallback((next: number) => {
    elapsedRef.current = 0
    if (progressRef.current) progressRef.current.style.transform = 'scaleX(0)'
    const i = wrap(next)
    memory.index = i
    setIndex(i)
    setVisited((v) => (v.has(i) ? v : new Set(v).add(i)))
  }, [])

  const enterScenes = useCallback(() => {
    focusOnEnterRef.current = true
    setMode('scenes')
    const root = rootRef.current
    if (root && root.getBoundingClientRect().top < -40) {
      root.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
    }
  }, [reducedMotion, setMode])

  const location = useLocation()
  useEffect(() => {
    if (new URLSearchParams(location.search).get('scenes') === '1') enterScenes()
  }, [location.key, location.search, enterScenes])

  // 平滑下滑到首页内嵌短片区并开始播放（不再弹出模态框）
  const playFilm = useCallback(() => {
    scrollToInlineFilm(true)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => {
      setPaused(mq.matches)
      setPhotoMode(mq.matches)
    }
    const onVis = () => setHidden(document.hidden)
    mq.addEventListener('change', onChange)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      mq.removeEventListener('change', onChange)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const obs = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.12 })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    if (!scenes) return
    const onKey = (e: KeyboardEvent) => {
      if (!inView || blocked || e.altKey || e.metaKey || e.ctrlKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, dialog, [contenteditable="true"]')) return
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      e.preventDefault()
      goTo(index + (e.key === 'ArrowRight' ? 1 : -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [scenes, inView, blocked, index, goTo])

  // 缩略图条横向滚动时，让当前场景保持居中可见（十景在窄屏需横向滑动）
  useEffect(() => {
    if (!scenes) return
    const strip = stripRef.current
    const item = strip?.children[index] as HTMLElement | undefined
    if (!strip || !item || strip.scrollWidth <= strip.clientWidth) return
    const left = item.offsetLeft + (item.offsetWidth - strip.clientWidth) / 2
    strip.scrollTo({ left, behavior: reducedMotion ? 'auto' : 'smooth' })
  }, [scenes, index, reducedMotion])

  // 视频按需加载：当前场景播放；下一场景仅预取元数据；其余场景不设地址，离开相邻范围即释放
  useEffect(() => {
    if (!scenes) return
    videoRefs.current.forEach((video, i) => {
      if (!video) return
      const s = HERO_SLIDES[i]
      const current = i === index
      if (current && activePlaying) {
        video.preload = 'auto'
        if (video.getAttribute('src') !== s.video) video.src = s.video
        if (video.paused) video.play().catch(() => {})
        return
      }
      video.pause()
      const next = i === wrap(index + 1)
      if (next && activePlaying) {
        video.preload = 'metadata'
        if (video.getAttribute('src') !== s.video) video.src = s.video
      } else if (!current && !isNear(i, index) && video.getAttribute('src')) {
        video.removeAttribute('src')
        video.load()
        setPlayingVideos((p) => (p[s.id] ? { ...p, [s.id]: false } : p))
      }
    })
  }, [scenes, index, activePlaying])

  // 8.5s 帧级平滑进度条与自动轮播
  useEffect(() => {
    if (!scenes || paused || blocked || !inView || hidden) return
    let frame = 0
    let prev = performance.now()
    const tick = (now: number) => {
      elapsedRef.current += Math.min(100, Math.max(0, now - prev))
      prev = now
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${Math.min(elapsedRef.current / DURATION_MS, 1)})`
      }
      if (elapsedRef.current >= DURATION_MS) {
        goTo(index + 1)
      } else {
        frame = requestAnimationFrame(tick)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [scenes, paused, blocked, inView, hidden, index, goTo])

  return (
    <>
      <section
        ref={rootRef}
        data-block="P0-B1"
        data-mode={mode}
        aria-roledescription={scenes ? '轮播' : undefined}
        aria-label="此程短片与风景精选"
        className={`journey ${scenes ? 'dark-section' : ''} ${photoMode ? 'still' : ''} ${paused || blocked || !inView ? 'frozen' : ''}`}
        onPointerDown={(e) => {
          if (!scenes || e.button !== 0 || (e.target as HTMLElement).closest('button, a, .scene-strip')) return
          swipeRef.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={(e) => {
          const start = swipeRef.current
          if (!start) return
          const dx = e.clientX - start.x
          const dy = e.clientY - start.y
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            goTo(index + (dx < 0 ? 1 : -1))
          }
          swipeRef.current = null
        }}
        onPointerCancel={() => {
          swipeRef.current = null
        }}
        onPointerMove={(e) => {
          if (!scenes || paused || photoMode || e.pointerType !== 'mouse' || !rootRef.current) return
          const rect = rootRef.current.getBoundingClientRect()
          const sx = (0.5 - (e.clientX - rect.left) / rect.width) * 16
          const sy = (0.5 - (e.clientY - rect.top) / rect.height) * 9
          rootRef.current.style.setProperty('--shift-x', `${sx.toFixed(1)}px`)
          rootRef.current.style.setProperty('--shift-y', `${sy.toFixed(1)}px`)
        }}
      >
        {!scenes ? (
          <FilmCover onPlay={playFilm} onScenes={enterScenes} />
        ) : (
          <div className="scene-gallery" role="group" aria-label="旅行风景">
            <div className="journey-layers">
              {HERO_SLIDES.map((s, i) => {
                const mounted = visited.has(i) || isNear(i, index)
                return (
                  <div
                    key={s.id}
                    aria-hidden="true"
                    className={`landscape scene-${i} live-view ${i === index ? 'is-current' : ''}`}
                    style={{ ['--focus' as string]: s.focus }}
                  >
                    <div className="landscape-motion">
                      {mounted && (
                        <CoverImage className="vista" src={s.image} alt="" fetchPriority={i === index ? 'high' : 'low'} />
                      )}
                      <video
                        ref={(el) => {
                          videoRefs.current[i] = el
                        }}
                        muted
                        loop
                        playsInline
                        disablePictureInPicture
                        preload="none"
                        className={playingVideos[s.id] ? 'playing' : ''}
                        onPlaying={() => setPlayingVideos((p) => (p[s.id] ? p : { ...p, [s.id]: true }))}
                        onError={() => setPlayingVideos((p) => (p[s.id] === false ? p : { ...p, [s.id]: false }))}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="journey-shade" aria-hidden="true" />

            <div className="journey-inner container-page">
              <div className="journey-story">
                <div key={slide.id} className="story-copy enter" aria-live={activePlaying ? 'off' : 'polite'} aria-atomic="true">
                  <div className="story-place">
                    <MapPin size={17} aria-hidden="true" />
                    <span>{slide.place}</span>
                  </div>
                  <h1 className={`story-title ${slide.title.length > 2 ? 'long-name' : ''}`}>
                    <span>{slide.title}</span>
                    <em lang="en">{slide.en}</em>
                  </h1>
                  <p>{slide.line}</p>
                </div>
                <div className="story-actions">
                  {slide.to && slide.action && (
                    <Link to={slide.to} state={from} className="explore-spot" aria-label={`${slide.action} · ${slide.title}`}>
                      <Compass size={18} aria-hidden="true" />
                      <span>{slide.action}</span>
                    </Link>
                  )}
                  <button type="button" className="watch-film" onClick={playFilm}>
                    <span>
                      <Play size={14} fill="currentColor" aria-hidden="true" />
                    </span>
                    回看此程短片
                  </button>
                </div>
              </div>

              <div className="journey-bar" data-block="P0-B2" role="group" aria-label="风景轮播控制">
                <div className="scene-nav">
                  <button type="button" className="circle-action" aria-label="上一站" onClick={() => goTo(index - 1)}>
                    <ChevronLeft size={19} />
                  </button>
                  <button type="button" className="circle-action" aria-label="下一站" onClick={() => goTo(index + 1)}>
                    <ChevronRight size={19} />
                  </button>
                  <div className="scene-meter" aria-hidden="true">
                    <span className="current-number">{pad2(index + 1)}</span>
                    <div className="time-track">
                      <i ref={progressRef} style={{ transform: 'scaleX(0)' }} />
                    </div>
                    <span>{pad2(COUNT)}</span>
                  </div>
                  <button
                    type="button"
                    className="circle-action bare"
                    aria-label={paused ? '播放轮播' : '暂停轮播'}
                    title={paused ? '播放轮播' : '暂停轮播'}
                    onClick={() => {
                      if (photoMode) {
                        setPhotoMode(false)
                        setPaused(false)
                      } else {
                        setPaused((p) => !p)
                      }
                    }}
                  >
                    {paused ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
                  </button>
                </div>

                <div ref={stripRef} className="scene-strip" role="group" aria-label="选择风景">
                  {HERO_SLIDES.map((s, i) => (
                    <button
                      type="button"
                      key={s.id}
                      className="scene-choice"
                      aria-pressed={i === index}
                      aria-label={`切换到${s.title}`}
                      title={s.title}
                      onClick={() => goTo(i)}
                    >
                      <CoverImage src={s.image} style={{ objectPosition: s.focus }} alt="" loading="lazy" decoding="async" />
                      <span>{s.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              <Link to="/guide" className="guide-jump">
                <Info size={16} aria-hidden="true" />
                <span>使用指南 →</span>
              </Link>

              <div className="image-tools">
                <button
                  type="button"
                  title={photoMode ? '切换为动态漫游' : '切换为静帧画廊'}
                  onClick={() => {
                    const nextPhoto = !photoMode
                    setPhotoMode(nextPhoto)
                    setPaused(nextPhoto)
                  }}
                >
                  {photoMode ? <Film size={14} aria-hidden="true" /> : <ImageIcon size={14} aria-hidden="true" />}
                  <span>{photoMode ? '动态漫游' : '静帧'}</span>
                </button>
                <button type="button" aria-label="查看大图" title="查看大图" onClick={() => setLightbox(slide)}>
                  <Maximize2 size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="story-credit">
                <SlideCredit slide={slide} />
              </div>
            </div>
          </div>
        )}
      </section>

      {lightbox && <LightboxDialog slide={lightbox} onClose={() => setLightbox(null)} />}
    </>
  )
}
