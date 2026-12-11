import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ArrowRight, BedDouble, Box, Globe2, Landmark as LandmarkIcon, Minus, Plane, Plus, RotateCcw, TrainFront } from 'lucide-react'
import { destinationBySlug } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import { photos } from '../data/photos'
import type { Destination } from '../data/types'
import { Photo } from '../components/Photo'
import { ClimateChart, MonthStrip, costText } from '../components/CityFacts'
import { CompareButton, FavoriteButton } from '../components/Actions'
import { cityGeo, hasWebGL, miniMapXY, MAP_H, MAP_W, useIsMobile, useReducedMotion, zoneLabel } from '../lib/geo'
import { usePractical } from '../lib/practical'
import { useDocumentTitle, useFromState } from '../lib/nav'
import { lodgingTiers } from '../lib/recommend'
import NotFound from './NotFound'
import { sceneState, setZoom } from '../three/diorama/state'
import { LANDMARK_NAMES } from '../three/diorama/landmarkNames'

const DioramaScene = lazy(() => import('../three/diorama/DioramaScene'))

const PHASES = [
  { key: 'day', label: '白天', t: 0 },
  { key: 'dusk', label: '黄昏', t: 0.5 },
  { key: 'night', label: '夜晚', t: 1 },
]
const SKY = [
  { t: 0, top: [219, 228, 232], bottom: [244, 241, 234] },
  { t: 0.42, top: [234, 210, 189], bottom: [245, 225, 204] },
  { t: 0.72, top: [78, 90, 114], bottom: [133, 124, 116] },
  { t: 1, top: [13, 20, 32], bottom: [25, 33, 45] },
]
function sky(t: number) {
  let i = 0
  while (i < SKY.length - 2 && t > SKY[i + 1].t) i++
  const a = SKY[i], b = SKY[i + 1]
  const k = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)))
  const mix = (x: number[], y: number[]) => `rgb(${x.map((v, j) => Math.round(v + (y[j] - v) * k)).join(' ')})`
  return { top: mix(a.top, b.top), bottom: mix(a.bottom, b.bottom) }
}

function Panel({ dark, className = '', children, label }: { dark: boolean; className?: string; children: ReactNode; label?: string }) {
  return (
    <section aria-label={label} className={`${dark ? 'glass-dark' : 'glass'} pointer-events-auto transition-colors duration-500 ${className}`}>
      {children}
    </section>
  )
}

function MiniMap({ d, dark }: { d: Destination; dark: boolean }) {
  if (!d.coord) return null
  const sights = d.attractions.map((s) => attractionBySlug[s]).filter((a) => a?.coord)
  const [cx, cy] = miniMapXY(d.coord, d.coord)
  return (
    <div>
      <div className="relative overflow-hidden rounded-[3px]" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
        <img src={`/maps/${d.slug}.webp`} alt={`${d.name}及周边地区地图（Natural Earth）`} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
        <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
          {sights.map((a) => {
            const [x, y] = miniMapXY(d.coord!, a.coord!)
            return <circle key={a.slug} cx={x} cy={y} r={4} fill="#0F6A52" stroke="#fbfaf6" strokeWidth={1.5} />
          })}
          <circle cx={cx} cy={cy} r={16} fill="none" stroke="#F28524" strokeWidth={1.5} opacity={0.6} />
          <circle cx={cx} cy={cy} r={6.5} fill="#F28524" stroke="#fff" strokeWidth={2} />
        </svg>
      </div>
      <p className={`mt-2 text-[12px] ${dark ? 'text-white/55' : 'text-ink-3'}`}>
        橙点为城市中心，绿点为收录景点（{d.coord.lat.toFixed(2)}°, {d.coord.lon.toFixed(2)}°）。底图 Natural Earth。
      </p>
    </div>
  )
}

