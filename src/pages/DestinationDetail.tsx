import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, Compass, ExternalLink, MapPin, Sparkles } from 'lucide-react'
import { destinationBySlug } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import { photos } from '../data/photos'
import { sources } from '../data/sources'
import { CostBlock, MonthsBlock, SummaryBlock } from '../components/DataBits'
import { BudgetTiers, TransportLodging, hasPractical } from '../components/PracticalBits'
import { ClimateChart, costText } from '../components/CityFacts'
import { CompareButton, FavoriteButton } from '../components/Actions'
import { SourceTable } from '../components/SourceTable'
import { Photo } from '../components/Photo'
import { Breadcrumb } from '../components/ui'
import { LiveMotionHero } from '../components/LiveMotionHero'
import { SectionLink, Toc, jumpToSection } from '../components/Toc'
import { openAssistant } from '../lib/store'
import { useBack, useDocumentTitle, useFromState } from '../lib/nav'
import { usePractical } from '../lib/practical'
import { lodgingTiers } from '../lib/recommend'
import NotFound from './NotFound'
import './CitySections.css'

function Module({ id, block, no, title, en, children }: {
  id: string
  block: string
  no: string
  title: string
  en: string
  children: React.ReactNode
}) {
  return (
    <details id={id} data-block={block} className="city-module">
      <summary className="container-page">
        <h2 id={`${id}-h`} className="t-h2 city-heading">
          <span className="num city-number" aria-hidden="true">{no}</span>
          <span>{title}</span>
          <span className="album-en" lang="en" aria-hidden="true">{en}</span>
          <span className="city-sign" aria-hidden="true" />
        </h2>
      </summary>
      <div className="container-page city-module-body">{children}</div>
    </details>
  )
}

