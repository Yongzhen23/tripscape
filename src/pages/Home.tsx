import { Link } from 'react-router-dom'
import { ArrowRight, Globe2 } from 'lucide-react'
import home from '../data/generated/home.json'
import { LiveMotionHero } from '../components/LiveMotionHero'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useDocumentTitle, useFromState } from '../lib/nav'

// 首页只读取 home.json（scripts/data/split.mjs 生成，约 7 KB）：数量、精选城市与其图片署名。不加载全部城市/景点数据。
interface HomeCity {
  slug: string
  name: string
  nameEn: string | null
  country: string
  continent: string
  attractions: number
  months: number[] | null
  cost: { low: number; high: number } | null
  image: { src: string; thumb: string; width: number; height: number; alt: string; work: string; author: string; license: string; licenseUrl: string | null; pageUrl: string }
}
const data = home as unknown as { counts: { cities: number; attractions: number; byContinent: Record<string, number> }; retrievedAt: string; cities: HomeCity[] }
const hero = data.cities.find((c) => c.slug === 'santorini') ?? data.cities[0]
const featured = data.cities.filter((c) => c !== hero).slice(0, 8)

const tasks = [
  { no: '01', to: '/find', zh: '帮我找目的地', en: 'Find', text: '按预算、天数、出行月份和兴趣标签筛候选，逐条写明推荐依据。' },
  { no: '02', to: '/destinations', zh: '浏览目的地', en: 'Cities', text: `${data.counts.cities} 个城市，按大洲、主题、适宜月份、花费水平筛选。` },
  { no: '03', to: '/attractions', zh: '浏览景点', en: 'Sights', text: `${data.counts.attractions} 处景点，按山岳、宫殿、古城遗址等景观类型浏览。` },
  { no: '04', to: '/globe', zh: '地球仪', en: 'Globe', text: '在 3D 地球上找城市，再进入该城市的白色沙盘模型。' },
]

function Credit({ c }: { c: HomeCity }) {
  return (
    <>
      <a href={c.image.pageUrl} target="_blank" rel="noreferrer" className="underline-offset-2 hover:underline">
        {c.name}
      </a>
      ：{c.image.author.replace(/\s*,.*$/, '')} · {c.image.licenseUrl ? <a href={c.image.licenseUrl} target="_blank" rel="noreferrer license" className="underline-offset-2 hover:underline">{c.image.license}</a> : c.image.license}
    </>
  )
}

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const THEMES = ['自然风光', '历史文化', '美食', '城市漫步', '户外体验', '休闲度假']

