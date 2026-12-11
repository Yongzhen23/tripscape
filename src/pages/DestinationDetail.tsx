import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Box, ChevronLeft, ChevronRight, ExternalLink, Sparkles } from 'lucide-react'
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
import { openAssistant } from '../lib/store'
import { useBack, useDocumentTitle, useFromState } from '../lib/nav'
import { usePractical } from '../lib/practical'
import { lodgingTiers } from '../lib/recommend'
import NotFound from './NotFound'

function Module({ id, block, no, title, en, children, className = '' }: { id: string; block: string; no: string; title: string; en: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} data-block={block} aria-labelledby={`${id}-h`} tabIndex={-1} className={`scroll-mt-20 outline-none ${className}`}>
      <div className="container-page py-20 md:py-28">
        <div className="mb-10 grid gap-4 md:grid-cols-12 md:items-end">
          <p className="num text-[15px] text-ink-3 md:col-span-1">{no}</p>
          <h2 id={`${id}-h`} className="font-display text-[34px] leading-[1.1] md:col-span-7 md:text-[48px]">
            {title}
          </h2>
          <p className="font-cond text-[14px] text-ink-3 md:col-span-4 md:text-right">{en}</p>
        </div>
        {children}
      </div>
    </section>
  )
}

/** P2.1 目的地详情（模板页，按数据自动生成实例；小组整理内容优先，爬取内容作为补充） */
export default function DestinationDetail() {
  const { slug = '' } = useParams()
  const d = destinationBySlug[slug]
  const back = useBack({ path: '/destinations', label: '浏览目的地' })
  const from = useFromState()
  useDocumentTitle(d?.name ?? '未找到目的地')
  const { practical } = usePractical(d?.slug, d?.practical ?? null)
  const rail = useRef<HTMLUListElement>(null)
  const [railAt, setRailAt] = useState({ start: true, end: false })

  const related = d ? d.attractions.map((s) => attractionBySlug[s]).filter(Boolean) : []
  const showPractical = hasPractical(practical)
  // 只有有内容的模块才渲染、才进入编号索引（P2.1-B2 锚点目录融合为右侧 01/02/03 索引）；B4 / B9 当前无素材 → 隐藏
  const modules = useMemo(() => {
    if (!d) return []
    const list = [
      { id: 'basics', label: '概况', show: true },
      { id: 'attractions', label: '景点', show: related.length > 0 },
      { id: 'food', label: '美食', show: !!d.food },
      { id: 'budget', label: '费用与预算', show: d.cost !== null || showPractical },
      { id: 'transport', label: '交通与住宿', show: !!d.transport || showPractical },
      { id: 'diorama', label: '3D 沙盘', show: true },
      { id: 'sources', label: '信息来源', show: true },
    ].filter((m) => m.show)
    return list.map((m, i) => ({ ...m, no: String(i + 1).padStart(2, '0') }))
  }, [d, related.length, showPractical])
  const no = (id: string) => modules.find((m) => m.id === id)?.no ?? ''

  useEffect(() => {
    const el = rail.current
    if (!el) return
    const on = () => setRailAt({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 })
    on()
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [slug])

  if (!d) return <NotFound what="目的地" />
  const cover = d.coverPhotoId ? photos[d.coverPhotoId] : null
  const coverAttraction = related.find((a) => a.photoId === d.coverPhotoId)
  const cityCover = cover && d.qid && cover.id === d.qid
  const cost = costText(d.cost)
  const tiers = lodgingTiers({ ...d, practical })
  const airports = practical?.hubs.airports ?? []
  const lead = d.summary
  const scrollRail = (dir: number) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: 'smooth' })

  // 三栏导读：只写数据里有的内容
  const guide = [
    related.length > 0 && { id: 'attractions', title: '景点', text: `${related.slice(0, 3).map((a) => a.name).join('、')}${related.length > 3 ? ` 等 ${related.length} 处` : ''}` },
    d.food ? { id: 'food', title: '美食', text: `${d.food.name}：${d.food.paragraphs[0].slice(0, 34)}…` } : d.suitableMonths ? { id: 'basics', title: '适宜月份', text: d.suitableMonths.months.length ? `${d.suitableMonths.months.map((m) => `${m}月`).join('、')}${d.suitableMonths.derived ? '（依据气候数据推导）' : ''}` : '按本站气候规则，全年没有月份满足' } : null,
    (d.transport || showPractical) && { id: 'transport', title: '交通与住宿', text: airports.length ? `机场：${airports.slice(0, 2).map((a) => a.name + (a.iata ? `（${a.iata}）` : '')).join('、')}` : d.transport ? d.transport.title : '抵达方式、市内交通与住宿点' },
    (d.cost || tiers.length > 0) && { id: 'budget', title: '费用', text: cost ? `每人每天约 ${cost} 元（估算）` : `住宿分档 ${tiers.map((t) => `${t.label} ¥${t.price}`).join(' / ')}` },
  ].filter(Boolean).slice(0, 3) as { id: string; title: string; text: string }[]

  return (
    <div>
      {/* P2.1-B1 返回导航与目的地概览头区：动态实景 hero（LiveMotionHero）；右侧编号索引 = P2.1-B2 锚点目录 */}
      <LiveMotionHero
        block="P2.1-B1"
        image={cover ? { src: cover.src, srcSet: `${cover.thumb} ${cover.thumbWidth ?? 800}w, ${cover.src} ${cover.srcWidth ?? 1600}w`, alt: `${d.name}：${cover.alt}` } : null}
        kicker={<>{d.country} · {d.continent}</>}
        title={d.name}
        en={d.latin || undefined}
        top={
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={back.go} className="inline-flex min-h-11 items-center gap-1.5 text-[14px] text-white/80 hover:text-white">
              <ArrowLeft size={16} aria-hidden="true" />
              返回{back.label}
            </button>
            <div className="hidden text-white/70 sm:block [&_a:hover]:text-white [&_a]:text-white/70 [&_span]:text-white/90 [&_svg]:text-white/40">
              <Breadcrumb items={[{ label: '首页', to: '/' }, { label: '浏览目的地', to: '/destinations' }, { label: d.name }]} />
            </div>
          </div>
        }
        aside={
          <nav aria-label="页内目录" data-block="P2.1-B2" className="hidden md:block">
            <ol className="space-y-1 text-right">
              {modules.map((m) => (
                <li key={m.id}>
                  <a href={`#${m.id}`} className="group inline-flex items-baseline gap-3 py-1 text-[15px] text-white/75 hover:text-white">
                    <span className="underline-offset-4 group-hover:underline">{m.label}</span>
                    <span className="num w-7 text-[17px] text-white/50 group-hover:text-white">{m.no}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        }
        bottom={
          guide.length > 0 && (
            <ul className="grid border-t border-white/30 md:grid-cols-3">
              {guide.map((g, i) => (
                <li key={g.id + i} className={`py-5 md:pr-8 ${i > 0 ? 'border-t border-white/20 md:border-t-0 md:border-l md:pl-8' : ''}`}>
                  <h2 className="font-cond text-[15px] text-white">{g.title}</h2>
                  <p className="mt-1.5 line-clamp-2 text-[15px] text-white/78">{g.text}</p>
                  <a href={`#${g.id}`} className="font-cond mt-3 inline-flex items-center gap-1.5 text-[13px] text-white/80 hover:text-white">
                    阅读更多 <ArrowRight size={13} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )
        }
        credit={
          cover && (
            <>
              {!cityCover && coverAttraction && <>封面借用关联景点“{coverAttraction.name}”的图片 · </>}
              <a href={cover.pageUrl} target="_blank" rel="noreferrer">{cover.work}</a> · {cover.author} · Wikimedia Commons ·{' '}
              <a href={cover.licenseUrl} target="_blank" rel="noreferrer license">{cover.license}</a>
            </>
          )
        }
      >
        {lead && <p className="t-lead max-w-[32em] !text-white/88">{lead}</p>}
        <div className="flex flex-wrap gap-2 [&_.btn-secondary]:border-white/45 [&_.btn-secondary]:bg-transparent [&_.btn-secondary]:text-white">
          <Link to={`/destinations/${d.slug}/diorama`} state={from} className="btn btn-light">
            <Box size={16} aria-hidden="true" />
            进入 3D 沙盘
          </Link>
          <FavoriteButton type="destination" id={d.slug} name={d.name} size="md" />
          <CompareButton slug={d.slug} size="md" />
          <button type="button" onClick={() => openAssistant({ kind: 'destination', slug: d.slug })} className="btn btn-secondary">
            <Sparkles size={16} aria-hidden="true" />
            AI 助手
          </button>
        </div>
      </LiveMotionHero>

      {/* 手机端：编号索引改为横向目录 */}
      <nav aria-label="页内目录（手机）" className="sticky top-16 z-20 border-b border-line bg-page md:hidden">
        <ul className="scrollbar-none container-page flex gap-5 overflow-x-auto py-3">
          {modules.map((m) => (
            <li key={m.id} className="shrink-0">
              <a href={`#${m.id}`} className="text-[14px] text-ink-2">
                <span className="num mr-1 text-ink-3">{m.no}</span>
                {m.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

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

      {/* P2.1-B4 目的地视觉素材模块：C008–C012 待采集，无素材时整块不渲染 */}

      {/* P2.1-B5 景点与游览体验模块：横向照片轮播 ⇄ P3.1 */}
      {related.length > 0 && (
        <Module id="attractions" block="P2.1-B5" no={no('attractions')} title={`${d.name}的精选景点`} en="Selected sights" className="bg-surface">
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
          <ul ref={rail} className="scrollbar-none snap-row -mx-5 flex gap-5 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
            {related.map((a) => (
              <li key={a.slug} className="w-[74%] shrink-0 sm:w-[44%] lg:w-[calc((100%-60px)/4)]">
                <Link to={`/attractions/${a.slug}`} state={from} className="tile-link group block">
                  {a.photoId && photos[a.photoId] ? (
                    <Photo photo={photos[a.photoId]} className="aspect-[4/5] rounded-[2px]" sizes="(min-width: 1024px) 300px, 70vw" />
                  ) : (
                    <div className="grid aspect-[4/5] place-items-center rounded-[2px] bg-paper-2 px-6 text-center" aria-hidden="true">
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
        <Module id="transport" block="P2.1-B8" no={no('transport')} title="交通与住宿" en="Getting there & staying" className="bg-surface">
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

      {/* P2.1 → P2.2：深色段落承载“进入 3D 沙盘”入口 */}
      <section id="diorama" data-block="P2.1-B11" aria-labelledby="diorama-h" tabIndex={-1} className="relative isolate scroll-mt-20 overflow-hidden bg-night text-white outline-none">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_70%_30%,#2a3a4a_0%,#121815_60%)]" aria-hidden="true" />
        <div className="container-page grid gap-12 py-24 md:grid-cols-12 md:items-center md:py-32">
          <div className="md:col-span-5">
            <p className="num text-[15px] text-white/50">{no('diorama')}</p>
            <h2 id="diorama-h" className="font-display mt-3 text-[40px] leading-[1.05] md:text-[60px]">
              {d.name}的 3D 沙盘
            </h2>
            <p className="mt-5 max-w-[30em] text-[16px] leading-relaxed text-white/75">
              白色底座上的程序化微缩模型：拖动旋转，向下滚动从白天走到夜晚。旁边的玻璃面板显示本页同一组数据：景点 {related.length} 处{cost ? `、参考费用每人每天 ${cost} 元（估算）` : ''}、气候与适宜月份、位置。
            </p>
            <Link to={`/destinations/${d.slug}/diorama`} state={from} className="btn btn-light mt-8">
              <Box size={16} aria-hidden="true" />
              进入 3D 沙盘
            </Link>
          </div>
          <Link to={`/destinations/${d.slug}/diorama`} state={from} className="tile-link group relative block overflow-hidden rounded-[3px] md:col-span-6 md:col-start-7" aria-label={`进入${d.name} 3D 沙盘`}>
            <img
              src={`/dioramas/${d.slug}.webp`}
              alt={`${d.name} 3D 沙盘的静态图`}
              loading="lazy"
              className="zoom-img aspect-[4/3] w-full object-contain"
              onError={(e) => {
                const img = e.currentTarget
                if (cover && !img.dataset.f) {
                  img.dataset.f = '1'
                  img.src = cover.thumb
                  img.className = 'zoom-img aspect-[4/3] w-full object-cover opacity-70'
                }
              }}
            />
          </Link>
        </div>
      </section>

      {/* P2.1-B9 旅行实用信息与安全模块：C041–C048 待采集，无数据时整块不渲染 */}

      {/* P2.1-B10 信息来源、更新与反馈模块 */}
      <Module id="sources" block="P2.1-B10" no={no('sources')} title="信息来源与更新" en="Sources">
        <SourceTable page={`${d.name}（目的地详情）`} ids={d.sourceIds} />
      </Module>
    </div>
  )
}
