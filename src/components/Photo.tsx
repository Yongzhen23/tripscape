import { useEffect, useRef, useState } from 'react'
import { ImageOff } from 'lucide-react'
import type { Photo as PhotoT } from '../data/types'

/**
 * 页面加载完、浏览器空闲后，把仍在等待的懒加载图片改为立即加载。
 * 这样首屏图片优先，但视口外的卡片图片不依赖滚动/视口时序，
 * 全页截图、打印或快速跳转锚点时也能显示。
 */
function whenIdle(cb: () => void) {
  const run = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(cb, { timeout: 1500 })
    else setTimeout(cb, 200)
  }
  if (document.readyState === 'complete') run()
  else window.addEventListener('load', run, { once: true })
}

/** 景观照片：webp 双尺寸；加载失败时在原位置说明，不留空白 */
export function Photo({
  photo,
  sizes = '(min-width: 1024px) 400px, 100vw',
  className = '',
  imgClassName = '',
  eager = false,
}: {
  photo: PhotoT
  sizes?: string
  className?: string
  imgClassName?: string
  eager?: boolean
}) {
  const [fallbackSrc, setFallbackSrc] = useState(false)
  const [failed, setFailed] = useState(false)
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    setFallbackSrc(false)
    setFailed(false)
  }, [photo.src, photo.thumb])
  useEffect(() => {
    if (eager) return
    let alive = true
    whenIdle(() => {
      const img = ref.current
      if (alive && img && !img.complete) img.loading = 'eager'
    })
    return () => {
      alive = false
    }
  }, [eager, photo.src])
  if (failed)
    return (
      <div className={`flex flex-col items-center justify-center gap-2 bg-mint text-center text-sm text-ink-2 ${className}`} role="img" aria-label={`${photo.alt}（图片加载失败）`}>
        <ImageOff size={22} aria-hidden="true" />
        <span>图片加载失败</span>
      </div>
    )
  return (
    <div className={`overflow-hidden bg-mint ${className}`}>
      <img
        ref={ref}
        src={photo.src}
        srcSet={fallbackSrc ? undefined : `${photo.thumb} ${photo.thumbWidth ?? 800}w, ${photo.src} ${photo.srcWidth ?? 1600}w`}
        sizes={fallbackSrc ? undefined : sizes}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding={eager ? 'sync' : 'auto'}
        onError={() => {
          if (!fallbackSrc) setFallbackSrc(true)
          else setFailed(true)
        }}
        className={`zoom-img block h-full w-full object-cover ${imgClassName}`}
      />
    </div>
  )
}
