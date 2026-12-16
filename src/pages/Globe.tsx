import { Suspense, lazy, useMemo, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, X } from 'lucide-react'
import { continents, destinationBySlug, destinations } from '../data/destinations'
import { attractionBySlug, attractions } from '../data/attractions'
import { genCities } from '../data/generated'
import { photos } from '../data/photos'
import { travelThemes } from '../data/vocabulary'
import type { Destination } from '../data/types'
import { Photo } from '../components/Photo'
import { MonthStrip, costText } from '../components/CityFacts'
import { hasWebGL2, useMediaQuery, useReducedMotion } from '../lib/geo'
import { useDocumentTitle, useFromState, usePageQuery } from '../lib/nav'
import type { BodyId, GlobeCountry } from '../three/globe/GlobeScene'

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
          ? 'glass fixed inset-x-0 bottom-0 z-30 max-h-[66svh] overflow-y-auto overscroll-contain rounded-b-none bg-white/95 px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))]'
          : 'glass absolute top-6 right-6 bottom-6 z-10 flex w-[380px] flex-col overflow-hidden'
      }
      style={{ animation: `${mobile ? 'sheet-in' : 'drawer-in'} 260ms var(--ease-enter)` }}
    >
      {mobile && <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-ink/20" aria-hidden="true" />}
      <div className={mobile ? '' : 'flex-1 overflow-y-auto overscroll-contain p-6'}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="t-label">国家/地区</p>
            <h2 className="font-display mt-2 text-[34px] leading-none text-ink">{cities[0]?.country ?? c.zh}</h2>
            <p className="t-en mt-1.5 text-[18px]">{c.en}</p>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="关闭国家面板">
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
                        {d.coverPhotoId && photos[d.coverPhotoId] ? <Photo photo={photos[d.coverPhotoId]} className="size-11 shrink-0 rounded-sm" sizes="44px" /> : <span className="size-11 shrink-0 rounded-sm bg-paper-2" aria-hidden="true" />}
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

/** 面板 / 底部抽屉：城市要点（简介、适宜月份、参考费用、照片、景点），链接 P2.1 / P3.1 */
function CityPanel({ d, onClose, onCity, mobile }: { d: Destination; onClose: () => void; onCity: (slug: string) => void; mobile: boolean }) {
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
          ? 'glass fixed inset-x-0 bottom-0 z-30 flex max-h-[61svh] flex-col overflow-hidden rounded-b-none bg-white/95 pt-3'
          : 'glass absolute top-6 right-6 bottom-6 z-10 flex w-[380px] flex-col overflow-hidden'
      }
      style={{ animation: `${mobile ? 'sheet-in' : 'drawer-in'} 260ms var(--ease-enter)` }}
    >
      {mobile && <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-ink/20" aria-hidden="true" />}
      <button type="button" onClick={onClose} className="icon-btn absolute top-3 right-3 z-10 bg-white/95 text-ink shadow-sm" aria-label="关闭城市面板">
        <X size={18} aria-hidden="true" />
      </button>
      <div key={d.slug} className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${mobile ? 'px-5 pb-4' : 'p-6'}`}>
        {!mobile && cover && <Photo photo={cover} className="-mx-6 -mt-6 mb-5 aspect-[16/9]" sizes="380px" eager />}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="t-label">
              {d.country} · {d.continent}
            </p>
            <h2 className="font-display mt-1 text-[28px] leading-tight text-ink nav:text-[34px]">
              {d.name}{d.latin && <span className="t-en ml-2 inline-block text-base nav:text-lg">{d.latin}</span>}
            </h2>
          </div>
        </div>
        {mobile && cover && <Photo photo={cover} className="mt-3 h-[min(36vw,15svh)] rounded-md" sizes="100vw" eager />}
        {d.summary && <p className="mt-4 text-[15px] leading-relaxed text-ink-2">{d.summary}</p>}

        <dl className="mt-4 grid grid-cols-2 gap-x-5 border-t border-line pt-3">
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
                      <Photo photo={photos[a.photoId]} className="size-11 shrink-0 rounded-sm" sizes="44px" />
                    ) : (
                      <span className="size-11 shrink-0 rounded-sm bg-paper-2" aria-hidden="true" />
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
      <div className="shrink-0 border-t border-line bg-surface p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        <Link to={`/destinations/${d.slug}`} state={from} className="btn btn-primary w-full">
          查看目的地详情 <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  )
}

/** P8 地球仪（按地图浏览，与 P2 浏览目的地、P3 浏览景点并列的浏览方式） */
export default function Globe() {
  useDocumentTitle('地球仪')
  const { params, update } = usePageQuery()
  const from = useFromState()
  const mobile = useMediaQuery('(width < 59rem)')
  const reduced = useReducedMotion()
  const [gl] = useState(hasWebGL2)

  const continent = params.get('continent') ?? ''
  const theme = params.get('theme') ?? ''
  const selected = params.get('city')
  const countryParam = params.get('country')
  const setParam = (k: string, v: string | null) => update({ [k]: v })
  // 聚焦的背景天体（月球、行星、太阳）；不写入地址，刷新后回到地球
  const [body, setBody] = useState<BodyId | null>(null)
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
  const pickCity = (slug: string | null) => {
    setBody(null)
    update({ city: slug, country: null })
  }
  const selCountry = !selected && countryParam ? countries.find((c) => c.a3 === countryParam) ?? null : null
  const match = (d: Destination) => (!continent || d.continent === continent) && (!theme || d.themes.some((t) => t.theme === theme))
  const shown = destinations.filter(match)
  const cities = useMemo(
    () => destinations.filter((d) => d.coord).map((d) => ({ slug: d.slug, name: d.name, lat: d.coord!.lat, lon: d.coord!.lon, visible: match(d) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [continent, theme],
  )
  const sel = selected ? destinationBySlug[selected] : null
  const panelOpen = !!(sel || selCountry)
  useEffect(() => {
    if (mobile && panelOpen) window.scrollTo(0, 0)
  }, [mobile, panelOpen])
  useEffect(() => {
    if (!panelOpen && !body) return
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return
      // 先从天体回到地球，再关面板
      if (body) setBody(null)
      else pickCity(null)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [panelOpen, body, pickCity])
  useEffect(() => {
    if (sel && !match(sel)) setParam('city', null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [continent, theme])

  const filters = (
    <div className="grid grid-cols-2 gap-2">
      <select className="field text-sm" aria-label="按大洲筛选" value={continent} onChange={(e) => setParam('continent', e.target.value)}>
        <option value="">全部大洲</option>
        {continents.map((c) => <option key={c}>{c}</option>)}
      </select>
      <select className="field text-sm" aria-label="按旅行主题筛选" value={theme} onChange={(e) => setParam('theme', e.target.value)}>
        <option value="">全部主题</option>
        {travelThemes.map((t) => <option key={t}>{t}</option>)}
      </select>
    </div>
  )

  // ?poster=1：只渲染地球（截取首页静态图用）
  if (params.get('poster') === '1')
    return (
      <div className="fixed inset-0 z-50 bg-[#0f2236]">
        {gl && (
          <Suspense fallback={null}>
            <GlobeScene cities={cities} selected={null} onSelect={() => {}} reducedMotion hi shift={0} initialLon={60} />
          </Suspense>
        )}
      </div>
    )

  return (
    <>
      {/* P8-B1 地球仪与筛选 */}
      <section data-block="P8-B1" aria-labelledby="globe-h" className={`dark-section relative flex flex-col justify-center overflow-hidden bg-[#02050c] text-white ${gl ? 'nav:h-[clamp(510px,calc(100svh-var(--header-height)),62vw)]' : 'py-10'}`}>
        <div
          inert={!mobile && !!body}
          className={`container-page pointer-events-none relative z-10 pt-6 transition-opacity duration-500 nav:pt-0 ${gl && panelOpen && !body ? 'sr-only' : ''} ${body ? 'nav:opacity-0' : ''}`}
        >
          <div className="max-w-md nav:max-w-[32%]">
            <h1 id="globe-h" className="t-h1 enter">探索地球仪</h1>
            <p hidden={gl && panelOpen} className="enter-2 mt-3 text-[15px] text-white/80">
              {gl ? '拖动旋转，滚轮或双指缩放。点选国家查看收录的城市和景点，点选城市查看旅行资料；点背景里的月球和行星，可以飞过去看一眼。' : '当前浏览器无法显示地球仪，可以筛选下方的城市列表。'}
            </p>
            <div hidden={gl && panelOpen} className="pointer-events-auto mt-5">{filters}</div>
            <div hidden={gl && panelOpen} className="mt-2 flex items-center justify-between gap-2">
              <p className="meta !text-white/65" aria-live="polite">显示 <span className="num text-white">{shown.length}</span> / {destinations.length} 座城市</p>
              <a href="#globe-list" className="link-arrow pointer-events-auto !text-[#9fe0c8]">城市列表 <ArrowDown size={15} aria-hidden="true" /></a>
            </div>
          </div>
        </div>

        {gl && (
          <div className={`relative nav:absolute nav:inset-0 nav:h-full ${panelOpen && !body ? 'h-[calc(100svh-var(--header-height))] pb-[60svh] nav:pb-0' : 'h-[min(96vw,60svh)]'}`}>
            <Suspense fallback={<div className="grid h-full place-items-center text-white/60">正在加载地球仪…</div>}>
              <GlobeScene
                cities={cities}
                selected={selected}
                onSelect={pickCity}
                countries={countries}
                country={highlight}
                onCountry={(a3) => update({ city: null, country: a3 })}
                reducedMotion={reduced}
                hi={!mobile}
                shift={mobile ? 0 : panelOpen ? -0.16 : 0.17}
                body={body}
                onBody={setBody}
              />
            </Suspense>
            {/* 贴图署名（完整来源见关于页 #media 与 credits.txt） */}
            <a
              href="/textures/solar/credits.txt"
              target="_blank"
              rel="noreferrer"
              className={`absolute right-3 bottom-1 z-10 text-[11px] leading-8 text-white/40 hover:text-white/75 ${panelOpen && !body ? 'hidden' : ''} ${body ? 'max-nav:hidden' : ''}`}
            >
              贴图 Solar System Scope · CC BY 4.0 / NASA
            </a>
          </div>
        )}

        {!body && sel && <CityPanel d={sel} mobile={mobile} onClose={() => pickCity(null)} onCity={pickCity} />}
        {!body && selCountry && <CountryPanel c={selCountry} mobile={mobile} onClose={() => setParam('country', null)} onCity={pickCity} />}
      </section>

      {/* P8-B2 城市列表（按大洲；WebGL 不可用时即为主要浏览方式） */}
      <section data-block="P8-B2" aria-labelledby="globe-list" className="container-page py-10 md:py-16">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <h2 id="globe-list" className="t-h2">
              城市列表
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
                          <button type="button" className="ml-1 inline-flex min-h-11 min-w-10 items-center justify-center rounded-sm text-[13px] text-brand hover:bg-mint" onClick={() => { pickCity(d.slug); window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) }} aria-label={`在地球仪上定位${d.name}`}>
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
