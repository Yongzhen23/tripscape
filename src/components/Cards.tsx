import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Accessibility, CalendarCheck, CalendarDays, ChevronDown, Clock, Landmark, Luggage, MapPin, Route, Ticket } from 'lucide-react'
import type { Attraction, Destination } from '../data/types'
import { photos } from '../data/photos'
import { useFromState } from '../lib/nav'
import { heritageText, milestonesFor, storyCredit, visitFields, visitInfo, type VisitField } from '../lib/attractionInfo'
import { DestinationCover } from './DestinationCover'
import { Milestones } from './DataBits'
import { Photo } from './Photo'
import { LandscapeTags, ThemeTags } from './ui'
import { CompareButton, FavoriteButton } from './Actions'

const sizes = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw'

/** 把连续的月份合并成区间，保留离散月份。 */
export function monthRanges(months: number[]) {
  if (months.length === 12) return '全年'
  const ranges: string[] = []
  for (let i = 0; i < months.length; i++) {
    const start = months[i]
    while (months[i + 1] === months[i] + 1) i++
    ranges.push(start === months[i] ? String(start) : `${start}–${months[i]}`)
  }
  return `${ranges.join('、')} 月`
}

function PlaceCard({ item, type, image, location, tags, story, extra, footer }: {
  item: Destination | Attraction
  type: 'destination' | 'attraction'
  image: ReactNode
  location: string
  tags: ReactNode
  story?: ReactNode
  extra?: ReactNode
  footer?: ReactNode
}) {
  const from = useFromState()
  const latin = 'latin' in item ? item.latin : item.nameEn
  return (
    <article className="card card-link flex h-full min-w-0 flex-col">
      <div className="overflow-hidden rounded-t-lg">{image}</div>
      <FavoriteButton type={type} id={item.slug} name={item.name} iconOnly />
      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <div>
          <p className="meta flex items-center gap-1"><MapPin size={14} aria-hidden="true" />{location}</p>
          <h3 className="t-h3 mt-1">
            <Link to={`/${type}s/${item.slug}`} state={from} className="tile-title after:absolute after:inset-0 after:rounded-lg after:content-['']">
              {item.name}
            </Link>
            {latin && latin !== item.name && <span className="ml-2 text-sm font-medium text-ink-3">{latin}</span>}
          </h3>
        </div>
        {!story && item.summary && <p className="t-small line-clamp-2">{item.summary}</p>}
        {tags}
        {story}
        {extra}
        {footer && <div className="mt-auto pt-1.5">{footer}</div>}
      </div>
    </article>
  )
}

export function DestinationCard({ d, extra }: { d: Destination; extra?: ReactNode }) {
  const months = d.suitableMonths?.months
  return (
    <PlaceCard
      item={d} type="destination" location={`${d.country} · ${d.continent}`}
      image={<DestinationCover d={d} className="aspect-[16/10]" sizes={sizes} />}
      tags={<ThemeTags themes={d.themes.map((t) => t.theme)} />}
      extra={extra}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3 border-t border-line pt-3">
          {months && months.length > 0 && (
            <span className="flex items-center gap-1.5 text-[13px]" title="依据气候数据推导">
              <CalendarDays size={15} aria-hidden="true" className="text-brand" />适宜月份 {monthRanges(months)}
            </span>
          )}
          <div className="relative z-10 ml-auto"><CompareButton slug={d.slug} /></div>
        </div>
      }
    />
  )
}

function QuickGuide({ a, info, reading, expanded, featured }: {
  a: Attraction; info: ReturnType<typeof visitInfo>; reading: boolean; expanded: boolean; featured: VisitField[]
}) {
  const from = useFromState()
  const rows = visitFields.filter(({ value }) => info[value] && !featured.includes(value) &&
    !(reading && (value === 'story' || value === 'milestones')))
  return (
    <details open={expanded} className="group relative z-10 border-t border-line">
      <summary className="flex min-h-11 items-center justify-between gap-2 pt-2 text-sm font-semibold text-brand">
        <span>{rows.length ? '速览参观指南' : '游览看点'}<span className="sr-only">：{a.name}</span></span>
        <ChevronDown aria-hidden="true" size={16} className="group-open:rotate-180" />
      </summary>
      <dl className="space-y-2.5 pt-1 text-sm leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
        {a.details && <div><dt className="sr-only">游览看点</dt><dd>{a.details.highlight}{info.scale}</dd></div>}
        {rows.map(({ value, label }) => (
          <div key={value}>
            <dt className="font-semibold text-ink">{label}</dt>
            <dd className="whitespace-pre-line">{value === 'story' ? <Link className="link" to={`/attractions/${a.slug}#story`} state={from}>{info.story}</Link> : info[value]}</dd>
          </div>
        ))}
        {info.address && <div><dt className="font-semibold text-ink">参考地址</dt><dd>{info.address}</dd></div>}
      </dl>
      <p className="meta mt-3">
        {a.visit && `${info.hours ? '当地时间 · ' : ''}核对于 ${a.visit.checked} · `}
        <Link className="link" to={`/attractions/${a.slug}#sources`} state={from}>查看来源</Link>
      </p>
    </details>
  )
}

