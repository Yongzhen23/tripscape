import { Link } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import type { Attraction, Destination } from '../data/types'
import { photos } from '../data/photos'
import { useFromState } from '../lib/nav'
import { DestinationCover } from './DestinationCover'
import { Photo } from './Photo'
import { LandscapeTags, ThemeTags } from './ui'
import { CompareButton, FavoriteButton } from './Actions'
import type { ReactNode } from 'react'

/** 目的地图文卡片（P0-B3、P2-B2、P4-B2）：封面、概况摘要、主题标签、收藏、加入对比 */
export function DestinationCard({ d, extra, compact = false }: { d: Destination; extra?: ReactNode; compact?: boolean }) {
  const from = useFromState()
  return (
    <article className="card card-link flex h-full flex-col overflow-hidden">
      <DestinationCover d={d} className={compact ? 'aspect-[4/3]' : 'aspect-[16/10]'} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
      <div className={`flex flex-1 flex-col gap-3 ${compact ? 'p-4' : 'p-5'}`}>
        <div>
          <h3 className="text-[17px] leading-snug font-bold">
            <Link to={`/destinations/${d.slug}`} state={from} className="after:absolute after:inset-0 after:content-['']">
              {d.name}
            </Link>
          </h3>
          <p className="meta mt-0.5">
            {d.country} · {d.continent}
          </p>
        </div>
        <p className="text-[14.5px] leading-relaxed text-ink-2">{d.summary}</p>
        <ThemeTags themes={d.themes.map((t) => t.theme)} />
        {extra}
        <div className="relative z-10 mt-auto flex flex-wrap gap-2 pt-1">
          <CompareButton slug={d.slug} />
          <FavoriteButton type="destination" id={d.slug} name={d.name} iconOnly={compact} />
        </div>
      </div>
    </article>
  )
}

/** 景点图文卡片（P0-B4、P3-B2、P4-B3、P2.1-B5）：照片、规范名、景观类型、地理归属、摘要、收藏 */
export function AttractionCard({ a, extra, hideFav = false }: { a: Attraction; extra?: ReactNode; hideFav?: boolean }) {
  const from = useFromState()
  return (
    <article className="card card-link flex h-full flex-col overflow-hidden">
      {a.photoId && photos[a.photoId] ? (
        <Photo photo={photos[a.photoId]} className="aspect-[3/2]" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
      ) : (
        <div className="grid aspect-[3/2] place-items-center bg-mint px-6 text-center" aria-hidden="true">
          <span className="text-[20px] font-bold text-brand-900/70">{a.name}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2.5 p-5">
        {a.landscapeTypes.length > 0 && <LandscapeTags types={a.landscapeTypes} />}
        <h3 className="text-[17px] leading-snug font-bold">
          <Link to={`/attractions/${a.slug}`} state={from} className="after:absolute after:inset-0 after:content-['']">
            {a.name}
          </Link>
        </h3>
        <p className="meta -mt-1 flex items-center gap-1">
          <MapPin size={13} aria-hidden="true" />
          {a.location.split('，')[0]}
        </p>
        <p className="text-[14.5px] leading-relaxed text-ink-2">{a.summary}</p>
        {extra}
        {!hideFav && (
          <div className="relative z-10 mt-auto pt-1">
            <FavoriteButton type="attraction" id={a.slug} name={a.name} />
          </div>
        )}
      </div>
    </article>
  )
}
