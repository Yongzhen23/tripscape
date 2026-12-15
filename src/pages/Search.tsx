import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRightLeft, ChevronRight, Info, Search as SearchIcon, SearchX, X } from 'lucide-react'
import { search, searchSuggestions } from '../lib/search'
import { visitFields } from '../lib/attractionInfo'
import { AttractionCard, DestinationCard } from '../components/Cards'
import { SearchBox } from '../components/SearchBox'
import { LoadMore } from '../components/ListControls'
import { EmptyState } from '../components/ui'
import { destinationBySlug, destinations } from '../data/destinations'
import { attractions } from '../data/attractions'
import { photos } from '../data/photos'
import { useDocumentTitle, useFromState, usePageQuery } from '../lib/nav'

const PAGE = 18
const guideReasons = new Set(['参观指南', '游览看点'])

function Reasons({ reasons }: { reasons: string[] }) {
  return <p className="meta">匹配：{reasons.join('、')}</p>
}

function AlbumLookup() {
  const navigate = useNavigate()
  const from = useFromState()
  const [draft, setDraft] = useState('')
  const trimmed = draft.trim()
  const live = trimmed ? search(trimmed) : null
  const picks = live
    ? [
        ...live.destinations.slice(0, 4).map((d) => ({
          key: `d:${d.item.slug}`,
          to: `/destinations/${d.item.slug}`,
          name: d.item.name,
          sub: `${d.item.country} · 目的地`,
          thumb: d.item.coverPhotoId ? photos[d.item.coverPhotoId]?.thumb : undefined,
        })),
        ...live.attractions.slice(0, 4).map((a) => ({
          key: `a:${a.item.slug}`,
          to: `/attractions/${a.item.slug}`,
          name: a.item.name,
          sub: `${a.item.country} · 景点`,
          thumb: a.item.photoId ? photos[a.item.photoId]?.thumb : undefined,
        })),
      ].slice(0, 6)
    : []

  const starterCities = ['tokyo', 'paris', 'new-york-city']
    .map((slug) => destinationBySlug[slug])
    .filter(Boolean)

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (trimmed) navigate(`/search?q=${encodeURIComponent(trimmed)}`)
  }

  return (
    <div className="pb-6">
      <section data-block="P4-B1" className="lookup-section">
        <p className="lookup-eyebrow" lang="en">
          Somewhere in mind
        </p>
        <h1 className="lookup-title">心里的那一站，叫什么？</h1>
        <form role="search" onSubmit={onSubmit} className="lookup-form">
          <SearchIcon size={22} aria-hidden="true" className="shrink-0 text-ink-3" />
          <input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={80}
            autoFocus
            autoComplete="off"
            placeholder="输入城市、景点、国家或别称（如：紫禁城、圣托里尼）"
            aria-label="输入城市、景点、国家或别称"
          />
          <button type="submit" className="btn btn-primary rounded-full px-7">
            搜索
          </button>
        </form>

        <div aria-live="polite">
          {!trimmed ? (
            <div className="quick-picks">
              <span>试试</span>
              {searchSuggestions.map((s) => (
                <Link key={s} to={`/search?q=${encodeURIComponent(s)}`}>
                  {s}
                </Link>
              ))}
            </div>
          ) : picks.length > 0 ? (
            <div className="suggested-destinations">
              {picks.map((p) => (
                <Link key={p.key} to={p.to} state={from}>
                  {p.thumb && <img src={p.thumb} alt="" />}
                  <span>
                    <strong className="font-semibold text-ink">{p.name}</strong>
                    <small>{p.sub}</small>
                  </span>
                  <ChevronRight size={17} aria-hidden="true" className="ml-auto shrink-0 text-ink-3" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-ink-3">暂时没找到这个名字，试试邻近的城市、别称，或按回车查看完整检索。</p>
          )}
        </div>
      </section>

      {starterCities.length > 0 && (
        <section className="mt-10" aria-labelledby="starter-cities">
          <div className="chapter-head">
            <h2 id="starter-cities">
              <span>从这些地方出发</span>
              <em lang="en">Explore</em>
            </h2>
            <Link to="/destinations" className="text-action">
              <span>全部目的地</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {starterCities.map((d) => (
              <li key={d.slug}>
                <DestinationCard d={d} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** P4 搜索结果：由 G2 搜索框或开场指南进入，分“目的地”“景点”两组；变体词提示映射到的优选术语 */
export default function Search() {
  const { params, update } = usePageQuery()
  const q = params.get('q') ?? ''
  const shown = Math.max(PAGE, Number(params.get('n')) || PAGE)
  const hits = search(q)
  const month = params.get('month')
  const theme = params.get('theme')
  const matchesMonth = (slug?: string | null) => !month || !!(slug && destinationBySlug[slug]?.suitableMonths?.months.includes(Number(month)))
  const cities = hits.destinations.filter(({ item }) => matchesMonth(item.slug) && (!theme || item.themes.some((t) => t.theme === theme)))
  const sights = hits.attractions.filter(({ item }) => matchesMonth(item.destination) && (!theme || item.themes.some((t) => t === theme)))
  const r = { ...hits, destinations: cities, attractions: sights, total: cities.length + sights.length }
  const remove = (key: string) => update({ [key]: null, n: null })
  useDocumentTitle(q ? `搜索“${q}”` : '搜索')

  if (!q && !month && !theme) {
    return (
      <div className="container-page">
        <AlbumLookup />
      </div>
    )
  }

  return (
    <div className="container-page">
      {/* P4-B1 搜索词回显与变体匹配提示区 */}
      <section data-block="P4-B1" className="pt-8 pb-6 md:pt-12">
        <h1 className="t-h1">{q ? <>搜索“{q}”</> : '直接搜索'}</h1>
        {q && (
          <p className="mt-2 text-[15px] text-ink-2" aria-live="polite">
            共 <strong className="text-ink tabular-nums">{r.total}</strong> 条结果：目的地 {r.destinations.length} 个，景点 {r.attractions.length} 个
          </p>
        )}
        <SearchBox initial={q} size="lg" filters={params} className="mt-5 max-w-[620px]" />
        {(month || theme) && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {month && <button className="btn btn-sm bg-mint text-brand" onClick={() => remove('month')}>出行月份：{month} 月 <X size={14} aria-label="移除" /></button>}
            {theme && <button className="btn btn-sm bg-mint text-brand" onClick={() => remove('theme')}>旅行主题：{theme} <X size={14} aria-label="移除" /></button>}
            {month && <p className="meta">月份按目的地的适宜月份筛选，景点以所属城市为准。</p>}
          </div>
        )}
        {r.mappings.length > 0 && (
          <div role="status" className="mt-4 flex max-w-[760px] gap-3 rounded-md border border-brand/25 bg-mint px-4 py-3">
            <ArrowRightLeft size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-brand" />
            <div className="text-[14.5px]">
              {r.mappings.map((m) => (
                <p key={m.slug}>
                  “{m.input}”已匹配为 <strong className="font-semibold text-brand-900">{m.preferred}</strong>
                </p>
              ))}
            </div>
          </div>
        )}
        {r.notes.length > 0 && (
          <div className="mt-3 flex max-w-[760px] gap-3 rounded-md border border-line-strong bg-surface px-4 py-3">
            <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-3" />
            <div className="space-y-1 text-[14px] text-ink-2">
              {r.notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
              {r.areas.map(({ title, lines, checked, refs }) => (
                <div key={title} className="mt-3 space-y-1 border-t border-line pt-3 leading-relaxed">
                  <h2 className="font-semibold text-ink">{title} · 参观指南</h2>
                  {lines.map((line) => <p key={line}>{line}</p>)}
                  <p className="meta flex flex-wrap gap-x-3 gap-y-1 pt-1">
                    核对日期 {checked}
                    {refs.map(([org, label, url]) => <a key={url} className="link" href={url} target="_blank" rel="noreferrer" title={label}>{org}</a>)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {r.total === 0 ? (
        /* P4-B3 无结果态：目的地与景点两组都没有结果时显示 */
        <section data-block="P4-B3" aria-label="搜索结果">
          <EmptyState
            icon={<SearchX size={22} aria-hidden="true" />}
            title={hits.total ? `“${q}”的搜索结果中没有符合筛选条件的内容` : `没有找到与“${q}”相关的目的地或景点`}
            actions={
              <>
                {hits.total ? (
                  <button type="button" className="btn btn-primary" onClick={() => update({ month: null, theme: null })}>清除筛选，查看 {hits.total} 条结果</button>
                ) : <Link to="/find" className="btn btn-primary">帮我找目的地</Link>}
                <Link to="/destinations" className="btn btn-secondary">
                  浏览目的地
                </Link>
                <Link to="/attractions" className="btn btn-secondary">
                  浏览景点
                </Link>
              </>
            }
          >
            <p>{hits.total ? '可以移除月份或主题条件，也可以直接搜索其他地点。' : `已收录 ${destinations.length} 个目的地和 ${attractions.length} 处景点。请检查拼写，或试试这些关键词：`}</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {searchSuggestions.map((s) => (
                <li key={s}>
                  <Link to={`/search?q=${encodeURIComponent(s)}`} className="chip">
                    {s}
                  </Link>
                </li>
              ))}
            </ul>
          </EmptyState>
        </section>
      ) : (
        <div className="space-y-12">
          {/* P4-B2 目的地搜索结果分组区：分组为空时不出现标题 */}
          {r.destinations.length > 0 && (
            <section data-block="P4-B2" aria-labelledby="g-dest">
              <h2 id="g-dest" className="mb-4 flex items-baseline gap-2 font-display text-[26px] leading-tight md:text-[30px]">
                目的地 <span className="text-[14px] font-normal text-ink-3 tabular-nums">{r.destinations.length}</span>
              </h2>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {r.destinations.map((h) => (
                  <li key={h.item.slug}>
                    <DestinationCard d={h.item} extra={<Reasons reasons={h.reasons} />} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {/* P4-B3 景点搜索结果分组区 */}
          {r.attractions.length > 0 && (
            <section data-block="P4-B3" aria-labelledby="g-attr">
              <h2 id="g-attr" className="mb-4 flex items-baseline gap-2 font-display text-[26px] leading-tight md:text-[30px]">
                景点 <span className="text-[14px] font-normal text-ink-3 tabular-nums">{r.attractions.length}</span>
              </h2>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {r.attractions.slice(0, shown).map((h) => (
                  <li key={h.item.slug}>
                    <AttractionCard
                      key={q}
                      a={h.item}
                      background={h.background}
                      heritageIds={h.heritageIds}
                      year={h.year}
                      featured={visitFields.filter(({ label }) => h.reasons.includes(label)).map(({ value }) => value)}
                      quickGuide={h.reasons.some((reason) => guideReasons.has(reason)) ? 'open' : true}
                      reading={h.reasons.includes('景点解读') || (h.year == null && h.reasons.includes('历史节点'))}
                      extra={<Reasons reasons={h.reasons} />}
                    />
                  </li>
                ))}
              </ul>
              {r.attractions.length > PAGE && (
                <LoadMore shown={Math.min(shown, r.attractions.length)} total={r.attractions.length} onMore={() => update({ n: String(shown + PAGE) })} unit="处景点" />
              )}
            </section>
          )}
        </div>
      )}
    </div>
  )
}
