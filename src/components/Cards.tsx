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

/** 目的地图文条目（P0-B3、P2-B2、P4-B2）：开放式图文（无框），照片 → 双语名 → 国家 → 摘要 → 主题 → 操作 */
export function DestinationCard({ d, extra, compact = false }: { d: Destination; extra?: ReactNode; compact?: boolean }) {
  const from = useFromState()
  return (
    <article className="tile tile-link group flex h-full flex-col">
      <div className="overflow-hidden rounded-[2px]">
        <DestinationCover d={d} className={compact ? 'aspect-[4/5]' : 'aspect-[4/3]'} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
      </div>
      <div className="flex flex-1 flex-col gap-2.5 pt-4">
        <div>
          <p className="t-label">{d.country} · {d.continent}</p>
          <h3 className="mt-1.5 font-display text-[24px] leading-tight text-ink">
            <Link to={`/destinations/${d.slug}`} state={from} className="tile-title after:absolute after:inset-0 after:content-['']">
              {d.name}
            </Link>
            {d.latin && <span className="t-en ml-2 text-[15px]">{d.latin}</span>}
          </h3>
        </div>
        <p className="t-small line-clamp-3 text-ink-2">{d.summary}</p>
        <ThemeTags themes={d.themes.map((t) => t.theme)} />
        {extra}
        <div className="relative z-10 mt-auto flex flex-wrap gap-2 pt-2">
          <CompareButton slug={d.slug} />
          <FavoriteButton type="destination" id={d.slug} name={d.name} iconOnly={compact} />
        </div>
      </div>
    </article>
  )
}

/** 景点图文条目（P0-B4、P3-B2、P4-B3、P2.1-B5）：照片、景观类型、规范名、地理归属、摘要、收藏 */
export function AttractionCard({ a, extra, hideFav = false }: { a: Attraction; extra?: ReactNode; hideFav?: boolean }) {
  const from = useFromState()
  return (
    <article className="tile tile-link group flex h-full flex-col">
      <div className="overflow-hidden rounded-[2px]">
        {a.photoId && photos[a.photoId] ? (
          <Photo photo={photos[a.photoId]} className="aspect-[4/3]" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" />
        ) : (
          <div className="grid aspect-[4/3] place-items-center bg-paper-2 px-6 text-center" aria-hidden="true">
            <span className="font-display text-[22px] text-ink-2">{a.name}</span>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 pt-4">
        {a.landscapeTypes.length > 0 && <LandscapeTags types={a.landscapeTypes} />}
        <h3 className="font-display text-[22px] leading-snug text-ink">
          <Link to={`/attractions/${a.slug}`} state={from} className="tile-title after:absolute after:inset-0 after:content-['']">
            {a.name}
          </Link>
          {a.nameEn && a.nameEn !== a.name && <span className="t-en ml-2 text-[14px]">{a.nameEn}</span>}
        </h3>
        <p className="t-meta flex items-center gap-1">
          <MapPin size={13} aria-hidden="true" />
          {a.location.split('，')[0]}
        </p>
        <p className="t-small line-clamp-3 text-ink-2">{a.summary}</p>
        {extra}
        {!hideFav && (
          <div className="relative z-10 mt-auto pt-2">
            <FavoriteButton type="attraction" id={a.slug} name={a.name} />
          </div>
        )}
      </div>
    </article>
  )
}
