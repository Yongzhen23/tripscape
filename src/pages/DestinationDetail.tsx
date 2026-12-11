import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { ExternalLink, Sparkles, TrainFront, Utensils } from 'lucide-react'
import { destinationBySlug } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import { photos } from '../data/photos'
import { sources } from '../data/sources'
import { DestinationCover } from '../components/DestinationCover'
import { CostBlock, MonthsBlock, SummaryBlock } from '../components/DataBits'
import { BudgetTiers, TransportLodging, hasPractical } from '../components/PracticalBits'
import { AttractionCard } from '../components/Cards'
import { CompareButton, FavoriteButton } from '../components/Actions'
import { SourceTable } from '../components/SourceTable'
import { Toc } from '../components/Toc'
import { BackButton, Breadcrumb, Credit, ThemeTags } from '../components/ui'
import { openAssistant } from '../lib/store'
import { useBack, useDocumentTitle } from '../lib/nav'
import NotFound from './NotFound'

function Module({ id, block, title, children }: { id: string; block: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} data-block={block} aria-labelledby={`${id}-h`} tabIndex={-1} className="scroll-mt-32 outline-none lg:scroll-mt-24">
      <h2 id={`${id}-h`} className="mb-4 text-[20px] font-bold">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** P2.1 目的地详情（模板页，按数据自动生成实例；小组整理内容优先，爬取内容作为补充） */
export default function DestinationDetail() {
  const { slug = '' } = useParams()
  const d = destinationBySlug[slug]
  const back = useBack({ path: '/destinations', label: '浏览目的地' })
  useDocumentTitle(d?.name ?? '未找到目的地')

  const related = d ? d.attractions.map((s) => attractionBySlug[s]).filter(Boolean) : []
  // 只有有内容的模块才渲染、才进入目录（P2.1-B4 / B7 / B9 当前无素材 → 隐藏；B5 无关联景点 → 隐藏）
  const modules = useMemo(() => {
    if (!d) return []
    return [
      { id: 'basics', label: '目的地基础信息', show: true },
      { id: 'visuals', label: '目的地视觉素材', show: false }, // P2.1-B4：C008–C012 待采集
      { id: 'attractions', label: '景点与游览体验', show: d.attractions.length > 0 },
      { id: 'food', label: '美食与地方文化', show: !!d.food },
      { id: 'budget', label: '旅行费用与预算', show: d.cost !== null || hasPractical(d.practical) }, // P2.1-B7：参考费用（估算）+ Wikivoyage 原文价格分档
      { id: 'transport', label: '交通与住宿信息', show: !!d.transport || hasPractical(d.practical) }, // P2.1-B8：抵达方式 / 机场车站 / 市内交通 / 住宿
      { id: 'practical', label: '旅行实用信息与安全', show: false }, // P2.1-B9：C041–C048 待采集
      { id: 'sources', label: '信息来源与更新', show: true },
    ].filter((m) => m.show)
  }, [d])

  if (!d) return <NotFound what="目的地" />
  const cover = d.coverPhotoId ? photos[d.coverPhotoId] : null
  const coverAttraction = related.find((a) => a.photoId === d.coverPhotoId)
  const cityCover = cover && d.qid && cover.id === d.qid

  return (
    <div className="container-page">
      {/* P2.1-B1 返回导航与目的地概览头区 */}
      <section data-block="P2.1-B1" className="pt-5 pb-8 md:pt-6 md:pb-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackButton label={back.label} onClick={back.go} />
          <Breadcrumb items={[{ label: '首页', to: '/' }, { label: '浏览目的地', to: '/destinations' }, { label: d.name }]} />
        </div>
        <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_520px] lg:items-center">
          <div>
            <p className="enter meta text-[13px]">
              {d.country} · {d.continent} · 城市目的地
            </p>
            <h1 className="enter-2 mt-1 flex items-baseline gap-3 text-[34px] leading-tight font-bold md:text-[42px]">
              {d.name}
              <span className="text-[17px] font-medium tracking-wide text-ink-3">{d.latin}</span>
            </h1>
            <p className="enter-3 mt-3 max-w-[34em] text-[16px] leading-relaxed text-ink-2">{d.summary}</p>
            <ThemeTags themes={d.themes.map((t) => t.theme)} className="mt-4" />
            <div className="mt-6 flex flex-wrap gap-2">
              <FavoriteButton type="destination" id={d.slug} name={d.name} size="md" />
              <CompareButton slug={d.slug} size="md" />
              <button type="button" onClick={() => openAssistant({ kind: 'destination', slug: d.slug })} className="btn btn-secondary">
                <Sparkles size={16} aria-hidden="true" />
                AI 助手
              </button>
            </div>
          </div>
          <figure>
            <DestinationCover d={d} eager className="aspect-[16/10] rounded-[14px]" sizes="(min-width: 1024px) 520px, 100vw" />
            {cover && coverAttraction && !cityCover && (
              <figcaption className="mt-2">
                <p className="meta">封面借用关联景点“{coverAttraction.name}”的景观图片（{cover.id}），暂无城市级图片素材。</p>
                <Credit photo={cover} />
              </figcaption>
            )}
            {cover && cityCover && (
              <figcaption className="mt-2">
                <Credit photo={cover} />
              </figcaption>
            )}
          </figure>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 border-t border-line pt-6 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12 lg:pt-10">
        {/* 手机端用 contents 让目录直接成为网格子项，吸顶范围覆盖整个正文 */}
        <div className="contents lg:block">
          <Toc items={modules} />
        </div>

        <div className="min-w-0 space-y-14">
          {/* P2.1-B3 目的地基础信息模块（C001–C007；现有素材 R0046–R0050） */}
          <Module id="basics" block="P2.1-B3" title="目的地基础信息">
            <dl className="divide-y divide-line rounded-[12px] border border-line bg-surface">
              <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                <dt className="text-[14px] font-semibold">所属国家/地区</dt>
                <dd className="text-[15px]">
                  {d.country}（{d.continent}）
                </dd>
              </div>
              {d.population && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                  <dt className="text-[14px] font-semibold">人口</dt>
                  <dd className="text-[15px] tabular-nums">
                    约 {d.population.value.toLocaleString('zh-CN')}
                    {d.population.year ? `（${d.population.year} 年）` : ''}
                    <span className="meta ml-2">Wikidata</span>
                  </dd>
                </div>
              )}
              {d.website && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                  <dt className="text-[14px] font-semibold">官方网站</dt>
                  <dd className="text-[15px] break-all">
                    <a href={d.website} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
                      {d.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      <ExternalLink size={12} aria-label="（站外链接）" />
                    </a>
                  </dd>
                </div>
              )}
              {d.overview && d.overviewId && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                  <dt className="text-[14px] font-semibold">目的地概况</dt>
                  <dd className="prose-cn text-[15px] leading-[1.8]">
                    {d.overview.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                    <p className="meta mt-2">
                      小组整理内容 · 素材 {d.overviewId} · {sources[d.overviewId].org}
                    </p>
                  </dd>
                </div>
              )}
              {d.wiki && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                  <dt className="text-[14px] font-semibold">{d.groupAuthored ? '补充简介' : '简介'}</dt>
                  <dd>
                    <SummaryBlock s={d.wiki} />
                  </dd>
                </div>
              )}
              {d.voyage && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                  <dt className="text-[14px] font-semibold">旅行指南摘要</dt>
                  <dd>
                    <SummaryBlock s={d.voyage} />
                  </dd>
                </div>
              )}
              {d.suitableMonths && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                  <dt className="text-[14px] font-semibold">适宜月份</dt>
                  <dd>
                    <MonthsBlock d={d} />
                  </dd>
                </div>
              )}
              {d.themes.length > 0 && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[120px_1fr]">
                  <dt className="text-[14px] font-semibold">旅行主题</dt>
                  <dd>
                    <ul className="space-y-1.5 text-[14px]">
                      {d.themes.map((t) => (
                        <li key={t.theme} className="flex flex-wrap items-baseline gap-x-2">
                          <span className="tag tag-theme">{t.theme}</span>
                          {t.quote ? (
                            <span className="text-ink-2">
                              「{t.quote}」<span className="text-ink-3">{t.sourceId}</span>
                            </span>
                          ) : (
                            <span className="text-ink-2">
                              {t.why}
                              {t.evidence && t.evidence.length > 0 && (
                                <span className="text-ink-3">
                                  ：{t.evidence.map((s) => attractionBySlug[s]?.name).filter(Boolean).join('、')}
                                </span>
                              )}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          </Module>

          {/* P2.1-B4 目的地视觉素材模块：C008–C012 待采集，无素材时整块不渲染 */}

          {/* P2.1-B5 景点与游览体验模块：关联景点卡片 ⇄ P3.1；无关联景点时隐藏 */}
          {related.length > 0 && (
            <Module id="attractions" block="P2.1-B5" title="景点与游览体验">
              <p className="-mt-2 mb-4 text-[14px] text-ink-2">
                已收录、位于{d.name}的景点 {related.length} 处，景点详情页另有参观指南和官方入口。
              </p>
              <ul className="grid gap-4 sm:grid-cols-2">
                {related.map((a) => (
                  <li key={a.slug}>
                    <AttractionCard a={a} />
                  </li>
                ))}
              </ul>
            </Module>
          )}

          {/* P2.1-B6 美食与地方文化模块（C022–C027；现有素材 R0056–R0060），美食可单独收藏，锚点供 P6 直达；无素材时隐藏 */}
          {d.food && (
          <Module id="food" block="P2.1-B6" title="美食与地方文化">
            <article id={`food-${d.food.id}`} tabIndex={-1} className="scroll-mt-32 rounded-[12px] border border-line bg-surface p-5 outline-none md:p-6 lg:scroll-mt-24">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-lg bg-accent-50 text-accent-700">
                    <Utensils size={19} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="meta">{d.food.kind}</p>
                    <h3 className="text-[17px] font-bold">{d.food.name}</h3>
                  </div>
                </div>
                <FavoriteButton type="food" id={d.food.id} name={d.food.name} />
              </div>
              <div className="prose-cn mt-4 text-[15px] leading-[1.8]">
                {d.food.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <p className="meta mt-3">
                素材 {d.food.id} · {sources[d.food.id].org}
              </p>
            </article>
          </Module>
          )}

          {/* P2.1-B7 旅行费用与预算模块：参考费用（估算）+ 预算分档（Wikivoyage 原文价格）；无数据时整块不渲染 */}
          {(d.cost || hasPractical(d.practical)) && (
            <Module id="budget" block="P2.1-B7" title="旅行费用与预算">
              <div className="space-y-6 rounded-[12px] border border-line bg-surface p-5 md:p-6">
                <div>
                  <p className="meta mb-2">参考费用（每人每天，估算）</p>
                  {d.cost ? <CostBlock cost={d.cost} /> : <span className="text-[14px] text-ink-3">未收录</span>}
                </div>
                {hasPractical(d.practical) && (
                  <div className="border-t border-line pt-5">
                    <BudgetTiers p={d.practical} />
                  </div>
                )}
              </div>
            </Module>
          )}

          {/* P2.1-B8 交通与住宿信息模块（C035–C040）：小组素材（市内交通）优先，其后为 Wikivoyage / Wikidata / OSM 补充 */}
          {(d.transport || hasPractical(d.practical)) && (
          <Module id="transport" block="P2.1-B8" title="交通与住宿信息">
            <div className="space-y-6">
            {d.transport && (
            <article className="rounded-[12px] border border-line bg-surface p-5 md:p-6">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg bg-mint text-brand">
                  <TrainFront size={19} aria-hidden="true" />
                </span>
                <div>
                  <p className="meta">市内交通 · 交通线路与换乘</p>
                  <h3 className="text-[17px] font-bold">{d.transport.title}</h3>
                </div>
              </div>
              <div className="prose-cn mt-4 text-[15px] leading-[1.8]">
                {d.transport.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              <a href={sources[d.transport.id].url} target="_blank" rel="noreferrer" className="link mt-4 inline-flex items-center gap-1 text-[14px] font-medium">
                查看官方来源：{sources[d.transport.id].org}
                <ExternalLink size={13} aria-label="（站外链接）" />
              </a>
              <p className="meta mt-1">交通安排以运营方最新公告为准。</p>
            </article>
            )}
            {hasPractical(d.practical) && (
              <div className="rounded-[12px] border border-line bg-surface p-5 md:p-6">
                <TransportLodging p={d.practical} />
              </div>
            )}
            </div>
          </Module>
          )}

          {/* P2.1-B9 旅行实用信息与安全模块：C041–C048 待采集，无数据时整块不渲染 */}

          {/* P2.1-B10 信息来源、更新与反馈模块 */}
          <Module id="sources" block="P2.1-B10" title="信息来源与更新">
            <SourceTable page={`${d.name}（目的地详情）`} ids={d.sourceIds} />
          </Module>
        </div>
      </div>
    </div>
  )
}
