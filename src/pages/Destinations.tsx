import { useSearchParams } from 'react-router-dom'
import { RotateCcw, SearchX } from 'lucide-react'
import { continents, destinations } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import { landscapeGroupOf, monthNames, travelThemes } from '../data/vocabulary'
import type { Destination } from '../data/types'
import { DestinationCard } from '../components/Cards'
import { EmptyState, PageHeader } from '../components/ui'
import { FilterRow, LoadMore, SortSelect } from '../components/ListControls'
import { useDocumentTitle } from '../lib/nav'

const PAGE = 12
const COST_LEVELS = ['较低', '中等', '较高', '高'] as const
const SORTS = [
  { value: '', label: '默认（小组整理优先）' },
  { value: 'name', label: '名称' },
  { value: 'cost', label: '参考费用从低到高' },
  { value: 'population', label: '人口从多到少' },
  { value: 'attractions', label: '收录景点数' },
]

/** 目的地收录景点的景观类型主类（用于“含……景点”筛选） */
const typeGroupsOf = (d: Destination) => new Set(d.attractions.flatMap((s) => attractionBySlug[s]?.landscapeTypes ?? []).map((t) => landscapeGroupOf(t)?.name ?? t))
const allTypeGroups = Array.from(new Set(destinations.flatMap((d) => [...typeGroupsOf(d)])))

type Key = 'continent' | 'country' | 'theme' | 'month' | 'cost' | 'type'
const tests: Record<Key, (d: Destination, v: string) => boolean> = {
  continent: (d, v) => d.continent === v,
  country: (d, v) => d.country === v,
  theme: (d, v) => d.themes.some((x) => x.theme === v),
  month: (d, v) => !!d.suitableMonths?.months.includes(Number(v)),
  cost: (d, v) => d.cost?.level === v,
  type: (d, v) => typeGroupsOf(d).has(v),
}

/** P2 浏览目的地：筛选（大洲 / 国家地区 / 旅行主题 / 适宜月份 / 花费水平 / 景观类型）、排序与分页都写在网址参数里，从详情页返回时保留 */
export default function Destinations() {
  useDocumentTitle('浏览目的地')
  const [params, setParams] = useSearchParams()
  const get = (k: Key) => params.get(k) ?? ''
  const sort = params.get('sort') ?? ''
  const shown = Math.max(PAGE, Number(params.get('n')) || PAGE)
  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) v ? next.set(k, v) : next.delete(k)
    if (!('n' in patch)) next.delete('n')
    setParams(next, { replace: true })
  }
  const active = (Object.keys(tests) as Key[]).filter((k) => get(k))
  /** 除 except 以外的条件都满足（用于显示每个选项的数量） */
  const matchExcept = (except: Key | null) => (d: Destination) => active.every((k) => k === except || tests[k](d, get(k)))
  const count = (k: Key, v: string) => destinations.filter((d) => matchExcept(k)(d) && tests[k](d, v)).length

  const list = destinations.filter(matchExcept(null))
  const sorted =
    sort === 'name'
      ? [...list].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
      : sort === 'cost'
        ? [...list].sort((a, b) => (a.cost?.dailyLow ?? Infinity) - (b.cost?.dailyLow ?? Infinity))
        : sort === 'population'
          ? [...list].sort((a, b) => (b.population?.value ?? -1) - (a.population?.value ?? -1))
          : sort === 'attractions'
            ? [...list].sort((a, b) => b.attractions.length - a.attractions.length)
            : list
  const countries = Array.from(new Set(destinations.filter((d) => !get('continent') || d.continent === get('continent')).map((d) => d.country))).sort((a, b) => a.localeCompare(b, 'zh-CN'))
  const opts = (k: Key, values: string[], label?: (v: string) => string) => values.map((v) => ({ value: v, label: label ? label(v) : v, count: count(k, v) }))

  return (
    <div className="container-page">
      <PageHeader eyebrow="P2 · Destinations" title="浏览目的地" en="Cities of the world" lead={`已收录 ${destinations.length} 个城市目的地。按大洲、国家/地区、旅行主题、适宜月份或花费水平筛选；旅行主题与适宜月份的依据都能在详情页找到。`} />

      {/* P2-B1 目的地筛选栏 */}
      <section data-block="P2-B1" aria-label="筛选" className="card p-4 md:p-5">
        <div className="grid gap-4 md:grid-cols-[110px_1fr] md:items-start md:gap-y-3">
          <FilterRow id="continent" title="大洲" value={get('continent')} options={opts('continent', continents)} onChange={(v) => update({ continent: v, country: '' })} />
          <FilterRow id="country" title="国家/地区" value={get('country')} options={opts('country', countries)} onChange={(v) => update({ country: v })} collapsible />
          <FilterRow id="theme" title="旅行主题" value={get('theme')} options={opts('theme', travelThemes)} onChange={(v) => update({ theme: v })} />
          <FilterRow id="month" title="适宜月份" hint="依据气候数据推导" value={get('month')} options={opts('month', monthNames.map((_, i) => String(i + 1)), (v) => monthNames[Number(v) - 1])} onChange={(v) => update({ month: v })} />
          <FilterRow id="cost" title="花费水平" hint="估算" value={get('cost')} options={opts('cost', [...COST_LEVELS])} onChange={(v) => update({ cost: v })} />
          <FilterRow id="type" title="景观类型" hint="含该类景点" value={get('type')} options={opts('type', allTypeGroups)} onChange={(v) => update({ type: v })} collapsible />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <p className="text-[14px] text-ink-2" aria-live="polite">
            共 <strong className="text-ink tabular-nums">{list.length}</strong> / {destinations.length} 个目的地
          </p>
          <div className="flex items-center gap-2">
            <SortSelect value={sort} options={SORTS} onChange={(v) => update({ sort: v })} />
            <button type="button" className="btn btn-quiet btn-sm" onClick={() => setParams({}, { replace: true })} disabled={!active.length && !sort}>
              <RotateCcw size={15} aria-hidden="true" />
              重置
            </button>
          </div>
        </div>
      </section>

      {/* P2-B2 目的地图文卡片网格区（三列，分批加载） */}
      <section data-block="P2-B2" aria-label="目的地列表" className="mt-6">
        {sorted.length ? (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {sorted.slice(0, shown).map((d) => (
                <li key={d.slug}>
                  <DestinationCard d={d} />
                </li>
              ))}
            </ul>
            <LoadMore shown={Math.min(shown, sorted.length)} total={sorted.length} onMore={() => update({ n: String(shown + PAGE) })} unit="个目的地" />
          </>
        ) : (
          <EmptyState icon={<SearchX size={22} aria-hidden="true" />} title="没有符合当前筛选的目的地" actions={<button type="button" className="btn btn-secondary" onClick={() => setParams({}, { replace: true })}>重置筛选</button>}>
            可以放宽某一项条件。适宜月份和花费水平缺数据的目的地不会出现在对应筛选结果里。
          </EmptyState>
        )}
      </section>
    </div>
  )
}
