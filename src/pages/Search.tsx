import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRightLeft, Info, SearchX } from 'lucide-react'
import { search, searchSuggestions } from '../lib/search'
import { AttractionCard, DestinationCard } from '../components/Cards'
import { SearchBox } from '../components/SearchBox'
import { EmptyState } from '../components/ui'
import { destinations } from '../data/destinations'
import { attractions } from '../data/attractions'
import { useDocumentTitle } from '../lib/nav'

function Reasons({ reasons }: { reasons: string[] }) {
  return <p className="meta">匹配：{reasons.join('、')}</p>
}

/** P4 搜索结果：由 G2 搜索框进入，分“目的地”“景点”两组；变体词提示映射到的优选术语 */
export default function Search() {
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const r = search(q)
  useDocumentTitle(q ? `搜索“${q}”` : '搜索')

  return (
    <div className="container-page">
      {/* P4-B1 搜索词回显与变体匹配提示区 */}
      <section data-block="P4-B1" className="pt-8 pb-6 md:pt-12">
        <p className="t-label mb-4">P4 · Search</p>
        <h1 className="t-h1">{q ? <>搜索“{q}”</> : '直接搜索'}</h1>
        {q && (
          <p className="mt-2 text-[15px] text-ink-2" aria-live="polite">
            共 <strong className="text-ink tabular-nums">{r.total}</strong> 条结果：目的地 {r.destinations.length} 个，景点 {r.attractions.length} 个
          </p>
        )}
        <SearchBox initial={q} size="lg" className="mt-5 max-w-[620px]" />
        {r.mappings.length > 0 && (
          <div role="status" className="mt-4 flex max-w-[760px] gap-3 rounded-[3px] border border-brand/25 bg-mint px-4 py-3">
            <ArrowRightLeft size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-brand" />
            <div className="text-[14.5px]">
              {r.mappings.map((m) => (
                <p key={m.slug}>
                  “{m.input}”已匹配为 <strong className="font-semibold text-brand-900">{m.preferred}</strong>
                  <span className="text-ink-2">（标记表优选术语，“{m.input}”是它的变体）</span>
                </p>
              ))}
            </div>
          </div>
        )}
        {r.notes.length > 0 && (
          <div className="mt-3 flex max-w-[760px] gap-3 rounded-[3px] border border-line-strong bg-surface px-4 py-3">
            <Info size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-3" />
            <div className="space-y-1 text-[14px] text-ink-2">
              {r.notes.map((n) => (
                <p key={n}>{n}</p>
              ))}
            </div>
          </div>
        )}
      </section>

      {!q ? (
        <EmptyState title="输入国家、城市或景点名称">
          <p>支持标记表中的别称和外文名，例如：</p>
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
            title={`没有找到与“${q}”相关的目的地或景点`}
            actions={
              <>
                <Link to="/find" className="btn btn-primary">
                  改用帮我找目的地
                </Link>
                <Link to="/destinations" className="btn btn-secondary">
                  浏览目的地
                </Link>
                <Link to="/attractions" className="btn btn-secondary">
                  浏览景点
                </Link>
              </>
            }
          >
            <p>可以检查错别字，或换成更短的国家、城市、景点名称。本站目前收录 {destinations.length} 个目的地和 {attractions.length} 处景点，试试：</p>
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
                {r.attractions.map((h) => (
                  <li key={h.item.slug}>
                    <AttractionCard a={h.item} extra={<Reasons reasons={h.reasons} />} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
