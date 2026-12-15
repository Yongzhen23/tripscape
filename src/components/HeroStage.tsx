import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Compass, Film, Image as ImageIcon, Info, MapPin, Maximize2, Pause, Play, X } from 'lucide-react'
import { openFilm, uiStore } from '../lib/store'
import { useFromState } from '../lib/nav'

export interface HeroSlide {
  id: string
  title: string
  en: string
  place: string
  line: string
  to: string
  action: string
  image: string
  video?: string
  illustration?: boolean
  focus: string
  creditAuthor: string
  creditUrl?: string
  license?: string
  licenseUrl?: string
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'london',
    title: '伦敦',
    en: 'London',
    place: '英国 · 泰晤士河',
    line: '在河边等一等，等这座城为你亮灯。',
    to: '/attractions/tower-bridge',
    action: '探索景点',
    image: '/media/motion/london.avif',
    video: '/media/motion/london.mp4',
    focus: '56% 58%',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/tower-bridge-in-london-during-sunset-4457/',
    license: 'Mixkit Free',
    licenseUrl: 'https://mixkit.co/license/modal/videoFree/',
  },
  {
    id: 'canyon',
    title: '大峡谷',
    en: 'Grand Canyon',
    place: '美国 · 亚利桑那州',
    line: '沿着河流的弯，读一读大地的年轮。',
    to: '/attractions/grand-canyon',
    action: '探索景点',
    image: '/media/motion/canyon.avif',
    video: '/media/motion/canyon.mp4',
    focus: '60% 50%',
    creditAuthor: 'Richard Burton / NPS',
    creditUrl: 'https://www.nps.gov/media/video/view.htm?id=C2A43648-155D-451F-6722A3EAFE93E679',
    license: 'Public Domain',
    licenseUrl: 'https://www.nps.gov/grca/learn/photosmultimedia/b-roll_hd_index.htm',
  },
  {
    id: 'paris',
    title: '巴黎',
    en: 'Paris',
    place: '法国 · 塞纳河畔',
    line: '云影越过屋顶，风从塞纳河吹来。',
    to: '/destinations/paris',
    action: '探索城市',
    image: '/media/motion/paris.avif',
    video: '/media/motion/paris.mp4',
    focus: '88% 24%',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/the-eiffel-tower-and-the-buildings-near-it-4145/',
    license: 'Mixkit Free',
    licenseUrl: 'https://mixkit.co/license/modal/videoFree/',
  },
  {
    id: 'huangshan',
    title: '黄山',
    en: 'Huangshan',
    place: '中国 · 安徽',
    line: '在松与石之间，等一场云海日出。',
    to: '/attractions/huangshan',
    action: '探索景点',
    image: '/media/editorial/huangshan.avif',
    illustration: true,
    focus: '78% 31%',
    creditAuthor: 'AI 创作 · 黄山意象',
  },
  {
    id: 'tokyo',
    title: '东京',
    en: 'Tokyo',
    place: '日本 · 东京湾',
    line: '桥上的车灯，把星光一路送进海里。',
    to: '/destinations/tokyo',
    action: '探索城市',
    image: '/media/motion/tokyo.avif',
    video: '/media/motion/tokyo.mp4',
    focus: '34% 53%',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/city-of-tokyo-at-night-4383/',
    license: 'Mixkit Free',
    licenseUrl: 'https://mixkit.co/license/modal/videoFree/',
  },
  {
    id: 'sydney',
    title: '悉尼',
    en: 'Sydney',
    place: '澳大利亚 · 悉尼港',
    line: '跟着渡轮的白浪，去看海上的风帆。',
    to: '/attractions/sydney-opera-house',
    action: '探索景点',
    image: '/media/motion/sydney.avif',
    video: '/media/motion/sydney.mp4',
    focus: '48% 76%',
    creditAuthor: 'SandwichCafe',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Sydney_Opera_House_from_Ferry_video_-1.webm',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
]

const DURATION_MS = 8500
const pad2 = (n: number) => String(n).padStart(2, '0')

