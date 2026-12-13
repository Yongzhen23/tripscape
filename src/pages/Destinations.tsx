import { Link } from 'react-router-dom'
import { Earth, SearchX } from 'lucide-react'
import { continents, destinations } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import { landscapeGroupOf, monthNames, travelThemes } from '../data/vocabulary'
import type { Destination } from '../data/types'
import { DestinationCard } from '../components/Cards'
import { EmptyState, PageHeader } from '../components/ui'
import { BrowseFilters, LoadMore } from '../components/ListControls'
import { useDocumentTitle, usePageQuery } from '../lib/nav'

const PAGE = 12
const COST_LEVELS = ['较低', '中等', '较高', '高'] as const
const SORTS = [
  { value: '', label: '默认排序' },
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
  const { params, update: patchQuery, reset } = usePageQuery()
  const get = (k: Key) => params.get(k) ?? ''
  const sort = params.get('sort') ?? ''
  const shown = Math.max(PAGE, Number(params.get('n')) || PAGE)
  const update = (filters: Record<string, string>) => patchQuery({ n: null, ...filters })
  const active = (Object.keys(tests) as Key[]).filter((k) => get(k))
  // 计算选项数量时排除本维度；切换大洲还会重置国家。
  const matches = (d: Destination, except?: Key) =>
    active.every((k) => k === except || (except === 'continent' && k === 'country') || tests[k](d, get(k)))
  const count = (k: Key, v: string) => destinations.filter((d) => matches(d, k) && tests[k](d, v)).length

  const list = destinations.filter((d) => matches(d))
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
  const filter = (key: Key, title: string, values: string[], label?: (v: string) => string) => ({
    title, value: get(key),
    options: values.map((v) => ({ value: v, label: label ? label(v) : v, count: count(key, v) })),
    onChange: (v: string) => update({ [key]: v }),
  })

  return (
    <div className="container-page">
      <PageHeader title="浏览目的地" lead="按大洲探索城市，或根据旅行主题、适宜月份和花费水平缩小范围。">
        <Link to="/globe" className="btn btn-secondary"><Earth size={17} className="text-brand" aria-hidden="true" />在地球仪上查看</Link>
      </PageHeader>

      {/* P2-B1 目的地筛选栏 */}
      <section data-block="P2-B1" aria-label="筛选">
        <BrowseFilters
          primary={{
            title: '大洲', value: get('continent'),
            options: [{ value: '', label: '全部' }, ...filter('continent', '大洲', continents).options],
            onChange: (v) => update({ continent: v, country: '' }),
          }}
          secondary={[
            filter('country', '国家/地区', countries),
            filter('theme', '旅行主题', travelThemes),
            filter('month', '适宜月份', monthNames.map((_, i) => String(i + 1)), (v) => monthNames[Number(v) - 1]),
            filter('cost', '花费水平（估算）', [...COST_LEVELS]),
            filter('type', '景观类型', allTypeGroups),
          ]}
          sort={{ title: '排序', value: sort, options: SORTS, onChange: (v) => update({ sort: v }) }}
          total={list.length} unit="个目的地" reset={reset}
        />
      </section>

      {/* P2-B2 目的地图文卡片网格区（三列，分批加载） */}
      <section data-block="P2-B2" aria-label="目的地列表" className="mt-4">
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
          <EmptyState icon={<SearchX size={22} aria-hidden="true" />} title="没有符合当前筛选的目的地" actions={<button type="button" className="btn btn-secondary" onClick={reset}>重置筛选</button>}>
            可以放宽某一项条件。适宜月份和花费水平缺数据的目的地不会出现在对应筛选结果里。
          </EmptyState>
        )}
      </section>
    </div>
  )
}
