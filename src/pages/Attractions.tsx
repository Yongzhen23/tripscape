import { BookOpen, SearchX } from 'lucide-react'
import { attractions, continentOf } from '../data/attractions'
import { landscapeGroupOf, landscapeGroups, travelThemes } from '../data/vocabulary'
import type { Attraction } from '../data/types'
import { AttractionCard } from '../components/Cards'
import { EmptyState, PageHeader } from '../components/ui'
import { BrowseFilters, LoadMore } from '../components/ListControls'
import { continents } from '../data/destinations'
import { useDocumentTitle, usePageQuery } from '../lib/nav'
import { visitFields, visitInfo } from '../lib/attractionInfo'

const countries = Array.from(new Set(attractions.map((a) => a.country))).sort((a, b) => a.localeCompare(b, 'zh-CN'))
const PAGE = 18
const guideFilters = visitFields.filter((f) => f.value !== 'story')
const SORTS = [
  { value: '', label: '默认排序' },
  { value: 'name', label: '名称' },
  { value: 'heritage', label: '世界遗产关联优先' },
  { value: 'city', label: '按所在城市' },
]

/** 景点是否属于某个景观类型（主类或子类）；一处景点可有多个景观类型 */
const inType = (a: Attraction, term: string) => !term || a.landscapeTypes.some((t) => t === term || landscapeGroupOf(t)?.name === term)

/** P3：按景观类型分层浏览，旅行主题和地理归属作为辅助筛选。 */
export default function Attractions() {
  useDocumentTitle('浏览景点')
  const { params, update: patchQuery, reset } = usePageQuery()
  const type = params.get('type') ?? ''
  const theme = params.get('theme') ?? ''
  const country = params.get('country') ?? ''
  const continent = params.get('continent') ?? ''
  const sort = params.get('sort') ?? ''
  const requested = params.get('info')?.split(',') ?? []
  const selected = visitFields.filter((f) => requested.includes(f.value)).map((f) => f.value)
  const reading = selected.includes('story')
  const toggleInfo = (v: string) => {
    const fields = selected.some((field) => field === v) ? selected.filter((field) => field !== v) : [...selected, v]
    patchQuery({ info: fields.join(','), ...(v === 'story' ? {} : { n: null }) })
  }
  const shown = Math.max(PAGE, Number(params.get('n')) || PAGE)
  const group = type ? landscapeGroupOf(type) : undefined
  const update = (filters: Record<string, string>) => patchQuery({ n: null, ...filters })
  const byTheme = (a: Attraction) => !theme || a.themes.some((t) => t === theme)
  const byRegion = (a: Attraction) => (!country || a.country === country) && (!continent || continentOf(a) === continent)
  const withInfo = attractions.filter((a) => selected.every((field) => visitInfo(a)[field]))
  const byAux = withInfo.filter((a) => byTheme(a) && byRegion(a))
  const countType = (name: string) => byAux.filter((a) => inType(a, name)).length
  const filtered = byAux.filter((a) => inType(a, type))
  const list =
    sort === 'name'
      ? [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
      : sort === 'heritage'
        ? [...filtered].sort((a, b) => Number(!!b.worldHeritage) - Number(!!a.worldHeritage))
        : sort === 'city'
          ? [...filtered].sort((a, b) => (a.destination ?? '~').localeCompare(b.destination ?? '~'))
          : filtered
  const byType = withInfo.filter((a) => inType(a, type))
  const regionOptions = countries.filter((c) => !continent || attractions.some((a) => a.country === c && continentOf(a) === continent))

  return (
    <div className="container-page">
      <PageHeader title="浏览景点" lead="打开「景点解读」，边看照片边读故事。想安排一天的行程？在「更多筛选」里选出有开放时间、游览时长和费用说明的景点。" />
      <section data-block="P3-B1" aria-label="分类与筛选">
        <BrowseFilters
          primary={{
            title: '景观类型', value: group?.name ?? type,
            options: [
              { value: '', label: '全部' },
              ...landscapeGroups.map(({ name }) => ({ value: name, label: name, count: countType(name) })),
            ],
            onChange: (v) => update({ type: v }),
          }}
          secondary={[
            {
              title: '旅行主题', value: theme, onChange: (v) => update({ theme: v }),
              options: travelThemes.map((t) => ({ label: t, value: t, count: byType.filter((a) => byRegion(a) && a.themes.includes(t)).length })),
            },
            {
              title: '大洲', value: continent, onChange: (v) => update({ continent: v, country: '' }),
              options: continents.map((c) => ({ label: c, value: c, count: byType.filter((a) => byTheme(a) && continentOf(a) === c).length })),
            },
            {
              title: '国家/地区', value: country, onChange: (v) => update({ country: v }),
              options: regionOptions.map((c) => ({ label: c, value: c, count: byType.filter((a) => byTheme(a) && a.country === c && (!continent || continentOf(a) === continent)).length })),
            },
          ]}
          checks={{
            title: '已收录', values: selected,
            options: guideFilters.map((field) => ({
              ...field, count: list.filter((a) => visitInfo(a)[field.value]).length,
            })),
            toggle: toggleInfo,
          }}
          viewControl={
            <button type="button" className="chip" aria-pressed={reading} onClick={() => toggleInfo('story')}>
              <BookOpen size={16} aria-hidden="true" />景点解读
            </button>
          }
          sort={{ title: '排序', value: sort, options: SORTS, onChange: (v) => update({ sort: v }) }}
          total={list.length} unit="处景点" reset={reset}
        >
          {group && group.children.length > 0 && (
            <div role="group" aria-label={`${group.name}的子类`} className="flex flex-wrap items-center gap-2 border-t border-line bg-page/70 p-4 md:px-5">
              <span className="mr-2 text-sm font-semibold">{group.name}细分</span>
              {[group.name, ...group.children].map((c) => {
                const n = countType(c)
                return (
                  <button key={c} type="button" className="chip" aria-pressed={type === c} disabled={!n && type !== c} onClick={() => update({ type: type === c ? group.name : c })}>
                    {c === group.name ? '全部' : c}<span className="chip-count">{n}</span>
                  </button>
                )
              })}
            </div>
          )}
        </BrowseFilters>
      </section>
      <section data-block="P3-B2" aria-label="景点列表" className="mt-4">
        {list.length ? (
          <>
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {list.slice(0, shown).map((a) => (
                <li key={a.slug}>
                  <AttractionCard a={a} quickGuide reading={reading} featured={selected} />
                </li>
              ))}
            </ul>
            <LoadMore shown={Math.min(shown, list.length)} total={list.length} onMore={() => update({ n: String(shown + PAGE) })} unit="处景点" />
          </>
        ) : (
          <EmptyState icon={<SearchX size={22} aria-hidden="true" />} title="没有符合当前条件的景点" actions={<button type="button" className="btn btn-secondary" onClick={reset}>重置</button>}>
            试试放宽旅行主题或国家/地区。
          </EmptyState>
        )}
      </section>
    </div>
  )
}
