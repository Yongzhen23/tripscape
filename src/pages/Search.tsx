import { Link } from 'react-router-dom'
import { ArrowRightLeft, Info, SearchX, X } from 'lucide-react'
import { search, searchSuggestions } from '../lib/search'
import { visitFields } from '../lib/attractionInfo'
import { AttractionCard, DestinationCard } from '../components/Cards'
import { SearchBox } from '../components/SearchBox'
import { LoadMore } from '../components/ListControls'
import { EmptyState } from '../components/ui'
import { destinationBySlug, destinations } from '../data/destinations'
import { attractions } from '../data/attractions'
import { useDocumentTitle, usePageQuery } from '../lib/nav'

const PAGE = 18
const guideReasons = new Set(['参观指南', '游览看点'])

function Reasons({ reasons }: { reasons: string[] }) {
  return <p className="meta">匹配：{reasons.join('、')}</p>
}

/** P4 搜索结果：由 G2 搜索框进入，分“目的地”“景点”两组；变体词提示映射到的优选术语 */
export default function Search() {
  const { params, update } = usePageQuery()
  const q = params.get('q') ?? ''
  const shown = Math.max(PAGE, Number(params.get('n')) || PAGE)
  const hits = search(q)
  const month = params.get('month')
  const theme = params.get('theme')
  // 月份数据属于城市；景点按所属目的地的适宜月份过滤，不推断景点的开放时间。
  const matchesMonth = (slug?: string | null) => !month || !!(slug && destinationBySlug[slug]?.suitableMonths?.months.includes(Number(month)))
  const cities = hits.destinations.filter(({ item }) => matchesMonth(item.slug) && (!theme || item.themes.some((t) => t.theme === theme)))
  const sights = hits.attractions.filter(({ item }) => matchesMonth(item.destination) && (!theme || item.themes.some((t) => t === theme)))
  const r = { ...hits, destinations: cities, attractions: sights, total: cities.length + sights.length }
  const remove = (key: string) => update({ [key]: null, n: null })
  useDocumentTitle(q ? `搜索“${q}”` : '搜索')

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

      {!q ? (
        <EmptyState title="输入国家、城市或景点名称">
          <p>支持别称和外文名，例如：</p>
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
      ) : r.total === 0 ? (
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
