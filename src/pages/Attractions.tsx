import { useSearchParams } from 'react-router-dom'
import { RotateCcw, SearchX } from 'lucide-react'
import { attractions } from '../data/attractions'
import { landscapeGroupOf, landscapeGroups, travelThemes } from '../data/vocabulary'
import type { Attraction } from '../data/types'
import { AttractionCard } from '../components/Cards'
import { EmptyState, PageHeader } from '../components/ui'
import { LoadMore, SortSelect } from '../components/ListControls'
import { destinationBySlug, continents } from '../data/destinations'
import { useDocumentTitle } from '../lib/nav'

const countries = Array.from(new Set(attractions.map((a) => a.country))).sort((a, b) => a.localeCompare(b, 'zh-CN'))
const PAGE = 18
const continentOf = (a: Attraction) => (a.destination ? destinationBySlug[a.destination]?.continent : undefined)
const SORTS = [
  { value: '', label: '默认（小组整理优先）' },
  { value: 'name', label: '名称' },
  { value: 'heritage', label: '世界遗产优先' },
  { value: 'city', label: '按所在城市' },
]

/** 景点是否属于某个景观类型（主类或子类）；一处景点可有多个景观类型 */
const inType = (a: Attraction, term: string) => !term || a.landscapeTypes.some((t) => t === term || landscapeGroupOf(t)?.name === term)