function SlideCredit({ slide }: { slide: HeroSlide }) {
  if (!slide.creditUrl) return <span>{slide.creditAuthor}</span>
  return (
    <>
      <a href={slide.creditUrl} target="_blank" rel="noreferrer">
        {slide.creditAuthor}
      </a>
      {slide.license && (
        <>
          {' · '}
          {slide.licenseUrl ? (
            <a href={slide.licenseUrl} target="_blank" rel="noreferrer license">
              {slide.license}
            </a>
          ) : (
            slide.license
          )}
        </>
      )}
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
        <img src={slide.image} alt={`${slide.title} · ${slide.place}`} />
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

/** P0-B1 & P0-B2：首页全屏画册级实拍视频与黄山云海视差轮播舞台 */
export function HeroStage() {
  const from = useFromState()
  const ui = uiStore.use()
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(reducedMotion)
  const [photoMode, setPhotoMode] = useState(reducedMotion)
  const [inView, setInView] = useState(true)
  const [hidden, setHidden] = useState(false)
  const [lightbox, setLightbox] = useState<HeroSlide | null>(null)
  const [playingVideos, setPlayingVideos] = useState<Record<string, boolean>>({})

  const rootRef = useRef<HTMLElement>(null)
  const progressRef = useRef<HTMLElement>(null)
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])
  const elapsedRef = useRef(0)
  const swipeRef = useRef<{ x: number; y: number } | null>(null)

  const blocked = Boolean(ui.assistant || ui.feedback || ui.film || ui.manual || lightbox)
  const activePlaying = inView && !paused && !photoMode && !blocked && !hidden
  const slide = HERO_SLIDES[index]

  const goTo = useCallback((next: number) => {
    elapsedRef.current = 0
    if (progressRef.current) progressRef.current.style.transform = 'scaleX(0)'
    setIndex(((next % HERO_SLIDES.length) + HERO_SLIDES.length) % HERO_SLIDES.length)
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
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.12 },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!inView || blocked || e.altKey || e.metaKey || e.ctrlKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, dialog, [contenteditable="true"]')) return
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        goTo(index + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goTo(index - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inView, blocked, index, goTo])

  // 控制当前页静音视频按需加载与播放
  useEffect(() => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return
      const s = HERO_SLIDES[i]
      if (i !== index || !activePlaying || !s.video) {
        video.pause()
        return
      }
      if (!video.getAttribute('src')) {
        video.src = s.video
      }
      if (video.paused) {
        video.play().catch(() => {})
      }
    })
  }, [index, activePlaying])

  // 8.5s 帧级平滑进度条与自动轮播
  useEffect(() => {
    if (paused || blocked || !inView || hidden) return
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
  }, [paused, blocked, inView, hidden, index, goTo])

  return (
    <>
      <section
        ref={rootRef}
        data-block="P0-B1"
        aria-roledescription="轮播"
        aria-label="此程风景精选"
        className={`journey dark-section ${photoMode ? 'still' : ''} ${paused || blocked || !inView ? 'frozen' : ''}`}
        onPointerDown={(e) => {
          if (e.button !== 0 || (e.target as HTMLElement).closest('button, a')) return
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
          if (paused || photoMode || e.pointerType !== 'mouse' || !rootRef.current) return
          const rect = rootRef.current.getBoundingClientRect()
          const sx = (0.5 - (e.clientX - rect.left) / rect.width) * 16
          const sy = (0.5 - (e.clientY - rect.top) / rect.height) * 9
          rootRef.current.style.setProperty('--shift-x', `${sx.toFixed(1)}px`)
          rootRef.current.style.setProperty('--shift-y', `${sy.toFixed(1)}px`)
        }}
      >
        <div className="journey-layers">
          {HERO_SLIDES.map((s, i) => (
            <div
              key={s.id}
              aria-hidden="true"
              className={`landscape scene-${i} ${s.video ? 'live-view' : ''} ${i === index ? 'is-current' : ''}`}
              style={{ ['--focus' as string]: s.focus }}
            >
              <div className="landscape-motion">
                <img
                  className="vista"
                  src={s.image}
                  alt=""
                  fetchPriority={i === 0 ? 'high' : 'low'}
                />
                {s.video && (
                  <video
                    ref={(el) => {
                      videoRefs.current[i] = el
                    }}
                    muted
                    loop
                    playsInline
                    disablePictureInPicture
                    preload="none"
                    poster={s.image}
                    className={playingVideos[s.id] ? 'playing' : ''}
                    onPlaying={() => setPlayingVideos((p) => (p[s.id] ? p : { ...p, [s.id]: true }))}
                    onError={() => setPlayingVideos((p) => ({ ...p, [s.id]: false }))}
                  />
                )}
                {s.illustration && (
                  <>
                    <div className="mist-bank" />
                    <img className="near-peak" src={s.image} alt="" />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="journey-shade" aria-hidden="true" />

        <div className="journey-inner container-page">
          <div className="journey-story">
            <div key={slide.id} className="story-copy enter" aria-live={paused ? 'polite' : 'off'} aria-atomic="true">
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
              <Link
                to={slide.to}
                state={from}
                className="explore-spot"
                aria-label={`${slide.action} · ${slide.title}`}
              >
                <Compass size={18} aria-hidden="true" />
                <span>{slide.action}</span>
              </Link>
              <button type="button" className="watch-film" onClick={openFilm}>
                <span>
                  <Play size={14} fill="currentColor" aria-hidden="true" />
                </span>
                观看此程短片
              </button>
            </div>
          </div>

          <div className="journey-bar" data-block="P0-B2" role="group" aria-label="风景轮播控制">
            <div className="scene-nav">
              <button type="button" className="circle-action" aria-label="上一幅" onClick={() => goTo(index - 1)}>
                <ChevronLeft size={19} />
              </button>
              <button type="button" className="circle-action" aria-label="下一幅" onClick={() => goTo(index + 1)}>
                <ChevronRight size={19} />
              </button>
              <div className="scene-meter" aria-hidden="true">
                <span className="current-number">{pad2(index + 1)}</span>
                <div className="time-track">
                  <i ref={progressRef} style={{ transform: 'scaleX(0)' }} />
                </div>
                <span>{pad2(HERO_SLIDES.length)}</span>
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

            <div className="scene-strip" role="group" aria-label="选择风景">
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
                  <img src={s.image} style={{ objectPosition: s.focus }} alt="" />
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
            <button
              type="button"
              aria-label="查看大图"
              title="查看大图"
              onClick={() => setLightbox(slide)}
            >
              <Maximize2 size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="story-credit">
            <SlideCredit slide={slide} />
          </div>
        </div>
      </section>

      {lightbox && <LightboxDialog slide={lightbox} onClose={() => setLightbox(null)} />}
    </>
  )
}