function CardStory({ a, year }: { a: Attraction; year?: number }) {
  const from = useFromState()
  if (!a.details?.story) return null
  const { story } = a.details
  return (
    <div className="relative z-10 mt-1 border-t border-line pt-3">
      <h4 className="font-display text-[18px] leading-snug text-brand">
        <Link className="hover:underline" to={`/attractions/${a.slug}#story`} state={from}>{story.title}</Link>
      </h4>
      {story.body.split('\n').map((text) => <p key={text} className="mt-2 text-[15px] leading-[1.8] text-ink-2">{text}</p>)}
      <Milestones items={milestonesFor(a, year)} />
      <p className="meta mt-2">
        {storyCredit(a.details)} · <Link className="link" to={`/attractions/${a.slug}#sources`} state={from}>出处与许可</Link>
      </p>
    </div>
  )
}

const guideIcons = { hours: CalendarDays, duration: Clock, fee: Ticket, booking: CalendarCheck, luggage: Luggage, mobility: Accessibility, directions: Route }

export function AttractionCard({ a, extra, quickGuide, reading = false, background, featured = [], heritageIds, year }: {
  a: Attraction; extra?: ReactNode; quickGuide?: boolean | 'open'; reading?: boolean; background?: string; featured?: VisitField[]; heritageIds?: number[]; year?: number
}) {
  const photo = a.photoId ? photos[a.photoId] : null
  const info = visitInfo(a)
  const from = useFromState()
  return (
    <PlaceCard
      item={a} type="attraction" location={a.location.split('，')[0]}
      image={photo
        ? <Photo photo={photo} className="aspect-[16/10]" sizes={sizes} />
        : <div className="grid aspect-[16/10] place-items-center bg-mint px-6 text-center" aria-hidden="true"><span className="font-display text-xl text-brand">{a.name}</span></div>}
      tags={<LandscapeTags types={a.landscapeTypes} />}
      story={(background || reading) && <>
        {background && <div className="relative z-10 mt-1 border-t border-line pt-3">
          <p className="text-[15px] leading-[1.8] text-ink-2">{background}</p>
          <Link className="link mt-2 inline-block text-sm" to={`/attractions/${a.slug}#overview`} state={from}>阅读景点概况</Link>
        </div>}
        {reading && <CardStory a={a} year={year} />}
      </>}
      extra={<>
        {!reading && featured.includes('milestones') && <Milestones items={milestonesFor(a, year)} />}
        {year != null && <Link className="link relative z-10 self-start text-sm" to={`/attractions/${a.slug}#story`} state={from}>查看完整年表</Link>}
        {featured.includes('heritage') && a.details?.heritage && <div className="relative z-10 space-y-1.5 rounded-md bg-mint/60 p-3 text-sm leading-relaxed text-ink-2">
          <Link className="link inline-flex items-center gap-1.5 font-semibold" to={`/attractions/${a.slug}#heritage`} state={from}>
            <Landmark size={15} aria-hidden="true" />世界遗产关联
          </Link>
          {a.details.heritage.filter((entry) => !heritageIds || heritageIds.includes(entry.id)).map((entry) => <p key={entry.id}>{heritageText(entry)}</p>)}
        </div>}
        {visitFields.map(({ value, label }) => {
          if (!featured.includes(value) || !info[value] || value === 'heritage' || value === 'story' || value === 'milestones') return null
          const Icon = guideIcons[value]
          return (
            <div key={value} className="relative z-10 text-sm leading-relaxed text-ink-2 [overflow-wrap:anywhere]">
              <Link className="link inline-flex items-center gap-1.5 font-semibold" to={`/attractions/${a.slug}#${value === 'fee' ? 'fees' : 'guide'}`} state={from}>
                <Icon size={15} aria-hidden="true" />{label}
              </Link>
              <p>{info[value]}</p>
            </div>
          )
        })}
        {extra}
      </>}
      footer={quickGuide && a.details ? <QuickGuide a={a} info={info} reading={reading} expanded={quickGuide === 'open'} featured={featured} /> : undefined}
    />
  )
}
