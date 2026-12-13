import { Link, useParams } from 'react-router-dom'
import { Accessibility, ArrowRight, CalendarCheck, CalendarClock, ChevronDown, Clock, Compass, ExternalLink, Luggage, MapPin, Route, Sparkles, Ticket, type LucideIcon } from 'lucide-react'
import { attractionBySlug, attractions } from '../data/attractions'
import { destinationBySlug } from '../data/destinations'
import { photos } from '../data/photos'
import { sources } from '../data/sources'
import { landscapePath } from '../data/vocabulary'
import { Photo } from '../components/Photo'
import { Milestones, SummaryBlock } from '../components/DataBits'
import { FavoriteButton } from '../components/Actions'
import { SourceTable } from '../components/SourceTable'
import { SectionLink } from '../components/Toc'
import { BackButton, Breadcrumb, Credit, LandscapeTags, ThemeTags } from '../components/ui'
import { openAssistant } from '../lib/store'
import { heritageDate, storyCredit, visitInfo } from '../lib/attractionInfo'
import { useBack, useDocumentTitle, useFromState } from '../lib/nav'
import NotFound from './NotFound'

function Block({ id, block, title, children, className = '' }: { id?: string; block: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} data-block={block} aria-labelledby={`${block}-h`} tabIndex={id ? -1 : undefined} className={`outline-none ${className}`}>
      <h2 id={`${block}-h`} className="mb-3 font-display text-[26px] leading-tight md:text-[30px]">
        {title}
      </h2>
      {children}
    </section>
  )
}

function GuideRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="grid items-start gap-1.5 px-5 py-4 sm:grid-cols-[110px_minmax(0,1fr)] sm:py-5">
      <dt className="flex items-center gap-2 text-[15px] leading-[1.85] font-semibold">
        <Icon size={17} aria-hidden="true" className="text-brand" />{label}
      </dt>
      <dd className="text-[15px] leading-[1.85] text-ink-2 [overflow-wrap:anywhere]">{children}</dd>
    </div>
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
  const { visit, details, website: officialUrl } = a
  const primary = visit?.refs[0]
  const { booking, inquiry, luggage, mobility, directions, address } = visitInfo(a)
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
              {details?.heritage && <SectionLink id="heritage" className="tag tag-landscape hover:underline">世界遗产关联</SectionLink>}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 max-sm:[&>.btn]:flex-1">
            <FavoriteButton type="attraction" id={a.slug} name={a.name} size="md" />
            <button type="button" onClick={() => openAssistant({ kind: 'attraction', slug: a.slug })} className="btn btn-primary">
              <Sparkles size={16} aria-hidden="true" />
              AI 助手
            </button>
          </div>
        </div>
      </section>

      {/* P3.1-B2 景观图片展示区：图下标注作者与使用许可 */}
      {photo && (
      <figure data-block="P3.1-B2">
        <Photo photo={photo} eager className="aspect-[4/3] rounded-lg sm:aspect-[16/9] lg:aspect-[21/9]" sizes="(min-width: 1304px) 1240px, 100vw" />
        <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <Credit photo={photo} />
        </figcaption>
      </figure>
      )}

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="min-w-0 space-y-10">
          {/* P3.1-B3 景点概况模块 */}
          <Block id="overview" block="P3.1-B3" title="景点概况">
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
            {details?.introduction && (
              <div className={a.overview ? 'mt-5' : undefined}>
                <p className="text-[16px] leading-[1.85]">{details.introduction}</p>
                <p className="meta mt-2">据维基百科整理 · <SectionLink id="sources">查看出处</SectionLink></p>
              </div>
            )}
            {a.wiki && (a.overview || details?.introduction ? (
              <details key={slug} className="group mt-3">
                <summary className="inline-flex min-h-10 cursor-pointer items-center gap-1 text-sm font-semibold text-brand hover:underline">
                  {a.wiki.lang === 'en' ? '阅读英文百科节选' : '更多背景资料'}
                  <ChevronDown size={16} aria-hidden="true" className="group-open:rotate-180" />
                </summary>
                <SummaryBlock s={a.wiki} />
              </details>
            ) : (
              <SummaryBlock key={slug} s={a.wiki} expandable />
            ))}
            {details?.story && (
              <article id="story" tabIndex={-1} aria-labelledby="story-heading" className="mt-6 border-l-[3px] border-brand pl-4 outline-none sm:pl-5">
                <p className="text-[13px] font-semibold text-brand">景点解读</p>
                <h3 id="story-heading" className="mt-1.5 font-display text-[21px] leading-snug md:text-[24px]">{details.story.title}</h3>
                {details.story.body.split('\n').map((text) => <p key={text} className="mt-2.5 text-[16px] leading-[1.85] text-ink-2">{text}</p>)}
                <Milestones items={details.milestones} />
                <p className="meta mt-2">{storyCredit(details)} · <SectionLink id="sources">查看出处</SectionLink></p>
              </article>
            )}
            {details?.heritage && (
              <section id="heritage" tabIndex={-1} aria-labelledby="heritage-heading" className="mt-6 rounded-lg bg-mint/60 p-5 outline-none">
                <h3 id="heritage-heading" className="text-sm font-semibold text-brand">世界遗产关联</h3>
                {details.heritage.map((entry) => {
                  const related = attractions.filter((p) => p !== a && p.details?.heritage?.some((h) => h.id === entry.id))
                  return (
                    <div key={entry.id} className="mt-4 border-t border-brand/15 pt-4 first-of-type:mt-1 first-of-type:border-0 first-of-type:pt-0">
                      <h4 className="font-display text-[20px] leading-snug">{entry.title}</h4>
                      <p className="mt-1 text-sm font-medium text-brand">{entry.category} · {heritageDate(entry)}</p>
                      <p className="mt-2 text-[15px] leading-[1.85] text-ink-2">{entry.note}</p>
                      {related.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-2 text-sm">
                          <span className="text-ink-3">同一项目下的景点</span>
                          {related.map((p) => <Link key={p.slug} className="link" to={`/attractions/${p.slug}#heritage`} state={from}>{p.name}</Link>)}
                        </div>
                      )}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
                        <a className="link inline-flex items-center gap-1" href={`https://whc.unesco.org/en/list/${entry.id}/`} target="_blank" rel="noreferrer">
                          世界遗产中心 · 名录编号 {entry.id}<ExternalLink size={12} aria-label="（站外链接）" />
                        </a>
                        {entry.scope && (
                          <a className="link inline-flex items-center gap-1" href={entry.scope.url} target="_blank" rel="noreferrer">
                            {entry.scope.title}<ExternalLink size={12} aria-label="（站外链接）" />
                          </a>
                        )}
                      </div>
                    </div>
                  )
                })}
              </section>
            )}
          </Block>

          {/* P3.1-B4 只有核对过的场馆信息才展示；不把导游模板中的票务直接当作官方数据。 */}
          <Block id="guide" block="P3.1-B4" title="参观指南">
            <dl className="card divide-y divide-line overflow-hidden [&>div:first-child]:bg-mint/55">
              <GuideRow icon={Compass} label="游览看点">{details?.highlight ?? a.guide?.tips.join('')}</GuideRow>
              {visit?.hours && <GuideRow icon={CalendarClock} label="开放时间">{visit.hours}</GuideRow>}
              {visit?.duration && <GuideRow icon={Clock} label="游览时长">{visit.duration}</GuideRow>}
              {(booking || inquiry) && <GuideRow icon={CalendarCheck} label={booking ? '预约与入场' : '行前查询'}>{booking ?? inquiry}</GuideRow>}
              {luggage && <GuideRow icon={Luggage} label="行李与寄存">{luggage}</GuideRow>}
              {mobility && <GuideRow icon={Accessibility} label="无障碍与亲子">{mobility}</GuideRow>}
              {directions && <GuideRow icon={Route} label="如何前往">{directions}</GuideRow>}
              {address && <GuideRow icon={MapPin} label="参考地址">{address}</GuideRow>}
            </dl>
            <p className="meta mt-3">
              {visit && `${visit.hours ? '当地时间 · ' : ''}核对日期 ${visit.checked} · `}
              <SectionLink id="sources">查看资料来源</SectionLink>
            </p>
          </Block>

          {/* P3.1-B5 保留币种、票种及特别适用条件 */}
          {(visit?.fee || a.guide?.feeNote) && (
          <Block id="fees" block="P3.1-B5" title="参考费用">
            <div className="card flex gap-3 p-5">
              <Ticket size={20} aria-hidden="true" className="mt-1 shrink-0 text-brand" />
              <div className="text-[15px] leading-[1.85] text-ink-2">
                {visit?.fee && <p>{visit.fee}</p>}
                {a.guide?.feeNote && (
                  <p className="mt-1.5">
                    <span className="font-semibold text-ink">适用条件：</span>
                    {a.guide.feeNote}
                  </p>
                )}
                {visit && <p className="meta mt-2">核对日期 {visit.checked} · 出行前请确认最新票价</p>}
              </div>
            </div>
          </Block>
          )}
        </div>

        <aside className="space-y-6 lg:pt-1">
          {/* P3.1-B6 官方入口卡片区：暖橙轻强调、外链图标、非交易声明 */}
          {officialUrl && (
            <section id="official" data-block="P3.1-B6" aria-labelledby="official-h" tabIndex={-1} className="rounded-lg border border-accent/50 bg-accent-50 p-5 outline-none md:p-6">
              <p className="text-[13px] font-semibold text-accent-700">官方入口 · 站外链接</p>
              <h2 id="official-h" className="mt-1 t-h3 !text-[18px]">
                {official?.title ?? primary?.[1] ?? `${a.name}官方网站`}
              </h2>
              <p className="mt-2 text-[14px] break-all text-ink-2">
                {official ? (
                  <>
                    {official.org} · {official.sourceTitle}
                    {official.language && official.language !== '中文' ? `（${official.language}页面）` : ''}
                  </>
                ) : primary ? primary[0] : (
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
          <section id="location" tabIndex={-1} data-block="P3.1-B7" aria-labelledby="loc-h" className="card p-5 outline-none md:p-6">
            <h2 id="loc-h" className="t-h3 !text-[18px]">
              地址与所属目的地
            </h2>
            <dl className="mt-3 space-y-3 text-[14px]">
              {details?.height != null && <div><dt className="text-ink-3">高度</dt><dd className="mt-0.5 text-[15px]">约 {details.height} 米</dd></div>}
              {details?.elevation != null && <div><dt className="text-ink-3">海拔</dt><dd className="mt-0.5 text-[15px]">约 {details.elevation} 米</dd></div>}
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
      <section id="sources" tabIndex={-1} data-block="P3.1-B8" aria-labelledby="src-h" className="mt-14 outline-none">
        <h2 id="src-h" className="mb-4 font-display text-[26px] leading-tight md:text-[30px]">
          信息来源与更新
        </h2>
        <SourceTable page={`${a.name}（景点详情）`} ids={a.sourceIds} extra={details && (
          <p className="meta mt-1">百科导言经节选、简繁转换和文字整理；游览看点、景点解读与交通说明参考所列资料编写，含英文资料的中文转述。维基内容及其改编按 <a className="link" href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">CC BY-SA 4.0</a> 共享。</p>
        )} />
      </section>
    </div>
  )
}
