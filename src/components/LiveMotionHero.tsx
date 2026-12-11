// LiveMotionHero：动态实景照片 + 氛围云雾 + 景深分层的编辑型 hero（首页 P0、目的地详情 P2.1、景点详情 P3.1 共用）。
// 分层（由后到前）：
//   1. 背景照片（Ken Burns 缓慢推拉平移，滚动时下移 = 视差）
//   2. 超大中英双语标题（滚动时移动得比照片慢，形成景深）
//   3. 同一张照片的“前景”副本：CSS mask 只保留标题下半部以下的画面，盖住标题下缘 → 标题像在画面“之后”
//   4. 两层缓慢漂移的云雾（CSS 径向渐变，自行生成）+ 一层缓慢移动的暖色光线
//   5. 可读性渐变、正文（导语、按钮、署名）
// 只用 CSS 动画与少量 JS（滚动写入 --p、测量标题位置写入 --fg），不引入依赖。prefers-reduced-motion 时全部静止。
// 照片必须来自数据集中许可明确的真实照片，并在 credit 中署名。
import { useEffect, useRef, type ReactNode } from 'react'
import type React from 'react'
import { useReducedMotion } from '../lib/geo'

export interface HeroImage {
  src: string
  srcSet?: string
  alt: string
  /** object-position，例如 '50% 40%' */
  focus?: string
}

export function LiveMotionHero({
  image,
  title,
  en,
  kicker,
  children,
  aside,
  top,
  bottom,
  credit,
  block,
  size = 'xl',
  fog = 'rgba(255, 246, 236, 0.55)',
  className = '',
  overlayHeader = true,
}: {
  image: HeroImage | null
  title: ReactNode
  en?: ReactNode
  kicker?: ReactNode
  /** 标题下方的导语与按钮 */
  children?: ReactNode
  /** 标题右侧（如 P2.1 的 01/02/03 编号索引） */
  aside?: ReactNode
  /** 顶部一行（返回、面包屑） */
  top?: ReactNode
  /** 底部一行（导读栏、任务入口） */
  bottom?: ReactNode
  credit?: ReactNode
  block?: string
  size?: 'xl' | 'lg'
  fog?: string
  className?: string
  /** 顶部导航透明叠加在 hero 上：为导航栏留出高度 */
  overlayHeader?: boolean
}) {
  const ref = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  // 通知页头：本页有动态 hero，导航可透明叠加
  useEffect(() => {
    const root = document.documentElement
    root.dataset.hero = '1'
    window.dispatchEvent(new Event('lmh'))
    return () => {
      delete root.dataset.hero
      window.dispatchEvent(new Event('lmh'))
    }
  }, [])

  // 测量标题位置：前景遮罩从标题高度的 55% 处开始变实
  useEffect(() => {
    const el = ref.current, t = titleRef.current
    if (!el || !t) return
    const measure = () => {
      const r = el.getBoundingClientRect(), tr = t.getBoundingClientRect()
      if (!r.height) return
      const line = (tr.top - r.top + tr.height * 0.58) / r.height
      el.style.setProperty('--fg', `${Math.round(Math.min(0.92, Math.max(0.3, line)) * 1000) / 10}%`)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    ro.observe(t)
    document.fonts?.ready.then(measure).catch(() => {})
    return () => ro.disconnect()
  }, [])

  // 滚动视差：--p 为 0（顶部）→ 1（hero 完全滚出）
  useEffect(() => {
    const el = ref.current
    if (!el || reduced) {
      el?.style.setProperty('--p', '0')
      return
    }
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const h = el.offsetHeight || 1
        const p = Math.min(1, Math.max(0, window.scrollY / h))
        el.style.setProperty('--p', p.toFixed(4))
      })
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', on)
    }
  }, [reduced])

  const img = image && (
    <img src={image.src} srcSet={image.srcSet} sizes="100vw" alt="" aria-hidden="true" decoding="async" style={{ objectPosition: image.focus ?? '50% 50%' }} />
  )
  // 标题层里的标题副本（装饰，aria-hidden）：用 div，避免页面出现两个 h1
  const head = (
    <div className="lmh-copy">
      {kicker && <div className="lmh-kicker lmh-ghost">{kicker}</div>}
      <div ref={titleRef as React.RefObject<HTMLDivElement>} className={`lmh-title lmh-title--${size}`}>
        <span className="lmh-zh">{title}</span>
        {en && <span className="lmh-en">{en}</span>}
      </div>
    </div>
  )

  return (
    <section ref={ref} data-block={block} className={`lmh dark-section ${overlayHeader ? 'lmh--overlay' : ''} ${className}`} style={{ ['--fog' as string]: fog }}>
      {image && (
        <div className="lmh-layer lmh-bg" aria-hidden="true">
          <div className="lmh-kb">{img}</div>
        </div>
      )}
      <div className="lmh-layer lmh-tint" aria-hidden="true" />
      {/* 标题层：只显示标题（其余文字占位不可见，保证与正文层完全对齐） */}
      <div className="lmh-layer lmh-titlelayer" aria-hidden="true">
        <div className="lmh-frame">
          {top && <div className="lmh-top lmh-ghost">{top}</div>}
          <div className="lmh-main">
            <div className="lmh-left">
              {head}
              {children && <div className="lmh-ghost">{children}</div>}
            </div>
            {aside && <div className="lmh-aside lmh-ghost">{aside}</div>}
          </div>
          {bottom && <div className="lmh-bottom lmh-ghost">{bottom}</div>}
        </div>
      </div>
      {image && (
        <div className="lmh-layer lmh-bg lmh-fg" aria-hidden="true">
          <div className="lmh-kb">{img}</div>
        </div>
      )}
      <div className="lmh-layer lmh-fog lmh-fog--a" aria-hidden="true" />
      <div className="lmh-layer lmh-fog lmh-fog--b" aria-hidden="true" />
      <div className="lmh-layer lmh-light" aria-hidden="true" />
      <div className="lmh-layer lmh-shade" aria-hidden="true" />
      {/* 正文层：真实的可读内容（标题在这一层不可见，但保留给读屏与布局） */}
      <div className="lmh-frame lmh-content">
        {top && <div className="lmh-top">{top}</div>}
        <div className="lmh-main">
          <div className="lmh-left">
            <div className="lmh-copy">
              {kicker && <div className="lmh-kicker">{kicker}</div>}
              <h1 className={`lmh-title lmh-title--${size} lmh-title--sr`}>
                <span className="lmh-zh">{title}</span>
                {en && <span className="lmh-en">{en}</span>}
              </h1>
            </div>
            {children}
          </div>
          {aside && <div className="lmh-aside">{aside}</div>}
        </div>
        {bottom && <div className="lmh-bottom">{bottom}</div>}
        {credit && <p className="lmh-credit">{credit}</p>}
      </div>
      {image && <span className="sr-only">{image.alt}</span>}
    </section>
  )
}