/** P2.2 城市 3D 沙盘（P2.1 目的地的沉浸式视图） */
export default function Diorama() {
  const { slug = '' } = useParams()
  const d = destinationBySlug[slug]
  const loc = useLocation()
  const from = useFromState()
  useDocumentTitle(d ? `${d.name} 3D 沙盘` : '未找到目的地', d ? `${d.name} 3D 沙盘` : undefined)
  const mobile = useIsMobile()
  const reduced = useReducedMotion()
  const params = new URLSearchParams(loc.search)
  const poster = params.get('poster') === '1'
  const [force3d, setForce3d] = useState(false)
  const [gl] = useState(() => hasWebGL())
  const use3d = gl && (!reduced || force3d || poster)
  const [t, setT] = useState(0)
  const wrap = useRef<HTMLDivElement>(null)
  const { practical } = usePractical(d?.slug, d?.practical ?? null)
  const fromGlobe = !!(loc.state as { fromGlobe?: boolean } | null)?.fromGlobe

  // 滚动 → 时段
  useEffect(() => {
    const fixed = params.get('t')
    if (fixed !== null) {
      sceneState.t = Number(fixed)
      setT(Number(fixed))
      return
    }
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight
        const v = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
        sceneState.t = v
        setT((old) => (Math.abs(old - v) > 0.01 ? v : old))
      })
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug])
  useEffect(() => {
    sceneState.zoom = 1
  }, [slug])

  // 缩放：ctrl+滚轮（触控板捏合）、双指捏合、键盘 + −
  useEffect(() => {
    const el = wrap.current
    if (!el || !use3d) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return
      e.preventDefault()
      setZoom(sceneState.zoom * Math.exp(e.deltaY * 0.01))
    }
    const pts = new Map<number, { x: number; y: number }>()
    let startDist = 0
    let startZoom = 1
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2) {
        const [a, b] = [...pts.values()]
        startDist = Math.hypot(a.x - b.x, a.y - b.y)
        startZoom = sceneState.zoom
      }
    }
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pts.size === 2 && startDist > 0) {
        const [a, b] = [...pts.values()]
        setZoom(startZoom * (startDist / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))))
      }
    }
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId)
      if (pts.size < 2) startDist = 0
    }
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea')) return
      if (e.key === '+' || e.key === '=') setZoom(sceneState.zoom * 0.88)
      if (e.key === '-' || e.key === '_') setZoom(sceneState.zoom / 0.88)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', key)
    }
  }, [use3d])

  const info = useMemo(
    () => (d ? { slug: d.slug, name: d.name, nameEn: d.latin || d.slug, continent: d.continent, country: d.country, population: d.population?.value ?? null, geo: cityGeo(d.slug) } : null),
    [d],
  )
  if (!d || !info) return <NotFound what="目的地" />

  const dark = t > 0.62
  const s = sky(t)
  const sights = d.attractions.map((x) => attractionBySlug[x]).filter(Boolean)
  const cover = d.coverPhotoId ? photos[d.coverPhotoId] : null
  const cost = costText(d.cost)
  const lodging = practical?.lodging
  const tiers = lodgingTiers({ ...d, practical })
  const geo = cityGeo(d.slug)
  const landmarks = LANDMARK_NAMES[d.slug]
  const sub = dark ? 'text-white/60' : 'text-ink-3'
  const body = dark ? 'text-white/85' : 'text-ink-2'
  const phase = t < 0.33 ? 0 : t < 0.7 ? 1 : 2
  const jump = (p: number) => {
    const max = document.documentElement.scrollHeight - window.innerHeight
    window.scrollTo({ top: max * PHASES[p].t, behavior: reduced ? 'auto' : 'smooth' })
  }
  const btn = dark ? 'btn btn-ghost-light' : 'btn btn-secondary bg-white/40'

  const sightsPanel = sights.length > 0 && (
    <Panel dark={dark} label="景点" className="p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold">景点<span className={`t-label ml-2 ${dark ? '!text-white/50' : ''}`}>Sights</span></h2>
        <Link to={`/destinations/${d.slug}#attractions`} state={from} className={`text-[13px] underline-offset-4 hover:underline ${sub}`}>
          全部 {sights.length} 处
        </Link>
      </div>
      <ul className={`mt-3 divide-y ${dark ? 'divide-white/10' : 'divide-ink/10'}`}>
        {sights.slice(0, mobile ? 6 : 4).map((a) => (
          <li key={a.slug}>
            <Link to={`/attractions/${a.slug}`} state={from} className="tile-link group flex items-center gap-3 py-2.5">
              {a.photoId && photos[a.photoId] ? <Photo photo={photos[a.photoId]} className="h-14 w-20 shrink-0 rounded-[3px]" sizes="80px" /> : <span className="h-14 w-20 shrink-0 rounded-[3px] bg-white/30" aria-hidden="true" />}
              <span className="min-w-0 flex-1">
                <span className="tile-title block truncate text-[15px]">{a.name}</span>
                <span className={`block truncate text-[12px] ${sub}`}>{a.landscapeTypes.slice(0, 2).join(' · ') || '景观类型未收录'}</span>
              </span>
              <ArrowRight size={15} aria-hidden="true" className={sub} />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
  const climatePanel = (
    <Panel dark={dark} label="气候参考" className="p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[17px] font-bold">气候参考<span className={`t-label ml-2 ${dark ? '!text-white/50' : ''}`}>Climate</span></h2>
        {geo?.zone && <span className={`text-[13px] ${sub}`}>{zoneLabel[geo.zone]}{geo.coastal ? ' · 海滨' : ''}{geo.highland ? ' · 高原' : ''}</span>}
      </div>
      {d.climate ? <div className="mt-3"><ClimateChart d={d} tone={dark ? 'light' : 'ink'} width={300} /></div> : <p className={`mt-2 text-[14px] ${sub}`}>气候数据未收录</p>}
      <div className="mt-3">
        <p className={`mb-1.5 text-[12px] ${sub}`}>适宜月份</p>
        {d.suitableMonths ? <MonthStrip months={d.suitableMonths.months} tone={dark ? 'light' : 'ink'} /> : <p className={`text-[14px] ${sub}`}>未收录</p>}
      </div>
      <p className={`mt-3 text-[12px] leading-relaxed ${sub}`}>Open-Meteo（ERA5）2015–2024 年月均值，依据规则推导适宜月份；不是实时天气。</p>
    </Panel>
  )
  const mapPanel = (
    <Panel dark={dark} label="位置" className="p-5">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold">位置<span className={`t-label ml-2 ${dark ? '!text-white/50' : ''}`}>Location</span></h2>
        <Link to={`/globe?city=${d.slug}`} className={`inline-flex items-center gap-1 text-[13px] underline-offset-4 hover:underline ${sub}`}>
          <Globe2 size={14} aria-hidden="true" />
          在地球仪上查看
        </Link>
      </div>
      <MiniMap d={d} dark={dark} />
    </Panel>
  )
  const costPanel = (
    <Panel dark={dark} label="参考费用" className="p-6">
      <p className={`text-[13px] ${sub}`}>参考费用 · 每人每天（估算）</p>
      {cost ? (
        <>
          <p className="num mt-1 text-[44px] leading-none">¥{cost}</p>
          <p className={`mt-2 text-[14px] ${body}`}>
            花费水平{d.cost!.level}。含{d.cost!.includes}；不含{d.cost!.excludes}。
          </p>
          <p className={`mt-2 text-[12px] leading-relaxed ${sub}`}>
            按 World Bank 价格水平比（{d.cost!.dataYear} 年）与本站公开公式估算，不是报价。
          </p>
        </>
      ) : (
        <p className="mt-1 text-[16px]">未收录</p>
      )}
      <div className={`mt-5 border-t pt-4 ${dark ? 'border-white/15' : 'border-ink/10'}`}>
        <p className={`text-[13px] ${sub}`}>住宿价格分档（每晚，Wikivoyage 原文价格中位数）</p>
        {tiers.length ? (
          <ul className="mt-2 grid grid-cols-3 gap-3">
            {tiers.map((x) => (
              <li key={x.label}>
                <span className={`block text-[12px] ${sub}`}>{x.label}</span>
                <span className="num text-[22px]">¥{x.price.toLocaleString('zh-CN')}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[14px]">未收录</p>
        )}
      </div>
    </Panel>
  )
  const airports = practical?.hubs.airports ?? []
  const stations = practical?.hubs.stations ?? []
  const modes = practical?.getIn?.modes ?? []
  const transportPanel = (
    <Panel dark={dark} label="抵达与交通" className="p-6">
      <h2 className="text-[17px] font-bold">抵达与交通<span className={`t-label ml-2 ${dark ? '!text-white/50' : ''}`}>Getting there</span></h2>
      <dl className="mt-3 space-y-3 text-[14px]">
        <div className="flex gap-3">
          <dt className={`flex w-16 shrink-0 items-center gap-1.5 ${sub}`}>
            <Plane size={14} aria-hidden="true" />
            机场
          </dt>
          <dd className={body}>{airports.length ? airports.slice(0, 3).map((a) => `${a.name}${a.iata ? `（${a.iata}）` : ''}`).join('、') : '未收录'}</dd>
        </div>
        <div className="flex gap-3">
          <dt className={`flex w-16 shrink-0 items-center gap-1.5 ${sub}`}>
            <TrainFront size={14} aria-hidden="true" />
            火车站
          </dt>
          <dd className={body}>{stations.length ? stations.slice(0, 3).map((a) => a.name).join('、') : '未收录'}</dd>
        </div>
        <div className="flex gap-3">
          <dt className={`w-16 shrink-0 ${sub}`}>抵达方式</dt>
          <dd className={body} lang={practical?.getIn?.lang === 'en' ? 'en' : undefined}>
            {modes.length ? modes.slice(0, 5).map((m) => m.title).join(' / ') : '未收录'}
          </dd>
        </div>
      </dl>
      <p className={`mt-3 text-[12px] ${sub}`}>机场、车站：Wikidata（CC0）；抵达方式：维基导游章节标题（CC BY-SA 4.0）。</p>
    </Panel>
  )
  const lodgingPanel = (
    <Panel dark={dark} label="住宿点" className="p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[17px] font-bold">住宿点<span className={`t-label ml-2 ${dark ? '!text-white/50' : ''}`}>Places to stay</span></h2>
        <span className={`text-[13px] ${sub}`}>{lodging ? `市中心 ${lodging.radiusM / 1000} 公里内 ${lodging.total} 个` : ''}</span>
      </div>
      {lodging && lodging.items.length ? (
        <ul className={`mt-3 divide-y text-[14px] ${dark ? 'divide-white/10' : 'divide-ink/10'}`}>
          {lodging.items.slice(0, 7).map((l) => (
            <li key={l.osm} className="flex items-baseline justify-between gap-3 py-2">
              <span className="min-w-0 truncate">{l.name}</span>
              <span className={`shrink-0 text-[12px] ${sub}`}>
                {l.type === 'hotel' ? '酒店' : l.type === 'hostel' ? '青年旅舍' : '民宿'}
                {l.stars ? ` · ${l.stars} 星` : ''}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[14px]">{lodging ? '正在加载…' : '未收录'}</p>
      )}
      <p className={`mt-3 text-[12px] ${sub}`}>© OpenStreetMap contributors（ODbL）。OSM 不含价格，本站不显示价格。</p>
    </Panel>
  )
  const nextPanel = (
    <Panel dark={dark} label="下一步" className="p-6">
      <h2 className="font-display text-[28px] leading-tight">接下来<span className="t-en ml-2 text-[18px]">Next</span></h2>
      <ul className={`mt-3 divide-y ${dark ? 'divide-white/10' : 'divide-ink/10'}`}>
        {[
          { to: `/destinations/${d.slug}`, label: `${d.name}目的地详情`, note: '概况、景点、费用、交通与住宿、信息来源' },
          { to: '/find', label: '帮我找目的地', note: '按预算、天数、月份和兴趣找候选' },
          { to: `/globe?city=${d.slug}`, label: '回到地球仪', note: '换一座城市' },
          { to: '/compare', label: '目的地对比', note: '把加入对比的城市并排比较' },
        ].map((x) => (
          <li key={x.to}>
            <Link to={x.to} state={from} className="tile-link group flex items-center justify-between gap-3 py-3">
              <span>
                <span className="tile-title block text-[16px]">{x.label}</span>
                <span className={`block text-[13px] ${sub}`}>{x.note}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <p className={`mt-4 text-[12px] leading-relaxed ${sub}`}>
        沙盘为程序化生成的示意模型{landmarks ? `（地标：${landmarks.join('、')}，按公开外观以基本几何体手工建模）` : '（按气候带、海滨/内陆、高原与人口生成）'}，不按真实地形与建筑比例，也不代表真实街道布局。
      </p>
    </Panel>
  )
  const actions = (
    <div className="pointer-events-auto flex flex-wrap items-center gap-2">
      <Link to={`/destinations/${d.slug}#attractions`} state={from} className={btn}>
        <LandmarkIcon size={16} aria-hidden="true" />
        景点 <span className="num">{sights.length}</span> 处
      </Link>
      {lodging && (
        <Link to={`/destinations/${d.slug}#transport`} state={from} className={btn}>
          <BedDouble size={16} aria-hidden="true" />
          住宿点 <span className="num">{lodging.total}</span> 个
        </Link>
      )}
      <Link to={`/destinations/${d.slug}`} state={from} className="btn btn-primary">
        目的地详情
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
      <span className={dark ? '[&_.btn]:!border-white/45 [&_.btn]:!bg-transparent [&_.btn]:!text-white' : '[&_.btn]:!bg-white/40'}>
        <FavoriteButton type="destination" id={d.slug} name={d.name} size="md" />
      </span>
      <span className={dark ? '[&_.btn]:!border-white/45 [&_.btn]:!bg-transparent [&_.btn]:!text-white' : '[&_.btn]:!bg-white/40'}>
        <CompareButton slug={d.slug} size="md" />
      </span>
    </div>
  )

  const fallbackImg = (
    <div className="absolute inset-0 grid place-items-center">
      <img
        src={`/dioramas/${d.slug}.webp`}
        alt={`${d.name} 3D 沙盘的静态图`}
        className="max-h-[78%] max-w-[86%] object-contain"
        onError={(e) => {
          const img = e.currentTarget
          if (cover && !img.dataset.fallback) {
            img.dataset.fallback = '1'
            img.src = cover.src
            img.className = 'h-full w-full object-cover opacity-90'
          } else img.style.display = 'none'
        }}
      />
    </div>
  )

  return (
    <div data-page="P2.2" className={poster ? 'diorama-poster' : ''}>
      {/* 固定的天空背景与 3D 画布 */}
      <div className="fixed inset-0 -z-0" style={{ background: `linear-gradient(180deg, ${s.top} 0%, ${s.bottom} 78%)` }} aria-hidden={!use3d}>
        <div ref={wrap} className="absolute inset-0">
          {use3d ? (
            <Suspense fallback={<div className={`grid h-full place-items-center text-[15px] ${sub}`}>正在搭建 {d.name} 沙盘…</div>}>
              <DioramaScene info={info} mobile={mobile} reduced={reduced && !force3d} intro={fromGlobe} />
            </Suspense>
          ) : (
            fallbackImg
          )}
        </div>
        {fromGlobe && use3d && !reduced && <div className="pointer-events-none absolute inset-0 bg-page" style={{ animation: 'fade-in 900ms var(--ease-enter) reverse both' }} aria-hidden="true" />}
      </div>

      {!poster && (
        <div className="pointer-events-none relative z-10">
          {/* 第一屏：白天 */}
          <section data-block="P2.2-B1" className="container-page relative min-h-svh pt-24 pb-6 md:pt-28">
            <div className="grid gap-5 md:grid-cols-12">
              <div className="md:col-span-5 lg:col-span-4">
                <div className={`pointer-events-auto ${dark ? 'text-white' : ''}`}>
                  <p className={`t-label ${dark ? '!text-white/60' : ''}`}>3D Diorama · {d.country}</p>
                  <h1 className={`font-display enter mt-3 text-[56px] leading-[0.95] md:text-[80px] ${dark ? '' : 'text-ink'}`}>{d.name}</h1>
                  <p className={`t-en enter-2 mt-2 text-[24px] md:text-[30px] ${dark ? '!text-white/75' : ''}`}>{d.latin}</p>
                  <p className={`enter-2 mt-3 text-[15px] ${body}`}>
                    {d.country} · {d.continent}
                  </p>
                </div>
                {!mobile && <div className="enter-3 mt-6">{sightsPanel}</div>}
              </div>
              {!mobile && (
                <div className="enter-3 space-y-4 md:col-span-4 md:col-start-9 lg:col-span-3 lg:col-start-10">
                  {climatePanel}
                  {mapPanel}
                </div>
              )}
            </div>
            {!mobile && <div className="enter-4 absolute inset-x-0 bottom-8"><div className="container-page">{actions}</div></div>}
            {mobile && <div className="h-[46svh]" aria-hidden="true" />}
          </section>

          {mobile ? (
            /* 手机：面板收进可上拉的底部抽屉（随页面滚动拉起，时段同步推进） */
            <section data-block="P2.2-B2" aria-label={`${d.name}要点`} className={`pointer-events-auto relative rounded-t-[14px] px-5 pt-3 pb-16 ${dark ? 'bg-[rgb(16_22_20/0.78)] text-white' : 'bg-[rgb(250_249_245/0.82)]'} backdrop-blur-xl`}>
              <span className={`mx-auto mb-5 block h-1 w-10 rounded-full ${dark ? 'bg-white/30' : 'bg-ink/20'}`} aria-hidden="true" />
              <div className="space-y-4 [&_.glass]:bg-white/50 [&_.glass-dark]:bg-white/5">
                {actions}
                {sightsPanel}
                {climatePanel}
                {costPanel}
                {mapPanel}
                {transportPanel}
                {lodgingPanel}
                {nextPanel}
              </div>
            </section>
          ) : (
            <>
              {/* 第二屏：黄昏 —— 费用与交通 */}
              <section data-block="P2.2-B3" className="container-page grid min-h-svh items-center gap-6 py-24 md:grid-cols-12">
                <div className="md:col-span-5 lg:col-span-4">{costPanel}</div>
                <div className="md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9">{transportPanel}</div>
              </section>
              {/* 第三屏：夜晚 —— 住宿点与下一步 */}
              <section data-block="P2.2-B4" className="container-page grid min-h-svh items-center gap-6 py-24 md:grid-cols-12">
                <div className="md:col-span-5 lg:col-span-4">{nextPanel}</div>
                <div className="md:col-span-5 md:col-start-8 lg:col-span-4 lg:col-start-9">{lodgingPanel}</div>
              </section>
            </>
          )}
        </div>
      )}

      {/* 视图控制：时段、缩放、复位、操作提示 */}
      {!poster && (
        <div className="pointer-events-none fixed right-4 bottom-4 z-20 flex flex-col items-end gap-2 md:right-6 md:bottom-auto md:top-1/2 md:-translate-y-1/2">
          <nav aria-label="时段" className={`${dark ? 'glass-dark' : 'glass'} pointer-events-auto hidden flex-col p-1 md:flex`}>
            {PHASES.map((p, i) => (
              <button key={p.key} type="button" onClick={() => jump(i)} aria-current={phase === i ? 'step' : undefined} className={`flex h-10 items-center gap-2 rounded-[3px] px-3 text-[13px] ${phase === i ? (dark ? 'bg-white/15' : 'bg-ink/8 font-medium') : dark ? 'text-white/65' : 'text-ink-3'}`}>
                <span className={`size-1.5 rounded-full ${phase === i ? 'bg-accent' : dark ? 'bg-white/35' : 'bg-ink/25'}`} aria-hidden="true" />
                {p.label}
              </button>
            ))}
          </nav>
          {use3d && (
            <div className={`${dark ? 'glass-dark' : 'glass'} pointer-events-auto flex p-1 md:flex-col`} role="group" aria-label="缩放">
              <button type="button" className="grid size-11 place-items-center rounded-[3px] hover:bg-black/5" aria-label="放大" onClick={() => setZoom(sceneState.zoom * 0.85)}>
                <Plus size={18} aria-hidden="true" />
              </button>
              <button type="button" className="grid size-11 place-items-center rounded-[3px] hover:bg-black/5" aria-label="缩小" onClick={() => setZoom(sceneState.zoom / 0.85)}>
                <Minus size={18} aria-hidden="true" />
              </button>
              <button type="button" className="grid size-11 place-items-center rounded-[3px] hover:bg-black/5" aria-label="复位视角" onClick={() => { sceneState.reset++; setZoom(1) }}>
                <RotateCcw size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
      {!poster && !use3d && (
        <div className="pointer-events-auto fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
          <p className="glass flex items-center gap-3 px-4 py-2 text-[13px]">
            {gl ? '已按“减少动态效果”设置显示静态图。' : '当前浏览器不支持 WebGL，显示静态图。'}
            {gl && (
              <button type="button" className="link" onClick={() => setForce3d(true)}>
                <Box size={13} className="mr-1 inline" aria-hidden="true" />
                仍要加载 3D
              </button>
            )}
          </p>
        </div>
      )}
      {!poster && use3d && !mobile && t < 0.05 && (
        <p className="pointer-events-none fixed top-[84px] left-1/2 z-10 hidden -translate-x-1/2 text-[13px] text-ink-3 xl:block" aria-hidden="true">
          拖动旋转 · 捏合或 ± 缩放 · 向下滚动：白天 → 黄昏 → 夜晚
        </p>
      )}
    </div>
  )
}