/** P2.1 目的地详情（模板页，按数据自动生成实例；小组整理内容优先，爬取内容作为补充） */
export default function DestinationDetail() {
  const { slug = '' } = useParams()
  const { hash, key } = useLocation()
  const d = destinationBySlug[slug]
  const back = useBack({ path: '/destinations', label: '浏览目的地' })
  const from = useFromState()
  useDocumentTitle(d?.name ?? '未找到目的地')
  const { practical } = usePractical(d?.slug, d?.practical ?? null)
  const rail = useRef<HTMLUListElement>(null)
  const [railAt, setRailAt] = useState({ start: true, end: false })

  const related = d ? d.attractions.map((s) => attractionBySlug[s]).filter(Boolean) : []
  const showPractical = hasPractical(practical)
  // 只有有内容的模块才进入吸顶目录。
  const modules = useMemo(() => {
    if (!d) return []
    const list = [
      { id: 'basics', label: '概况', show: true },
      { id: 'attractions', label: '景点', show: related.length > 0 },
      { id: 'food', label: '美食', show: !!d.food },
      { id: 'budget', label: '费用与预算', show: d.cost !== null || showPractical },
      { id: 'transport', label: '交通与住宿', show: !!d.transport || showPractical },
      { id: 'sources', label: '信息来源', show: true },
    ].filter((m) => m.show)
    return list.map((m, i) => ({ ...m, no: String(i + 1).padStart(2, '0') }))
  }, [d, related.length, showPractical])
  const no = (id: string) => modules.find((m) => m.id === id)?.no ?? ''

  // 分享链接、收藏的美食和助手引用均可指向模块内部，须在定位前展开。
  useLayoutEffect(() => {
    if (!hash) return
    const target = document.getElementById(hash.slice(1))
    const panel = target?.closest<HTMLDetailsElement>('details.city-module')
    if (panel) panel.open = true
  }, [slug, hash, key])

  useEffect(() => {
    const el = rail.current
    if (!el) return
    const on = () => setRailAt({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 })
    on()
    el.addEventListener('scroll', on, { passive: true })
    // 收起时横向列表宽度为零，展开或旋转屏幕后重新判断翻页按钮。
    const resize = new ResizeObserver(on)
    resize.observe(el)
    return () => {
      resize.disconnect()
      el.removeEventListener('scroll', on)
    }
  }, [slug])

  if (!d) return <NotFound what="目的地" />
  const cover = d.coverPhotoId ? photos[d.coverPhotoId] : null
  const coverAttraction = related.find((a) => a.photoId === d.coverPhotoId)
  const cityCover = cover && d.qid && cover.id === d.qid
  const cost = costText(d.cost)
  const tiers = lodgingTiers({ ...d, practical })
  const scrollRail = (dir: number) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

  return (
    <div key={d.slug}>
      {/* P2.1-B1 返回导航与目的地概览头区 */}
      <LiveMotionHero
        block="P2.1-B1"
        className="detail-hero"
        image={cover ? { src: cover.src, srcSet: `${cover.thumb} ${cover.thumbWidth ?? 800}w, ${cover.src} ${cover.srcWidth ?? 1600}w`, alt: `${d.name}：${cover.alt}` } : null}
      >
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={back.go} className="inline-flex min-h-11 items-center gap-1.5 text-sm hover:underline">
            <ArrowLeft size={16} aria-hidden="true" />返回{back.label}
          </button>
          <div className="hidden sm:block [&_a]:text-white [&_span]:text-white [&_svg]:text-white/75">
            <Breadcrumb items={[{ label: '首页', to: '/' }, { label: '浏览目的地', to: '/destinations' }, { label: d.name }]} />
          </div>
        </div>
        <div className="mt-auto pt-11">
          <p className="flex items-center gap-1.5 text-sm"><MapPin size={16} aria-hidden="true" />{d.country} · {d.continent}</p>
          <h1 className="t-display enter mt-2">
            {d.name}{d.latin && d.latin !== d.name && <em lang="en" className="ml-3 inline-block font-[family-name:var(--font-script)] text-[.54em] font-normal text-[#fff0ce] italic">{d.latin}</em>}
          </h1>
          {d.summary && <p className="mt-3 max-w-[38em] text-base">{d.summary}</p>}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/90">
            {!!d.themes.length && <span>{d.themes.map((t) => t.theme).join(' / ')}</span>}
            {!!d.suitableMonths?.months.length && (
              <a href="#basics" onClick={(e) => { e.preventDefault(); jumpToSection('basics') }} className="hover:underline">适宜月份：{d.suitableMonths.months.length === 12 ? '全年' : `${d.suitableMonths.months.join('、')} 月`}</a>
            )}
            {cost && <a href="#budget" onClick={(e) => { e.preventDefault(); jumpToSection('budget') }} className="hover:underline">每人每天约 ¥{cost}（估算）</a>}
          </div>
        </div>
        <div className="hero-actions mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&_.btn]:px-2 sm:[&_.btn]:px-5 [&_span>.btn]:w-full">
          {related.length > 0 && (
            <SectionLink id="attractions" className="btn btn-light">
              <Compass size={16} aria-hidden="true" />
              查看景点
            </SectionLink>
          )}
          <FavoriteButton type="destination" id={d.slug} name={d.name} size="md" />
          <CompareButton slug={d.slug} size="md" />
          <button type="button" onClick={() => openAssistant({ kind: 'destination', slug: d.slug })} className="btn btn-secondary">
            <Sparkles size={16} aria-hidden="true" />
            AI 助手
          </button>
        </div>
        {cover && (
          <p className="hero-credit">
            {!cityCover && coverAttraction && <>封面：{coverAttraction.name} · </>}
            <a href={cover.pageUrl} target="_blank" rel="noreferrer">{cover.work}</a> · {cover.author} · Wikimedia Commons ·{' '}
            <a href={cover.licenseUrl} target="_blank" rel="noreferrer license">{cover.license}</a>
          </p>
        )}
      </LiveMotionHero>
      <Toc items={modules} />

      {/* P2.1-B3 目的地基础信息模块 */}
      <Module id="basics" block="P2.1-B3" no={no('basics')} title={`${d.name}概况`} en="Overview">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-7">
            {d.overview && d.overviewId ? (
              <div className="prose-cn text-[17px] leading-[1.9]">
                {d.overview.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
                <p className="meta mt-3">
                  小组整理内容 · 素材 {d.overviewId} · {sources[d.overviewId].org}
                </p>
              </div>
            ) : d.wiki ? (
              <SummaryBlock s={d.wiki} />
            ) : (
              <p className="text-ink-3">简介未收录</p>
            )}
            {d.overview && d.wiki && (
              <div className="mt-8 border-t border-line pt-6">
                <SummaryBlock s={d.wiki} label="补充简介" />
              </div>
            )}
            {d.voyage && (
              <div className="mt-8 border-t border-line pt-6">
                <SummaryBlock s={d.voyage} label="旅行指南摘要" />
              </div>
            )}
          </div>
          <dl className="space-y-0 md:col-span-4 md:col-start-9">
            {[
              ['国家/地区', `${d.country}（${d.continent}）`],
              d.population ? ['人口', `约 ${d.population.value.toLocaleString('zh-CN')}${d.population.year ? `（${d.population.year} 年，Wikidata）` : ''}`] : null,
              d.coord ? ['坐标', `${d.coord.lat.toFixed(2)}°, ${d.coord.lon.toFixed(2)}°`] : null,
            ]
              .filter(Boolean)
              .map((row) => (
                <div key={row![0]} className="grid grid-cols-[96px_1fr] gap-3 border-t border-line py-3 text-[15px]">
                  <dt className="text-ink-3">{row![0]}</dt>
                  <dd className="num-mixed">{row![1]}</dd>
                </div>
              ))}
            {d.website && (
              <div className="grid grid-cols-[96px_1fr] gap-3 border-t border-line py-3 text-[15px]">
                <dt className="text-ink-3">官方网站</dt>
                <dd className="break-all">
                  <a href={d.website} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
                    {d.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    <ExternalLink size={12} aria-label="（站外链接）" />
                  </a>
                </dd>
              </div>
            )}
            {d.themes.length > 0 && (
              <div className="grid grid-cols-[96px_1fr] gap-3 border-t border-line py-3 text-[15px]">
                <dt className="text-ink-3">旅行主题</dt>
                <dd>
                  <ul className="space-y-1.5">
                    {d.themes.map((t) => (
                      <li key={t.theme}>
                        <span className="tag tag-theme mr-2">{t.theme}</span>
                        <span className="text-[13px] text-ink-3">{t.quote ? `「${t.quote}」${t.sourceId}` : `${t.why ?? ''}${t.evidence?.length ? '：' + t.evidence.map((s) => attractionBySlug[s]?.name).filter(Boolean).slice(0, 3).join('、') : ''}`}</span>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
            {d.climate && (
              <div className="border-t border-line py-4">
                <dt className="mb-2 text-[15px] text-ink-3">气候（2015–2024 月均值）</dt>
                <dd>
                  <ClimateChart d={d} width={340} />
                </dd>
              </div>
            )}
          </dl>
        </div>
        {d.suitableMonths && (
          <div className="mt-12 border-t border-line-strong pt-6">
            <h3 className="mb-3 text-[17px] font-medium">适宜月份</h3>
            <MonthsBlock d={d} />
          </div>
        )}
      </Module>

      {/* P2.1-B5 景点与游览体验模块：横向照片轮播 ⇄ P3.1 */}
      {related.length > 0 && (
        <Module id="attractions" block="P2.1-B5" no={no('attractions')} title={`${d.name}的精选景点`} en="Selected sights">
          <div className="-mt-4 mb-8 flex items-end justify-between gap-6">
            <p className="max-w-[40em] text-[16px] text-ink-2">已收录 {related.length} 处。景点详情页另有参观要点、官方入口与来源。</p>
            <div className="hidden shrink-0 gap-2 md:flex">
              <button type="button" className="btn btn-secondary size-11 !p-0" onClick={() => scrollRail(-1)} disabled={railAt.start} aria-label="向左查看景点">
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" className="btn btn-secondary size-11 !p-0" onClick={() => scrollRail(1)} disabled={railAt.end} aria-label="向右查看景点">
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
          <ul ref={rail} className="scrollbar-none snap-row -mx-(--gutter) flex gap-5 overflow-x-auto px-(--gutter) pb-2 md:mx-0 md:px-0">
            {related.map((a) => (
              <li key={a.slug} className="w-[74%] shrink-0 sm:w-[44%] lg:w-[calc((100%-60px)/4)]">
                <Link to={`/attractions/${a.slug}`} state={from} className="tile-link group block">
                  {a.photoId && photos[a.photoId] ? (
                    <Photo photo={photos[a.photoId]} className="aspect-[5/4] rounded-md" sizes="(min-width: 1024px) 300px, 70vw" />
                  ) : (
                    <div className="grid aspect-[5/4] place-items-center rounded-md bg-paper-2 px-6 text-center" aria-hidden="true">
                      <span className="font-display text-[24px] text-ink-2">{a.name}</span>
                    </div>
                  )}
                  <h3 className="tile-title font-display mt-4 text-[22px] leading-snug">{a.name}</h3>
                  <p className="mt-1 text-[14px] text-ink-3">{a.landscapeTypes.slice(0, 2).join(' · ') || '景观类型未收录'}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Module>
      )}

      {/* P2.1-B6 美食与地方文化模块（小组素材），美食可单独收藏，锚点供 P6 直达 */}
      {d.food && (
        <Module id="food" block="P2.1-B6" no={no('food')} title="美食与地方文化" en="Food">
          <article id={`food-${d.food.id}`} tabIndex={-1} className="grid scroll-mt-24 gap-8 outline-none md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="text-[14px] text-ink-3">{d.food.kind}</p>
              <h3 className="font-display mt-1 text-[30px] leading-tight">{d.food.name}</h3>
              <div className="mt-5">
                <FavoriteButton type="food" id={d.food.id} name={d.food.name} size="md" />
              </div>
            </div>
            <div className="prose-cn text-[17px] leading-[1.9] md:col-span-7 md:col-start-6">
              {d.food.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <p className="meta mt-3">
                素材 {d.food.id} · {sources[d.food.id].org}
              </p>
            </div>
          </article>
        </Module>
      )}

      {/* P2.1-B7 旅行费用与预算模块：参考费用（估算）+ 预算分档（Wikivoyage 原文价格） */}
      {(d.cost || showPractical) && (
        <Module id="budget" block="P2.1-B7" no={no('budget')} title="旅行费用与预算" en="Budget">
          <div className="grid gap-12 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="text-[14px] text-ink-3">参考费用 · 每人每天（估算）</p>
              {cost ? <p className="num mt-2 text-[52px] leading-none">¥{cost}</p> : <p className="mt-2 text-ink-3">未收录</p>}
              {tiers.length > 0 && (
                <ul className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-5">
                  {tiers.map((t) => (
                    <li key={t.label}>
                      <span className="block text-[13px] text-ink-3">住宿 · {t.label}</span>
                      <span className="num text-[24px]">¥{t.price.toLocaleString('zh-CN')}</span>
                      <span className="block text-[12px] text-ink-3">每晚</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-8 md:col-span-7 md:col-start-6">
              {d.cost && <CostBlock cost={d.cost} />}
              {showPractical && <BudgetTiers p={practical!} />}
            </div>
          </div>
        </Module>
      )}

      {/* P2.1-B8 交通与住宿信息模块：小组素材（市内交通）优先，其后为 Wikivoyage / Wikidata / OSM 补充 */}
      {(d.transport || showPractical) && (
        <Module id="transport" block="P2.1-B8" no={no('transport')} title="交通与住宿" en="Getting there & staying">
          <div className="space-y-10">
            {d.transport && (
              <article className="grid gap-8 md:grid-cols-12">
                <div className="md:col-span-4">
                  <p className="text-[14px] text-ink-3">市内交通 · 小组整理</p>
                  <h3 className="font-display mt-1 text-[26px] leading-tight">{d.transport.title}</h3>
                </div>
                <div className="md:col-span-7 md:col-start-6">
                  <div className="prose-cn text-[16px] leading-[1.85]">
                    {d.transport.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                  <a href={sources[d.transport.id].url} target="_blank" rel="noreferrer" className="link mt-4 inline-flex items-center gap-1 text-[14px]">
                    官方来源：{sources[d.transport.id].org}
                    <ExternalLink size={13} aria-label="（站外链接）" />
                  </a>
                  <p className="meta mt-1">交通安排以运营方最新公告为准。</p>
                </div>
              </article>
            )}
            {showPractical && <TransportLodging p={practical!} />}
          </div>
        </Module>
      )}

      {/* P2.1-B9 旅行实用信息与安全模块：C041–C048 待采集，无数据时整块不渲染 */}

      {/* P2.1-B10 信息来源、更新与反馈模块 */}
      <Module id="sources" block="P2.1-B10" no={no('sources')} title="信息来源与更新" en="Sources">
        <SourceTable page={`${d.name}（目的地详情）`} ids={d.sourceIds} />
      </Module>
    </div>
  )
}
