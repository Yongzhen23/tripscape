import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CalendarClock, ExternalLink, MapPin, Sparkles, Ticket } from 'lucide-react'
import { attractionBySlug } from '../data/attractions'
import { destinationBySlug } from '../data/destinations'
import { photos } from '../data/photos'
import { sources } from '../data/sources'
import { landscapePath } from '../data/vocabulary'
import { Photo } from '../components/Photo'
import { SummaryBlock } from '../components/DataBits'
import { FavoriteButton } from '../components/Actions'
import { SourceTable } from '../components/SourceTable'
import { BackButton, Breadcrumb, Credit, LandscapeTags, ThemeTags } from '../components/ui'
import { openAssistant } from '../lib/store'
import { useBack, useDocumentTitle, useFromState } from '../lib/nav'
import NotFound from './NotFound'

function Block({ id, block, title, children, className = '' }: { id?: string; block: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} data-block={block} aria-labelledby={`${block}-h`} tabIndex={id ? -1 : undefined} className={`scroll-mt-24 outline-none ${className}`}>
      <h2 id={`${block}-h`} className="mb-3 font-display text-[26px] leading-tight md:text-[30px]">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** P3.1 景点详情（模板页，按数据自动生成实例；小组整理内容优先，爬取内容作为补充） */
export default function AttractionDetail() {
  const { slug = '' } = useParams()
  const a = attractionBySlug[slug]
  const back = useBack({ path: '/attractions', label: '浏览景点' })
  const from = useFromState()
  useDocumentTitle(a?.name ?? '未找到景点')
  if (!a) return <NotFound what="景点" />

  const photo = a.photoId ? photos[a.photoId] : null
  const official = a.officialId ? sources[a.officialId] : null
  // 官方入口：小组素材的官方页面优先；否则用 Wikidata 登记的官方网站（P856）
  const officialUrl = official?.url ?? a.website ?? null
  const dest = a.destination ? destinationBySlug[a.destination] : null

  return (
    <div className="container-page">
      {/* P3.1-B1 返回导航与景点标题操作区 */}
      <section data-block="P3.1-B1" className="pt-5 pb-6 md:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackButton label={back.label} onClick={back.go} />
          <Breadcrumb items={[{ label: '首页', to: '/' }, { label: '浏览景点', to: '/attractions' }, { label: a.name }]} />
        </div>
        <div className="mt-5 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="enter meta flex items-center gap-1 text-[13px]">
              <MapPin size={14} aria-hidden="true" />
              {a.location.split('，')[0]}
            </p>
            <h1 className="enter-2 mt-2 t-h1">
              {a.name}
              {a.nameEn && a.nameEn !== a.name && <span className="t-en mt-2 block text-[0.42em]">{a.nameEn}</span>}
            </h1>
            <div className="enter-3 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
              {a.landscapeTypes.length > 0 && (
                <span className="flex items-center gap-2">
                  <span className="text-[13px] text-ink-3">景观类型</span>
                  <LandscapeTags types={a.landscapeTypes} />
                </span>
              )}
              {a.themes.length > 0 && (
                <span className="flex items-center gap-2">
                  <span className="text-[13px] text-ink-3">旅行主题</span>
                  <ThemeTags themes={a.themes} />
                </span>
              )}
              {a.worldHeritage && <span className="tag tag-landscape">世界遗产</span>}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <FavoriteButton type="attraction" id={a.slug} name={a.name} size="md" />
            <button type="button" onClick={() => openAssistant({ kind: 'attraction', slug: a.slug })} className="btn btn-secondary">
              <Sparkles size={16} aria-hidden="true" />
              AI 助手
            </button>
          </div>
        </div>
      </section>

      {/* P3.1-B2 景观图片展示区：图下标注作者与使用许可 */}
      {photo && (
      <figure data-block="P3.1-B2">
        <Photo photo={photo} eager className="aspect-[4/3] rounded-[3px] sm:aspect-[16/9] lg:aspect-[21/9]" sizes="(min-width: 1304px) 1240px, 100vw" />
        <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Credit photo={photo} />
          <span className="meta">
            景观图片 {photo.id}
          </span>
        </figcaption>
      </figure>
      )}

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="min-w-0 space-y-10">
          {/* P3.1-B3 景点概况模块 */}
          <Block block="P3.1-B3" title="景点概况">
            {a.overview && a.overviewId && (
              <>
                <div className="prose-cn text-[16px] leading-[1.85]">
                  {a.overview.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <p className="meta mt-3">
                  小组整理内容 · 素材 {a.overviewId} · {sources[a.overviewId].org}
                </p>
              </>
            )}
            {a.wiki && (
              <div className={a.overview ? 'mt-6 border-t border-line pt-5' : ''}>
                <SummaryBlock s={a.wiki} label={a.overview ? '补充简介' : undefined} />
              </div>
            )}
            {!a.overview && !a.wiki && <p className="text-[15px] text-ink-2">简介未收录。</p>}
          </Block>

          {/* P3.1-B4 参观指南模块（开放时间、预约要求、游览建议）；只写有来源的内容 */}
          <Block id="guide" block="P3.1-B4" title="参观指南">
            <dl className="divide-y divide-line rounded-[3px] border border-line bg-surface">
              <div className="grid gap-1 px-5 py-4 sm:grid-cols-[96px_1fr]">
                <dt className="flex items-center gap-1.5 text-[14px] font-semibold">
                  <CalendarClock size={15} aria-hidden="true" className="text-ink-3" />
                  开放时间
                </dt>
                <dd className="text-[15px] text-ink-2">
                  {officialUrl ? (
                    <>
                      本站未收录具体开放时段，请以
                      <a href={officialUrl} target="_blank" rel="noreferrer" className="link mx-1">
                        官方页面
                      </a>
                      为准。
                    </>
                  ) : (
                    '未收录。'
                  )}
                </dd>
              </div>
              {a.guide && (
                <>
                  <div className="grid gap-1 px-5 py-4 sm:grid-cols-[96px_1fr]">
                    <dt className="text-[14px] font-semibold">预约要求</dt>
                    <dd className="text-[15px] text-ink-2">{a.guide.booking}</dd>
                  </div>
                  <div className="grid gap-1 px-5 py-4 sm:grid-cols-[96px_1fr]">
                    <dt className="text-[14px] font-semibold">游览建议</dt>
                    <dd>
                      <ul className="list-disc space-y-1 pl-5 text-[15px] text-ink-2 marker:text-mint-200">
                        {a.guide.tips.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                      <p className="meta mt-1.5">摘自景点概况素材 {a.overviewId}</p>
                    </dd>
                  </div>
                </>
              )}
              {!a.guide && (
                <div className="grid gap-1 px-5 py-4 sm:grid-cols-[96px_1fr]">
                  <dt className="text-[14px] font-semibold">预约要求</dt>
                  <dd className="text-[15px] text-ink-2">未收录{officialUrl ? '，出发前请查看官方页面' : ''}。</dd>
                </div>
              )}
            </dl>
            {official && (
              <p className="meta mt-2">
                信息来源：{official.org}（{a.officialId}）· 更新时间：{official.updated ?? '来源未标注'}
              </p>
            )}
          </Block>

          {/* P3.1-B5 参考费用模块：不转录易失效的非官方报价 */}
          <Block block="P3.1-B5" title="参考费用">
            <div className="flex gap-3 rounded-[3px] border border-line bg-surface p-5">
              <Ticket size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-3" />
              <div className="text-[15px] text-ink-2">
                <p>
                  <span className="font-semibold text-ink">门票参考费用：</span>未收录具体票价与票种{officialUrl ? '，请以官方页面为准' : ''}。
                </p>
                {a.guide?.feeNote && (
                  <p className="mt-1.5">
                    <span className="font-semibold text-ink">适用条件：</span>
                    {a.guide.feeNote}
                  </p>
                )}
              </div>
            </div>
          </Block>
        </div>

        <aside className="space-y-6 lg:pt-1">
          {/* P3.1-B6 官方入口卡片区：暖橙轻强调、外链图标、非交易声明 */}
          {officialUrl && (
            <section id="official" data-block="P3.1-B6" aria-labelledby="official-h" tabIndex={-1} className="scroll-mt-24 rounded-[3px] border border-accent/50 bg-accent-50 p-5 outline-none md:p-6">
              <p className="text-[13px] font-semibold text-accent-700">官方入口 · 站外链接</p>
              <h2 id="official-h" className="mt-1 t-h3 !text-[18px]">
                {official ? official.title : `${a.name}官方网站`}
              </h2>
              <p className="mt-2 text-[14px] break-all text-ink-2">
                {official ? (
                  <>
                    {official.org} · {official.sourceTitle}
                    {official.language && official.language !== '中文' ? `（${official.language}页面）` : ''}
                  </>
                ) : (
                  <>Wikidata 登记的官方网站：{officialUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}</>
                )}
              </p>
              <a href={officialUrl} target="_blank" rel="noreferrer" className="btn btn-primary mt-4 w-full">
                前往官方页面
                <ExternalLink size={16} aria-hidden="true" />
              </a>
              <p className="mt-3 text-[13px] leading-relaxed text-ink-2">本站不提供预订交易，开放安排、预约和票价请以官方页面为准。</p>
            </section>
          )}

          {/* P3.1-B7 地址与定位及所属目的地关联区（P3.1 ⇄ P2.1 双向链接） */}
          <section data-block="P3.1-B7" aria-labelledby="loc-h" className="rounded-[3px] border border-line bg-surface p-5 md:p-6">
            <h2 id="loc-h" className="t-h3 !text-[18px]">
              地址与所属目的地
            </h2>
            <dl className="mt-3 space-y-3 text-[14px]">
              <div>
                <dt className="text-ink-3">地理归属</dt>
                <dd className="mt-0.5 text-[15px]">{a.location}</dd>
              </div>
              <div>
                <dt className="text-ink-3">国家/地区</dt>
                <dd className="mt-0.5 text-[15px]">{a.country}</dd>
              </div>
              {a.landscapeTypes.length > 0 && (
                <div>
                  <dt className="text-ink-3">景观类型层级</dt>
                  <dd className="mt-0.5 text-[15px]">{a.landscapeTypes.map((t) => landscapePath(t).join(' › ')).join('；')}</dd>
                </div>
              )}
              {a.coord && (
                <div>
                  <dt className="text-ink-3">坐标</dt>
                  <dd className="mt-0.5 text-[14px] tabular-nums">
                    {a.coord.lat.toFixed(4)}, {a.coord.lon.toFixed(4)}
                    <a href={`https://www.openstreetmap.org/?mlat=${a.coord.lat}&mlon=${a.coord.lon}#map=15/${a.coord.lat}/${a.coord.lon}`} target="_blank" rel="noreferrer" className="link ml-2 inline-flex items-center gap-0.5 text-[13px]">
                      在地图中查看
                      <ExternalLink size={11} aria-label="（站外链接）" />
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-ink-3">所属目的地</dt>
                <dd className="mt-1">
                  {dest ? (
                    <Link to={`/destinations/${dest.slug}`} state={from} className="card card-link flex items-center justify-between gap-3 px-4 py-3">
                      <span>
                        <span className="block text-[15px] font-semibold">{dest.name}</span>
                        <span className="meta">
                          目的地详情 · {dest.country}
                          {a.cityDistanceKm != null && a.cityDistanceKm > 30 ? ` · 距市中心约 ${a.cityDistanceKm} 公里` : ''}
                        </span>
                      </span>
                      <ArrowRight size={16} aria-hidden="true" className="text-brand" />
                    </Link>
                  ) : (
                    <span className="text-[14px] text-ink-2">所在城市暂未建设目的地页，仅标注国家/地区（{a.country}）。</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      {/* P3.1-B8 信息来源、更新与反馈模块 */}
      <section data-block="P3.1-B8" aria-labelledby="src-h" className="mt-14">
        <h2 id="src-h" className="mb-4 font-display text-[26px] leading-tight md:text-[30px]">
          信息来源与更新
        </h2>
        <SourceTable page={`${a.name}（景点详情）`} ids={a.sourceIds} />
      </section>
    </div>
  )
}
