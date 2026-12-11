import { Suspense, lazy, useMemo, useRef, useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Box, X } from 'lucide-react'
import { continents, destinationBySlug, destinations } from '../data/destinations'
import { attractionBySlug, attractions } from '../data/attractions'
import { genCities } from '../data/generated'
import { photos } from '../data/photos'
import { travelThemes } from '../data/vocabulary'
import type { Destination } from '../data/types'
import { Photo } from '../components/Photo'
import { MonthStrip, costText } from '../components/CityFacts'
import { hasWebGL, useIsMobile, useReducedMotion } from '../lib/geo'
import { useDocumentTitle, useFromState } from '../lib/nav'
import type { GlobeCountry, GlobeHandle } from '../three/globe/GlobeScene'

const GlobeScene = lazy(() => import('../three/globe/GlobeScene'))

// 城市 → 国家代码（ISO 3166-1 alpha-3，来自 Wikidata；与 Natural Earth 的 ADM0_A3 对应）
const iso3BySlug: Record<string, string> = Object.fromEntries(genCities.filter((c) => c.country?.iso3).map((c) => [c.slug, c.country!.iso3!]))
function countryContent(a3: string) {
  const cities = destinations.filter((d) => iso3BySlug[d.slug] === a3)
  const names = new Set(cities.map((d) => d.country))
  const slugs = new Set(cities.map((d) => d.slug))
  const sights = attractions.filter((a) => (a.destination && slugs.has(a.destination)) || names.has(a.country))
  return { cities, sights }
}