/** P3 浏览景点：主分类 = 景观类型（标记表层级），辅助筛选 = 旅行主题、国家/地区；两个维度严格分开 */
export default function Attractions() {
  useDocumentTitle('浏览景点')
  const [params, setParams] = useSearchParams()
  const type = params.get('type') ?? ''
  const theme = params.get('theme') ?? ''
  const country = params.get('country') ?? ''
  const continent = params.get('continent') ?? ''
  const sort = params.get('sort') ?? ''
  const shown = Math.max(PAGE, Number(params.get('n')) || PAGE)
  const group = type ? landscapeGroupOf(type) : undefined
  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k)
    if (!('n' in patch)) next.delete('n')
    setParams(next, { replace: true })
  }
  const byAux = (a: Attraction) => (!theme || a.themes.includes(theme as never)) && (!country || a.country === country) && (!continent || continentOf(a) === continent)
  const filtered = attractions.filter((a) => inType(a, type) && byAux(a))
  const list =
    sort === 'name'
      ? [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
      : sort === 'heritage'
        ? [...filtered].sort((a, b) => Number(!!b.worldHeritage) - Number(!!a.worldHeritage))
        : sort === 'city'
          ? [...filtered].sort((a, b) => (a.destination ?? '~').localeCompare(b.destination ?? '~'))
          : filtered
  const any = type || theme || country || continent || sort

  return (
    <div className="container-page">
      <PageHeader eyebrow="P3 · Sights" title="浏览景点" en="Sights by landscape" lead={`按景观类型浏览已收录的 ${attractions.length} 处景点，再用旅行主题、大洲或国家/地区缩小范围。景观类型说明主要观赏对象，旅行主题是兴趣偏好，两者分开筛选。`} />

      {/* P3-B1 景观类型分类与辅助筛选栏 */}
      <section data-block="P3-B1" aria-label="分类与筛选" className="card overflow-hidden">
        <div className="p-4 md:p-5">
          <h2 id="f-type" className="t-label">
            景观类型 <span className="font-normal text-ink-3">· 主分类</span>
          </h2>
          <div role="group" aria-labelledby="f-type" className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={!type} onClick={() => update({ type: '' })}>
              全部
              <span className="chip-count">{attractions.filter(byAux).length}</span>
            </button>
            {landscapeGroups.map((g) => (
              <button key={g.name} type="button" className="chip" aria-pressed={group?.name === g.name} onClick={() => update({ type: group?.name === g.name && type === g.name ? '' : g.name })}>
                {g.name}
                {g.extension && <span className="sr-only">（扩展词条）</span>}
                <span className="chip-count">{attractions.filter((a) => inType(a, g.name) && byAux(a)).length}</span>
              </button>
            ))}
          </div>
          {group && group.children.length > 0 && (
            <div role="group" aria-label={`${group.name}的子类`} className="mt-3 flex flex-wrap items-center gap-2 rounded-[10px] bg-page p-2.5">
              <span className="px-1 text-[13px] text-ink-3">{group.parent === '人文景观' ? `人文景观 › ${group.name}` : '自然景观'} ›</span>
              <button type="button" className="chip !min-h-8 !text-[13px]" aria-pressed={type === group.name} onClick={() => update({ type: group.name })}>
                全部{group.name}
              </button>
              {group.children.map((c) => {
                const n = attractions.filter((a) => inType(a, c) && byAux(a)).length
                return (
                  <button key={c} type="button" className="chip !min-h-8 !text-[13px]" aria-pressed={type === c} disabled={!n && type !== c} onClick={() => update({ type: type === c ? group.name : c })} title={!n ? '暂无已收录景点' : undefined}>
                    {c}
                    <span className="chip-count">{n}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <div className="grid gap-4 border-t border-line bg-page/60 p-4 md:grid-cols-[1fr_240px] md:p-5">
          <div>
            <h2 id="f-theme" className="t-label">
              旅行主题 <span className="font-normal text-ink-3">· 辅助筛选</span>
            </h2>
            <div role="group" aria-labelledby="f-theme" className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" className="chip !min-h-8 !text-[13px]" aria-pressed={!theme} onClick={() => update({ theme: '' })}>
                全部
              </button>
              {travelThemes.map((t) => {
                const n = attractions.filter((a) => inType(a, type) && a.themes.includes(t) && (!country || a.country === country)).length
                return (
                  <button key={t} type="button" className="chip !min-h-8 !text-[13px]" aria-pressed={theme === t} disabled={!n && theme !== t} onClick={() => update({ theme: theme === t ? '' : t })}>
                    {t}
                    <span className="chip-count">{n}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <label htmlFor="f-country" className="text-[14px] font-semibold">
              国家/地区 <span className="font-normal text-ink-3">· 辅助筛选</span>
            </label>
            <select aria-label="大洲" value={continent} onChange={(e) => update({ continent: e.target.value, country: '' })} className="field mt-2.5 !h-10 !text-[14px]">
              <option value="">全部大洲</option>
              {continents.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select id="f-country" value={country} onChange={(e) => update({ country: e.target.value })} className="field mt-2 !h-10 !text-[14px]">
              <option value="">全部国家/地区</option>
              {countries.filter((c) => !continent || attractions.some((a) => a.country === c && continentOf(a) === continent)).map((c) => (
                <option key={c} value={c}>
                  {c}（{attractions.filter((a) => a.country === c).length}）
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 md:px-5">
          <p className="text-[14px] text-ink-2" aria-live="polite">
            共 <strong className="text-ink tabular-nums">{list.length}</strong> / {attractions.length} 个景点
          </p>
          <div className="flex items-center gap-2">
            <SortSelect value={sort} options={SORTS} onChange={(v) => update({ sort: v })} />
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setParams({}, { replace: true })} disabled={!any}>
              <RotateCcw size={15} aria-hidden="true" />
              重置
            </button>
          </div>
        </div>
      </section>

      {/* P3-B2 景点图文卡片网格区（三列） */}
      <section data-block="P3-B2" aria-label="景点列表" className="mt-6">
        {list.length ? (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.slice(0, shown).map((a) => (
                <li key={a.slug}>
                  <AttractionCard a={a} />
                </li>
              ))}
            </ul>
            <LoadMore shown={Math.min(shown, list.length)} total={list.length} onMore={() => update({ n: String(shown + PAGE) })} unit="处景点" />
          </>
        ) : (
          <EmptyState icon={<SearchX size={22} aria-hidden="true" />} title="没有符合当前条件的景点" actions={<button type="button" className="btn btn-secondary" onClick={() => setParams({}, { replace: true })}>重置</button>}>
            试试放宽旅行主题或国家/地区。
          </EmptyState>
        )}
      </section>
    </div>
  )
}
