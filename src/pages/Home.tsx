import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, CalendarDays, Camera, ChevronDown, ChevronLeft, ChevronRight, Compass, Earth, MapPin, Pause, Plane, Play, Search, X } from 'lucide-react'
import home from '../data/generated/home.json'
import { photos } from '../data/photos'
import { monthNames, travelThemes } from '../data/vocabulary'
import { FavoriteButton } from '../components/Actions'
import { LiveMotionHero } from '../components/LiveMotionHero'
import { Modal } from '../components/Modal'
import { Photo } from '../components/Photo'
import { Credit } from '../components/ui'
import { useDocumentTitle, useFromState } from '../lib/nav'
import './Home.css'

// 首页只读取精选索引和小组图片记录，不加载整库。新封面与 Commons 原作一一对应。
const oia = {
  work: 'Oia Santorini 2023.jpg',
  author: 'Skigo Wedding Stories',
  pageUrl: 'https://commons.wikimedia.org/wiki/File:Oia_Santorini_2023.jpg',
  license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
}
const covers = [
  {
    name: '圣托里尼', country: '希腊', to: '/destinations/santorini', credit: oia,
    image: { src: '/images/oia-1920.webp', srcSet: '/images/oia-960.webp 960w, /images/oia-1920.webp 1920w', alt: '希腊圣托里尼岛伊亚的蓝顶教堂与海湾', focus: '65% 47%' },
  },
  {
    name: '皇后镇', country: '新西兰', to: '/destinations/queenstown', credit: home.cities.find((c) => c.slug === 'queenstown')!.image,
    image: { src: '/images/queenstown-1920.webp', srcSet: '/images/queenstown-960.webp 960w, /images/queenstown-1920.webp 1920w', alt: '从山上俯瞰皇后镇与瓦卡蒂普湖', focus: '52% 53%' },
  },
  {
    name: '黄山风景区', country: '中国', to: '/attractions/huangshan', credit: photos.R0026,
    image: { src: photos.R0026.src, srcSet: `${photos.R0026.thumb} 800w, ${photos.R0026.src} 1600w`, alt: photos.R0026.alt, focus: '55% 47%' },
  },
]
const sights = [
  { slug: 'machu-picchu', name: '马丘比丘', detail: '秘鲁 · 古城遗址', photo: photos.R0011 },
  { slug: 'palace-museum', name: '故宫博物院', detail: '中国 · 宫殿建筑', photo: photos.R0017 },
  { slug: 'jiuzhaigou', name: '九寨沟', detail: '中国 · 湖泊景观、瀑布景观', photo: photos.R0023 },
  { slug: 'colosseum', name: '罗马斗兽场', detail: '意大利 · 遗址遗迹', photo: photos.R0005 },
]

function DiscoverForm() {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [month, setMonth] = useState('')
  const [theme, setTheme] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (month) params.set('month', month)
    if (theme) params.set('theme', theme)
    navigate({ pathname: q.trim() ? '/search' : '/destinations', search: params.toString() })
  }
  return (
    <form role="search" aria-label="直接搜索与发现" onSubmit={submit} className="discover-form">
      <label className="discover-field place-field">
        <MapPin aria-hidden="true" />
        <span>目的地</span>
        <input type="search" aria-label="搜索国家、城市或景点" value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索国家、城市或景点" enterKeyHint="search" />
      </label>
      <label className="discover-field month-field">
        <CalendarDays aria-hidden="true" />
        <span>出行月份</span>
        <select aria-label="出行月份" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">不限月份</option>
          {monthNames.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
      <label className="discover-field theme-field">
        <Compass aria-hidden="true" />
        <span>旅行主题</span>
        <select aria-label="旅行主题" value={theme} onChange={(e) => setTheme(e.target.value)}>
          <option value="">不限主题</option>
          {travelThemes.map((t) => <option key={t}>{t}</option>)}
        </select>
        <ChevronDown aria-hidden="true" />
      </label>
      <button type="submit" className="btn btn-primary">
        <Search size={19} aria-hidden="true" />直接搜索
      </button>
    </form>
  )
}

