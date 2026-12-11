import { useSearchParams } from 'react-router-dom'
import { RotateCcw, SearchX } from 'lucide-react'
import { destinations } from '../data/destinations'
import { travelThemes } from '../data/vocabulary'
import { DestinationCard } from '../components/Cards'
import { EmptyState, PageHeader } from '../components/ui'
import { useDocumentTitle } from '../lib/nav'

const countries = Array.from(new Set(destinations.map((d) => d.country)))

/** P2 浏览目的地：筛选条件写在网址参数里，从详情页返回时保留 */
export default function Destinations() {
  useDocumentTitle('浏览目的地')
  const [params, setParams] = useSearchParams()
  const country = params.get('country') ?? ''
  const theme = params.get('theme') ?? ''
  const update = (k: string, v: string) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    setParams(next, { replace: true })
  }
  const matchCountry = (c: string) => (d: (typeof destinations)[number]) => !c || d.country === c
  const matchTheme = (t: string) => (d: (typeof destinations)[number]) => !t || d.themes.some((x) => x.theme === t)
  const list = destinations.filter(matchCountry(country)).filter(matchTheme(theme))

  return (
    <div className="container-page">
      <PageHeader title="浏览目的地" lead="按国家/地区和旅行主题筛选已收录的城市目的地。卡片上的旅行主题都能在详情页找到对应素材。" />

      {/* P2-B1 目的地筛选栏 */}
      <section data-block="P2-B1" aria-label="筛选" className="card p-4 md:p-5">
        <div className="grid gap-4 md:grid-cols-[110px_1fr] md:items-center md:gap-y-3">
          <h2 id="f-country" className="text-[14px] font-semibold">
            国家/地区
          </h2>
          <div role="group" aria-labelledby="f-country" className="flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={!country} onClick={() => update('country', '')}>
              全部
            </button>
            {countries.map((c) => (
              <button key={c} type="button" className="chip" aria-pressed={country === c} onClick={() => update('country', country === c ? '' : c)}>
                {c}
                <span className="chip-count">{destinations.filter(matchCountry(c)).filter(matchTheme(theme)).length}</span>
              </button>
            ))}
          </div>
          <h2 id="f-theme" className="text-[14px] font-semibold">
            旅行主题
          </h2>
          <div role="group" aria-labelledby="f-theme" className="flex flex-wrap gap-2">
            <button type="button" className="chip" aria-pressed={!theme} onClick={() => update('theme', '')}>
              全部
            </button>
            {travelThemes.map((t) => {
              const n = destinations.filter(matchCountry(country)).filter(matchTheme(t)).length
              return (
                <button key={t} type="button" className="chip" aria-pressed={theme === t} disabled={!n && theme !== t} onClick={() => update('theme', theme === t ? '' : t)}>
                  {t}
                  <span className="chip-count">{n}</span>
                </button>
              )
            })}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
          <p className="text-[14px] text-ink-2" aria-live="polite">
            共 <strong className="text-ink tabular-nums">{list.length}</strong> / {destinations.length} 个目的地
          </p>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setParams({}, { replace: true })} disabled={!country && !theme}>
            <RotateCcw size={15} aria-hidden="true" />
            重置筛选
          </button>
        </div>
      </section>

      {/* P2-B2 目的地图文卡片网格区（三列） */}
      <section data-block="P2-B2" aria-label="目的地列表" className="mt-6">
        {list.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d) => (
              <li key={d.slug}>
                <DestinationCard d={d} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={<SearchX size={22} aria-hidden="true" />} title="没有符合当前筛选的目的地" actions={<button type="button" className="btn btn-secondary" onClick={() => setParams({}, { replace: true })}>重置筛选</button>}>
            可以放宽国家/地区或旅行主题。
          </EmptyState>
        )}
      </section>
    </div>
  )
}