/** 国家面板：点击地球上的国家后列出本站收录的城市与景点；未收录时明确说明 */
function CountryPanel({ c, onClose, onCity, mobile }: { c: GlobeCountry; onClose: () => void; onCity: (slug: string) => void; mobile: boolean }) {
  const from = useFromState()
  const { cities, sights } = countryContent(c.a3)
  return (
    <aside
      aria-label={`${c.zh}的目的地`}
      className={
        mobile
          ? 'glass fixed inset-x-0 bottom-0 z-30 max-h-[66svh] overflow-y-auto rounded-b-none px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))]'
          : 'glass absolute top-6 right-6 bottom-6 z-10 flex w-[380px] flex-col overflow-hidden'
      }
      style={{ animation: `${mobile ? 'sheet-in' : 'drawer-in'} 260ms var(--ease-enter)` }}
    >
      {mobile && <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-ink/20" aria-hidden="true" />}
      <div className={mobile ? '' : 'flex-1 overflow-y-auto p-6'}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="t-label">Country · 国家/地区</p>
            <h2 className="font-display mt-2 text-[34px] leading-none text-ink">{cities[0]?.country ?? c.zh}</h2>
            <p className="t-en mt-1.5 text-[18px]">{c.en}</p>
          </div>
          <button type="button" onClick={onClose} className="btn btn-quiet size-10 shrink-0 !p-0" aria-label="关闭国家面板">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {cities.length === 0 ? (
          <p className="t-body mt-6 border-t border-line pt-5">本站暂未收录该国家的目的地。</p>
        ) : (
          <>
            <div className="mt-5 border-t border-line pt-4">
              <p className="t-meta mb-2">收录城市 {cities.length} 个 · 点一下在地球上定位</p>
              <ul className="divide-y divide-line">
                {cities.map((d) => (
                  <li key={d.slug}>
                    <button type="button" onClick={() => onCity(d.slug)} className="tile-link group flex w-full items-center gap-3 py-2.5 text-left">
                      {d.coverPhotoId && photos[d.coverPhotoId] ? <Photo photo={photos[d.coverPhotoId]} className="size-11 shrink-0 rounded-[2px]" sizes="44px" /> : <span className="size-11 shrink-0 rounded-[2px] bg-paper-2" aria-hidden="true" />}
                      <span className="min-w-0 flex-1">
                        <span className="tile-title block text-[16px] font-bold text-ink">{d.name}</span>
                        <span className="t-meta block">{d.attractions.length} 处景点{d.cost ? ` · ¥${costText(d.cost)}/人/天（估算）` : ''}</span>
                      </span>
                      <ArrowRight size={15} aria-hidden="true" className="text-ink-3" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {sights.length > 0 && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="t-meta mb-2">景点 {sights.length} 处</p>
                <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {sights.map((a) => (
                    <li key={a.slug}>
                      <Link to={`/attractions/${a.slug}`} state={from} className="text-[15px] underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                        {a.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  )
}

/** 面板 / 底部抽屉：城市要点（简介、适宜月份、参考费用、照片、景点），链接 P2.1 / P3.1 / P2.2 */
function CityPanel({ d, onClose, onDive, onCity, mobile }: { d: Destination; onClose: () => void; onDive: () => void; onCity: (slug: string) => void; mobile: boolean }) {
  const from = useFromState()
  const peers = iso3BySlug[d.slug] ? countryContent(iso3BySlug[d.slug]).cities.filter((x) => x.slug !== d.slug) : []
  const cover = d.coverPhotoId ? photos[d.coverPhotoId] : null
  const sights = d.attractions.map((s) => attractionBySlug[s]).filter(Boolean)
  const cost = costText(d.cost)
  return (
    <aside
      aria-label={`${d.name}要点`}
      className={
        mobile
          ? 'glass fixed inset-x-0 bottom-0 z-30 max-h-[72svh] overflow-y-auto rounded-b-none px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))]'
          : 'glass absolute top-6 right-6 bottom-6 z-10 flex w-[380px] flex-col overflow-hidden'
      }
      style={{ animation: `${mobile ? 'sheet-in' : 'drawer-in'} 260ms var(--ease-enter)` }}
    >
      {mobile && <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-ink/20" aria-hidden="true" />}
      {!mobile && cover && <Photo photo={cover} className="aspect-[16/9] shrink-0" sizes="380px" eager />}
      <div className={mobile ? '' : 'flex-1 overflow-y-auto p-6'}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="t-label">
              {d.country} · {d.continent}
            </p>
            <h2 className="font-display mt-2 text-[34px] leading-none text-ink">{d.name}</h2>
            {d.latin && <p className="t-en mt-1.5 text-[18px]">{d.latin}</p>}
          </div>
          <button type="button" onClick={onClose} className="btn btn-quiet size-10 shrink-0 !p-0" aria-label="关闭城市面板">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {mobile && cover && <Photo photo={cover} className="mt-4 aspect-[16/9] rounded-[2px]" sizes="100vw" eager />}
        {d.summary && <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{d.summary}</p>}

        <dl className="mt-5 grid grid-cols-2 gap-x-5 border-t border-line pt-4">
          <div>
            <dt className="t-meta">参考费用（估算）</dt>
            <dd className="mt-1">
              {cost ? (
                <>
                  <span className="num text-[22px]">¥{cost}</span>
                  <span className="block text-[12px] text-ink-3">每人每天 · World Bank 价格水平</span>
                </>
              ) : (
                <span className="text-[14px] text-ink-3">未收录</span>
              )}
            </dd>
          </div>
          <div>
            <dt className="t-meta">收录景点</dt>
            <dd className="mt-1">
              <span className="num text-[22px]">{sights.length}</span>
              <span className="ml-1 text-[14px]">处</span>
            </dd>
          </div>
        </dl>
        <div className="mt-4 border-t border-line pt-4">
          <p className="mb-2 text-[13px] text-ink-3">适宜月份{d.suitableMonths?.derived ? '（依据 2015–2024 气候数据推导）' : ''}</p>
          {d.suitableMonths ? <MonthStrip months={d.suitableMonths.months} /> : <p className="text-[14px] text-ink-3">未收录</p>}
        </div>
        {sights.length > 0 && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="mb-2 text-[13px] text-ink-3">景点</p>
            <ul className="divide-y divide-line">
              {sights.slice(0, 6).map((a) => (
                <li key={a.slug}>
                  <Link to={`/attractions/${a.slug}`} state={from} className="tile-link group flex items-center gap-3 py-2">
                    {a.photoId && photos[a.photoId] ? (
                      <Photo photo={photos[a.photoId]} className="size-11 shrink-0 rounded-[2px]" sizes="44px" />
                    ) : (
                      <span className="size-11 shrink-0 rounded-[2px] bg-paper-2" aria-hidden="true" />
                    )}
                    <span className="tile-title min-w-0 flex-1 truncate text-[15px]">{a.name}</span>
                    <ArrowRight size={15} aria-hidden="true" className="text-ink-3" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {peers.length > 0 && (
          <div className="mt-4 border-t border-line pt-4">
            <p className="t-meta mb-2">同在{d.country}</p>
            <ul className="flex flex-wrap gap-2">
              {peers.map((x) => (
                <li key={x.slug}>
                  <button type="button" className="chip" onClick={() => onCity(x.slug)}>
                    {x.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className={`flex gap-2 ${mobile ? 'mt-5' : 'border-t border-line p-4'}`}>
        <button type="button" onClick={onDive} className="btn btn-primary flex-1">
          <Box size={16} aria-hidden="true" />
          进入 3D 沙盘
        </button>
        <Link to={`/destinations/${d.slug}`} state={from} className="btn btn-secondary flex-1">
          目的地详情
        </Link>
      </div>
    </aside>
  )
}

/** P8 地球仪（按地图浏览，与 P2 浏览目的地、P3 浏览景点并列的浏览方式） */
export default function Globe() {
  useDocumentTitle('地球仪')
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const from = useFromState()
  const mobile = useIsMobile()
  const reduced = useReducedMotion()
  const [gl] = useState(() => hasWebGL())
  const handle = useRef<GlobeHandle | null>(null)
  const [diving, setDiving] = useState(false)

  const continent = params.get('continent') ?? ''
  const theme = params.get('theme') ?? ''
  const selected = params.get('city')
  const countryParam = params.get('country')
  const setParams2 = (kv: Record<string, string | null>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(kv)) {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    setParams(p, { replace: true })
  }
  const setParam = (k: string, v: string | null) => setParams2({ [k]: v })
  // 国家多边形（Natural Earth 1:110m，约 160 KB）只在地球仪页面加载
  const [countries, setCountries] = useState<GlobeCountry[]>([])
  useEffect(() => {
    let alive = true
    fetch('/maps/countries-110m.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => alive && setCountries(j))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  // 选中城市时高亮其所属国家；只选国家时显示国家面板
  const highlight = selected ? iso3BySlug[selected] ?? null : countryParam
  const pickCity = (slug: string | null) => setParams2({ city: slug, country: null })
  const selCountry = !selected && countryParam ? countries.find((c) => c.a3 === countryParam) ?? null : null
  const match = (d: Destination) => (!continent || d.continent === continent) && (!theme || d.themes.some((t) => t.theme === theme))
  const shown = destinations.filter(match)
  const cities = useMemo(
    () => destinations.filter((d) => d.coord).map((d) => ({ slug: d.slug, name: d.name, lat: d.coord!.lat, lon: d.coord!.lon, visible: match(d) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [continent, theme],
  )
  const sel = selected ? destinationBySlug[selected] : null
  useEffect(() => {
    if (sel && !match(sel)) setParam('city', null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [continent, theme])

  const dive = (slug: string) => {
    const go = () => navigate(`/destinations/${slug}/diorama`, { state: { ...from, fromGlobe: true } })
    if (!handle.current || reduced) return go()
    setDiving(true)
    handle.current.diveTo(slug, go)
  }

  const filters = (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="按大洲筛选" className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
        <button type="button" className={`chip shrink-0 ${!continent ? '' : 'bg-surface/70'}`} aria-pressed={!continent} onClick={() => setParam('continent', null)}>
          全部大洲
        </button>
        {continents.map((c) => (
          <button key={c} type="button" className={`chip shrink-0 ${continent === c ? '' : 'bg-surface/70'}`} aria-pressed={continent === c} onClick={() => setParam('continent', continent === c ? null : c)}>
            {c}
          </button>
        ))}
      </div>
      <div role="group" aria-label="按旅行主题筛选" className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1">
        {travelThemes.map((t) => (
          <button key={t} type="button" className={`chip shrink-0 ${theme === t ? '' : 'bg-surface/70'}`} aria-pressed={theme === t} onClick={() => setParam('theme', theme === t ? null : t)}>
            {t}
          </button>
        ))}
      </div>
    </div>
  )

  // ?poster=1：只渲染地球（截取首页静态图用）
  if (params.get('poster') === '1')
    return (
      <div className="fixed inset-0 z-50 bg-[#0f2236]">
        {gl && (
          <Suspense fallback={null}>
            <GlobeScene cities={cities} selected={null} onSelect={() => {}} handleRef={handle} reducedMotion hi shift={0} initialLon={60} />
          </Suspense>
        )}
      </div>
    )

  return (
    <>
      {/* P8-B1 地球仪与筛选 */}
      <section data-block="P8-B1" aria-labelledby="globe-h" className="relative h-[calc(100svh-64px)] min-h-[560px] overflow-hidden bg-[radial-gradient(ellipse_at_50%_55%,#fbfaf6_0%,#f4f1ea_55%,#ebe6db_100%)]">
        <div className="container-page pointer-events-none relative z-10 pt-8 md:pt-10">
          <p className="t-label enter">P8 · The globe · 按地图浏览</p>
          <h1 id="globe-h" className="t-h1 enter-2 mt-4 max-w-[12em]">
            在地球仪上找城市
            <span className="t-en mt-2 block text-[0.45em]">Find a city on the globe</span>
          </h1>
          <p className="t-body enter-3 mt-4 max-w-[30em]">
            {destinations.length} 个城市目的地。任意方向拖动旋转（可绕到两极），滚轮或双指缩放；点国家看该国收录的城市与景点，点圆点看城市要点并进入 3D 沙盘。
          </p>
          <div className="enter-4 pointer-events-auto mt-5 max-w-[640px]">{filters}</div>
          <p className="meta mt-3" aria-live="polite">
            显示 <span className="num text-ink">{shown.length}</span> / {destinations.length} 个城市
          </p>
        </div>

        <div className="absolute inset-0">
          {gl ? (
            <Suspense fallback={<div className="grid h-full place-items-center text-ink-3">正在加载地球仪…</div>}>
              <GlobeScene cities={cities} selected={selected} onSelect={pickCity} countries={countries} country={highlight} onCountry={(a3) => setParams2({ city: null, country: a3 })} handleRef={handle} reducedMotion={reduced} hi={!mobile} shift={mobile ? 0 : sel || selCountry ? 0.07 : 0.17} />
            </Suspense>
          ) : (
            <div className="grid h-full place-items-end pb-10">
              <p className="container-page text-[15px] text-ink-2">当前浏览器不支持 WebGL，无法显示 3D 地球仪。下面是全部城市的列表，按大洲排列。</p>
            </div>
          )}
        </div>

        {sel && <CityPanel d={sel} mobile={mobile} onClose={() => pickCity(null)} onDive={() => dive(sel.slug)} onCity={pickCity} />}
        {selCountry && <CountryPanel c={selCountry} mobile={mobile} onClose={() => setParam('country', null)} onCity={pickCity} />}
        {diving && <div className="pointer-events-none absolute inset-0 z-20 bg-page" style={{ animation: 'fade-in 900ms 300ms var(--ease-enter) both' }} aria-hidden="true" />}
      </section>

      {/* P8-B2 城市列表（按大洲；WebGL 不可用时即为主要浏览方式） */}
      <section data-block="P8-B2" aria-labelledby="globe-list" className="container-page py-20 md:py-28">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="t-label">City index</p>
            <h2 id="globe-list" className="t-h2 mt-3">
              按大洲列出的城市
            </h2>
            <p className="mt-3 text-[15px] text-ink-2">与地球仪使用同一组筛选条件。点城市名打开目的地详情。</p>
          </div>
          <div className="md:col-span-8">
            {continents.map((c) => {
              const list = shown.filter((d) => d.continent === c)
              if (!list.length) return null
              return (
                <div key={c} className="grid gap-2 border-t border-line-strong py-5 sm:grid-cols-[120px_1fr]">
                  <h3 className="t-label pt-1">{c}</h3>
                  <ul className="flex flex-wrap gap-x-5 gap-y-2">
                    {list.map((d) => (
                      <li key={d.slug}>
                        <Link to={`/destinations/${d.slug}`} state={from} className="text-[16px] underline decoration-line-strong underline-offset-4 hover:decoration-ink">
                          {d.name}
                        </Link>
                        {gl && d.coord && (
                          <button type="button" className="ml-1.5 text-[13px] text-ink-3 hover:text-brand" onClick={() => { setParam('city', d.slug); window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) }} aria-label={`在地球仪上定位${d.name}`}>
                            定位
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
            {!shown.length && <p className="border-t border-line-strong py-5 text-ink-2">没有同时符合大洲与主题条件的城市，换一个条件试试。</p>}
          </div>
        </div>
      </section>
    </>
  )
}