/** 白色悬浮胶囊：有名称就直接搜索（P4），否则按出行月份与兴趣浏览目的地（P2，适宜月份为依据气候数据推导） */
function DiscoverPill() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [month, setMonth] = useState('')
  const [theme, setTheme] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (q.trim()) return navigate(`/search?q=${encodeURIComponent(q.trim())}`)
    const p = new URLSearchParams()
    if (month) p.set('month', month)
    if (theme) p.set('theme', theme)
    navigate(`/destinations${p.toString() ? `?${p}` : ''}`)
  }
  return (
    <form role="search" onSubmit={submit} className="discover-pill">
      <div className="seg flex-[1.4]">
        <label htmlFor="dp-q">去哪里</label>
        <input id="dp-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="城市、景点或别称，如“兵马俑”" enterKeyHint="search" />
      </div>
      <div className="seg flex-1">
        <label htmlFor="dp-m">几月出发</label>
        <select id="dp-m" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">不限月份</option>
          {MONTHS.map((m) => (
            <option key={m} value={m}>
              {m} 月（按适宜月份）
            </option>
          ))}
        </select>
      </div>
      <div className="seg flex-1">
        <label htmlFor="dp-t">兴趣</label>
        <select id="dp-t" value={theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="">不限主题</option>
          {THEMES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn btn-primary !rounded-full !px-6 md:!min-h-[52px]">
        <Search size={16} aria-hidden="true" />
        直接搜索
      </button>
    </form>
  )
}

/** P0 首页 */
export default function Home() {
  useDocumentTitle('')
  const from = useFromState()
  return (
    <>
      {/* P0-B1 定位简介：动态实景 hero（Ken Burns + 云雾 + 景深分层标题），导航透明叠加 */}
      <LiveMotionHero
        block="P0-B1"
        image={{ src: hero.image.src, srcSet: `${hero.image.thumb} 640w, ${hero.image.src} ${hero.image.width}w`, alt: `${hero.name}火山口全景：${hero.image.alt}`, focus: '50% 42%' }}
        kicker={<>此程 Tripscape · 旅行目的地资料</>}
        title={<>{data.counts.cities} 座城市</>}
        en="A neutral guide, every line sourced"
        fog="rgba(255, 232, 214, 0.6)"
        credit={<>封面：<Credit c={hero} /></>}
      >
        <p className="t-lead max-w-[34em] !text-white/88">
          {data.counts.attractions} 处景点的概况、适宜月份、参考费用、交通与住宿，每条注明来源与检索日期。不做推广，不卖行程。
        </p>
        <div className="flex flex-wrap gap-2 pb-16 md:pb-20">
          <Link to="/find" className="btn btn-light">
            帮我找目的地
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link to="/globe" className="btn btn-ghost-light">
            <Globe2 size={16} aria-hidden="true" />
            打开地球仪
          </Link>
        </div>
      </LiveMotionHero>

      {/* P0-B2 直接搜索：白色悬浮胶囊，衔接 hero 与下方内容 */}
      <section data-block="P0-B2" aria-label="直接搜索与发现" className="relative z-10 -mt-12 md:-mt-11">
        <div className="container-page">
          <DiscoverPill />
        </div>
      </section>

      {/* P0-B1（续）四个任务入口 */}
      <nav aria-label="任务入口" className="container-page pt-14 md:pt-16">
        <ol className="grid border-t border-line-strong sm:grid-cols-2 lg:grid-cols-4">
          {tasks.map((t, i) => (
            <li key={t.to} className={`border-line ${i > 0 ? 'border-t sm:border-t-0' : ''} ${i % 2 === 1 ? 'sm:border-l' : ''} ${i >= 2 ? 'sm:border-t lg:border-t-0' : ''} ${i > 0 ? 'lg:border-l' : ''}`}>
              <Link to={t.to} className="group block py-6 sm:px-6 sm:first:pl-0">
                <span className="flex items-baseline gap-3">
                  <span className="num text-[15px] text-ink-3">{t.no}</span>
                  <span className="t-h3 !text-[18px]">{t.zh}</span>
                  <span className="t-label">{t.en}</span>
                </span>
                <span className="t-small mt-2 block text-ink-2">{t.text}</span>
                <span className="t-label mt-3 inline-flex items-center gap-1.5 !text-ink group-hover:!text-brand">
                  进入 <ArrowRight size={13} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      {/* P0-B3 精选目的地列表入口区 */}
      <section data-block="P0-B3" aria-labelledby="home-cities">
        <div className="container-page py-20 md:py-28">
          <div className="mb-10 grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-8">
              <p className="t-label">Selected cities</p>
              <h2 id="home-cities" className="t-h2 mt-3">
                从一座城市开始<span className="t-en ml-3 text-[0.55em]">{featured.length} of {data.counts.cities}</span>
              </h2>
            </div>
            <Link to="/destinations" className="link-arrow justify-self-start text-[15px] md:col-span-4 md:justify-self-end">
              查看全部 {data.counts.cities} 个目的地 <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-12">
            {featured.map((c, i) => {
              const big = i === 0
              const span = big ? 'lg:col-span-6 lg:row-span-2' : i < 5 ? 'lg:col-span-3' : 'lg:col-span-4'
              return (
                <li key={c.slug} className={`${span} ${big ? 'flex' : ''}`}>
                  <Link to={`/destinations/${c.slug}`} state={from} className={`tile-link group ${big ? 'flex w-full flex-col' : 'block'}`}>
                    <div className={`relative overflow-hidden rounded-[2px] bg-paper-2 ${big ? 'aspect-[4/5] lg:aspect-auto lg:min-h-[420px] lg:flex-1' : i < 5 ? 'aspect-[4/5]' : 'aspect-[3/2]'}`}>
                      <img src={big ? c.image.src : c.image.thumb} alt={`${c.name}：${c.image.alt}`} loading="lazy" className="zoom-img absolute inset-0 h-full w-full object-cover" />
                    </div>
                    <h3 className={`tile-title mt-4 font-display leading-tight text-ink ${big ? 'text-[30px]' : 'text-[22px]'}`}>
                      {c.name}
                      {c.nameEn && <span className={`t-en ml-2 ${big ? 'text-[18px]' : 'text-[15px]'}`}>{c.nameEn}</span>}
                    </h3>
                    <p className="t-meta mt-1">
                      {c.country} · {c.attractions} 处景点{c.cost ? ` · 每人每天约 ¥${c.cost.low}–${c.cost.high}（估算）` : ''}
                    </p>
                  </Link>
                </li>
              )
            })}
          </ul>
          <p className="t-meta mt-12 border-t border-line pt-4 [&_a]:text-ink-2">
            图片（Wikimedia Commons）：{featured.map((c, i) => (
              <span key={c.slug}>
                {i > 0 && '；'}
                <Credit c={c} />
              </span>
            ))}
          </p>
        </div>
      </section>

      {/* P0-B5 地球仪与 3D 沙盘入口（深色段落） */}
      <section data-block="P0-B5" aria-labelledby="home-globe" className="dark-section relative isolate overflow-hidden bg-[#0f2236] text-white">
        <div className="container-page grid gap-12 py-24 md:grid-cols-12 md:items-center md:py-32">
          <div className="md:col-span-5">
            <p className="t-label !text-white/60">The globe · 3D dioramas</p>
            <h2 id="home-globe" className="t-h2 mt-3">
              在地球仪上挑城市，<br />
              再走进它的沙盘
            </h2>
            <p className="t-lead mt-5 !text-white/78">深蓝海洋、绿色陆地上标着全部 {data.counts.cities} 个城市。点一下看要点，镜头拉近后进入该城市的白色底座微缩模型：拖动旋转，向下滚动从白天走到夜晚。</p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link to="/globe" className="btn btn-light">
                <Globe2 size={16} aria-hidden="true" />
                打开地球仪
              </Link>
              <Link to="/destinations/santorini/diorama" className="btn btn-ghost-light">
                看圣托里尼沙盘
              </Link>
            </div>
          </div>
          <Link to="/globe" className="tile-link group block md:col-span-6 md:col-start-7" aria-label="打开地球仪">
            <img src="/maps/globe-poster.webp" alt="此程地球仪：深蓝海洋与绿色陆地上的城市标记" loading="lazy" className="zoom-img mx-auto aspect-square w-full max-w-[560px] object-contain" />
          </Link>
        </div>
      </section>

      {/* P0-B6 资料来源 */}
      <section data-block="P0-B6" aria-labelledby="home-sources">
        <div className="container-page py-20 md:py-28">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="t-label">Sources</p>
              <h2 id="home-sources" className="t-h2 mt-3">资料从哪里来</h2>
              <p className="t-body mt-4">数据于 {data.retrievedAt} 检索；北京、罗马、悉尼、巴黎、新加坡另有小组整理的内容，显示时优先。</p>
              <Link to="/about#sources" className="link-arrow mt-6 text-[15px]">
                来源核实与更新原则 <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <dl className="grid gap-x-8 sm:grid-cols-2 md:col-span-7 md:col-start-6">
              {[
                ['维基百科 / 维基导游', '简介、抵达与交通、住宿分档', 'CC BY-SA 4.0'],
                ['Wikidata', '坐标、国家、人口、机场与车站', 'CC0'],
                ['Open-Meteo（ERA5）', '2015–2024 月均气温与降水 → 适宜月份', 'CC BY 4.0'],
                ['World Bank', '价格水平 → 参考费用估算', 'CC BY 4.0'],
                ['OpenStreetMap', '市中心住宿点（不含价格）', 'ODbL'],
                ['Wikimedia Commons', '城市与景点照片', '各图单独署名'],
              ].map(([n, use, lic]) => (
                <div key={n} className="border-t border-line py-4">
                  <dt className="t-h3 !text-[17px]">{n}</dt>
                  <dd className="t-small mt-1 text-ink-2">{use}</dd>
                  <dd className="t-meta mt-0.5">{lic}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </>
  )
}