function Cover() {
  const from = useFromState()
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [creditOpen, setCreditOpen] = useState(false)
  const slide = covers[index]
  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % covers.length), 7000)
    return () => window.clearInterval(timer)
  }, [playing])
  const change = (step: number) => {
    setPlaying(false)
    setIndex((i) => (i + step + covers.length) % covers.length)
  }
  return (
    <LiveMotionHero block="P0-B1" image={slide.image} className="home-hero">
      <div className="cover-copy">
        <div className="relative w-fit">
          <h1>下一程，去哪里？</h1>
          <span className="flight-path" aria-hidden="true">
            <svg viewBox="0 0 160 72" fill="none">
              <path d="M2 67C36 67 93 59 88 32C82 5 46 26 64 44C82 62 125 36 151 12" stroke="currentColor" strokeWidth="1.8" strokeDasharray="5 6" strokeLinecap="round" />
            </svg>
            <Plane size={33} strokeWidth={1.6} />
          </span>
        </div>
        <p className="cover-intro">探索 {home.counts.cities} 座城市与 {home.counts.attractions} 处景点<span className="hidden sm:inline">，找到适合你的旅行目的地。</span></p>
        <DiscoverForm />
        <div className="cover-suggest">
          <span>还没想好去哪？</span>
          <Link to="/find">帮我找目的地 <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
      <div className="cover-toolbar" data-block="P0-B2" role="group" aria-label="景观图片轮播">
        <div className="cover-controls">
          <button type="button" aria-label="上一张封面" onClick={() => change(-1)}><ChevronLeft size={19} /></button>
          <button type="button" aria-label="下一张封面" onClick={() => change(1)}><ChevronRight size={19} /></button>
          <span className="cover-progress" aria-hidden="true">
            0{index + 1}<span><i style={{ width: `${(index + 1) / covers.length * 100}%` }} /></span>0{covers.length}
          </span>
          <button type="button" aria-label={playing ? '暂停播放' : '自动播放'} onClick={() => setPlaying(!playing)}>
            {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
          </button>
        </div>
        <div className="cover-location" aria-live={playing ? 'off' : 'polite'}>
          <Link to={slide.to} state={from}>
            <MapPin size={16} aria-hidden="true" />{slide.name}，{slide.country}<ArrowUpRight size={15} aria-hidden="true" />
          </Link>
          <button type="button" aria-label="查看封面署名与许可" onClick={() => { setPlaying(false); setCreditOpen(true) }}><Camera size={17} /></button>
        </div>
      </div>
      {creditOpen && (
        <Modal titleId="cover-credit" className="credit-dialog" close={() => setCreditOpen(false)}>
          <div className="mb-3 flex items-center justify-between gap-4">
            <h2 id="cover-credit" className="t-h3">{slide.name} · 封面摄影</h2>
            <button className="icon-btn" type="button" aria-label="关闭图片署名" onClick={() => setCreditOpen(false)}><X size={20} /></button>
          </div>
          <Credit photo={slide.credit} />
          <p className="meta mt-2">照片已缩放、转换为 WebP，并根据屏幕比例裁切展示。</p>
        </Modal>
      )}
    </LiveMotionHero>
  )
}

function FeaturedCities() {
  const [continent, setContinent] = useState('')
  const from = useFromState()
  const cities = home.cities.filter((c) => !continent || c.continent === continent).slice(0, 4)
  return (
    <section data-block="P0-B3" aria-labelledby="home-cities" className="container-page home-section">
      <div className="section-heading">
        <h2 id="home-cities" className="t-h2">精选目的地</h2>
        <div role="group" aria-label="按大洲切换精选目的地" className="region-tabs scrollbar-none">
          {['', ...home.continents].map((c) => (
            <button type="button" key={c} aria-pressed={continent === c} onClick={() => setContinent(c)}>{c || '全部'}</button>
          ))}
        </div>
        <Link className="link-arrow" to={continent ? `/destinations?continent=${encodeURIComponent(continent)}` : '/destinations'}>
          <span>查看全部<span className="sr-only">{continent}目的地</span></span><ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <ul className="postcards scrollbar-none" key={continent}>
        {cities.map((c) => (
          <li key={c.slug} className="postcard">
            <Link to={`/destinations/${c.slug}`} state={from} className="tile-link">
              <img className="zoom-img" src={c.image.thumb} alt={c.image.alt} style={{ objectPosition: c.slug === 'paris' ? '33% center' : c.slug === 'kyoto' ? '12% center' : undefined }} />
              <div>
                <h3>{c.name} <span>{c.nameEn}</span></h3>
                <p><MapPin size={15} aria-hidden="true" />{c.country} <span>·</span> {c.attractions} 处景点</p>
              </div>
            </Link>
            <FavoriteButton type="destination" id={c.slug} name={c.name} iconOnly />
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Home() {
  useDocumentTitle('')
  const from = useFromState()
  return (
    <>
      <Cover />
      <FeaturedCities />
      <section data-block="P0-B4" aria-labelledby="home-sights" className="container-page home-section">
        <div className="section-heading">
          <h2 id="home-sights" className="t-h2">代表景点</h2>
          <Link to="/attractions" className="link-arrow">浏览景点 <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
        <ul className="sight-list">
          {sights.map((s) => (
            <li key={s.slug}>
              <Link to={`/attractions/${s.slug}`} state={from} className="tile-link">
                <Photo photo={s.photo} className="aspect-[5/4] rounded-md" sizes="(min-width: 768px) 160px, 114px" />
                <div>
                  <h3 className="tile-title t-h3">{s.name}</h3>
                  <p className="mt-1 text-sm text-ink-3">{s.detail}</p>
                </div>
                <ArrowUpRight aria-hidden="true" size={21} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section data-block="P0-B5" aria-labelledby="home-globe" className="container-page home-section">
        <div className="globe-feature dark-section">
          <div>
            <h2 id="home-globe" className="t-h2">转动地球，遇见一座城</h2>
            <p>点选国家或城市，查看当地景点、适宜月份和参考费用。</p>
            <Link to="/globe" className="btn btn-light"><Earth size={17} aria-hidden="true" />打开地球仪</Link>
          </div>
          <Link to="/globe" aria-label="在地球仪上查找城市" className="tile-link">
            <img src="/maps/globe-poster.webp" alt="" className="zoom-img" loading="lazy" />
          </Link>
        </div>
      </section>
      <section data-block="P0-B6" aria-label="资料来源" className="container-page home-sources">
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
          <p>此程提供中立的旅行资料，不做商业推广。资料检索于 {home.retrievedAt}。</p>
          <Link to="/about#sources" className="link-arrow">来源核实与更新原则 <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
        <details>
          <summary>首页图片署名与许可</summary>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {[...covers.map((s) => s.credit), ...home.cities.map((c) => c.image), ...sights.map((s) => s.photo)]
              .filter((item, i, list) => list.findIndex((x) => x.pageUrl === item.pageUrl) === i)
              .map((item) => <li key={item.pageUrl}><Credit photo={item} /></li>)}
          </ul>
        </details>
      </section>
    </>
  )
}
