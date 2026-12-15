import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Compass, Heart, Layers, MapPin, Search, X } from 'lucide-react'
import { closeFilm } from '../lib/store'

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
    /* fallback to direct URL */
  }
  return src
}

/** 36 秒品牌与功能发布短片弹窗：随播放时间高亮对应功能入口，打开期间自动静音随行音乐 */
export function FilmDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [activeIdx, setActiveIdx] = useState(-1)
  const [videoSrc, setVideoSrc] = useState('/media/film/launch.mp4')

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    dialog.showModal()
    return () => {
      videoRef.current?.pause()
      if (dialog.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    if (!cachedFilmBlobUrl) {
      cachedFilmBlobUrl = resolvePlayableFilm('/media/film/launch.mp4')
    }
    cachedFilmBlobUrl.then((resolved) => {
      if (cancelled) return
      setVideoSrc(resolved)
      const v = videoRef.current
      if (v) {
        v.currentTime = 0
        v.play().catch(() => {})
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const onTimeUpdate = () => {
    const t = videoRef.current?.currentTime ?? 0
    const idx = STOPS.findIndex((s, i) => t >= s.time && t < (STOPS[i + 1]?.time ?? 100))
    setActiveIdx(idx)
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="film-dialog-title"
      className="travel-dialog film-dialog"
      onCancel={closeFilm}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeFilm()
      }}
    >
      <div className="dialog-top">
        <h2 id="film-dialog-title">
          此程 <em lang="en">Tripscape</em>
        </h2>
        <button type="button" aria-label="关闭短片" onClick={closeFilm}>
          <X size={18} />
        </button>
      </div>
      <video
        ref={videoRef}
        src={videoSrc}
        poster="/media/film/launch-poster.avif"
        controls
        playsInline
        onTimeUpdate={onTimeUpdate}
        aria-label="此程发布短片：下一程，去哪里？"
      />
      <div className="film-bottom">
        <span>跟着短片，试试这些功能</span>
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
            onClick={closeFilm}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </dialog>
  )
}
