import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { attractionBySlug } from '../data/attractions'
import { photos } from '../data/photos'
import { Credit } from './ui'
import { useFromState } from '../lib/nav'

// P0-B2 精选景观图片（映射表：R0002、R0005、R0014、R0017 等）
const slides = ['palace-museum', 'colosseum', 'sydney-opera-house', 'jiuzhaigou', 'machu-picchu', 'iguazu-argentina'].map((s) => attractionBySlug[s])
const INTERVAL = 6000

/** 可暂停的景观图片轮播：暂停/播放、前后切换、图下署名许可；遵循 prefers-reduced-motion（默认不自动播放） */
export function Carousel() {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(!reduced)
  const [hovering, setHovering] = useState(false)
  const from = useFromState()
  const timer = useRef<number | undefined>(undefined)
  const go = useCallback((n: number) => setI((n + slides.length) % slides.length), [])

  useEffect(() => {
    window.clearTimeout(timer.current)
    if (playing && !hovering) timer.current = window.setTimeout(() => go(i + 1), INTERVAL)
    return () => window.clearTimeout(timer.current)
  }, [i, playing, hovering, go])

  const a = slides[i]
  const p = photos[a.photoId!]
  return (
    <section
      data-block="P0-B2"
      aria-roledescription="轮播"
      aria-label="精选景观图片"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') go(i - 1)
        if (e.key === 'ArrowRight') go(i + 1)
      }}
    >
      <div className="card overflow-hidden">
        <Link to={`/attractions/${a.slug}`} state={from} className="card-link block" aria-label={`${a.name}，查看景点详情`} tabIndex={-1}>
          <div className="relative aspect-[4/3] overflow-hidden bg-mint sm:aspect-[16/8] lg:aspect-[21/9]">
            {slides.map((s, k) => {
              const ph = photos[s.photoId!]
              return (
                <img
                  key={s.slug}
                  src={ph.src}
                  srcSet={`${ph.thumb} ${ph.thumbWidth ?? 800}w, ${ph.src} ${ph.srcWidth ?? 1600}w`}
                  sizes="(min-width: 1304px) 1240px, 100vw"
                  alt={k === i ? ph.alt : ''}
                  aria-hidden={k !== i}
                  loading={k === 0 ? 'eager' : 'lazy'}
                  className={`zoom-img absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${k === i ? 'opacity-100' : 'opacity-0'}`}
                />
              )
            })}
          </div>
        </Link>
        <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:px-6">
          <div aria-live={playing ? 'off' : 'polite'} className="min-w-0">
            <p className="meta">
              第 {i + 1} / {slides.length} 张 · {a.landscapeTypes.join('、')}
            </p>
            <h3 className="mt-0.5 font-display text-[26px] leading-tight md:text-[30px]">
              {a.name}
              <span className="ml-2 text-[14px] font-normal text-ink-3">{a.location.split('，')[0]}</span>
            </h3>
            <p className="mt-1 text-[14.5px] text-ink-2">{a.summary}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => go(i - 1)} className="btn btn-secondary size-11 !p-0" aria-label="上一张">
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPlaying((v) => !v)} className="btn btn-secondary min-w-[92px]" aria-pressed={!playing}>
              {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {playing ? '暂停' : '播放'}
            </button>
            <button type="button" onClick={() => go(i + 1)} className="btn btn-secondary size-11 !p-0" aria-label="下一张">
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <Link to={`/attractions/${a.slug}`} state={from} className="btn btn-primary hidden lg:inline-flex">
              查看景点详情
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
      <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <Credit photo={p} />
        <a href="#featured-destinations" className="meta shrink-0 underline underline-offset-2 hover:text-ink-2">
          不便使用轮播？直接浏览下方列表
        </a>
      </div>
    </section>
  )
}
