import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ChevronRight, Download, Earth, Layers, RefreshCw } from 'lucide-react'
import home from '../data/generated/home.json'
import { photos } from '../data/photos'
import { FavoriteButton } from '../components/Actions'
import { HeroStage } from '../components/HeroStage'
import { FilmShowcase } from '../components/FilmShowcase'
import { EDITORIAL_CREDITS, HERO_SLIDES } from '../data/heroSlides'
import { Photo } from '../components/Photo'
import { TravelEmblem, type EmblemKind } from '../components/TravelEmblem'
import { Credit } from '../components/ui'
import { addToCompare, COMPARE_MAX, openManual, removeFromCompare, useCompare } from '../lib/store'
import { useDocumentTitle, useFromState } from '../lib/nav'
import './Home.css'

const DOORS: readonly { title: string; summary: string; to: string; emblem: EmblemKind }[] = [
  {
    title: '帮我找目的地',
    summary: '把假期和心愿告诉此程，看看哪里适合你。',
    to: '/find',
    emblem: 'compass',
  },
  {
    title: '浏览目的地',
    summary: '沿着一片海岸，或循着一种味道，挑一座城。',
    to: '/destinations',
    emblem: 'map',
  },
  {
    title: '浏览景点',
    summary: '从山野到街巷，找一处愿意为它停留的风景。',
    to: '/attractions',
    emblem: 'landmarks',
  },
  {
    title: '收藏与对比',
    summary: '收下心动的地点，比一比旅费和出行时节。',
    to: '/favorites',
    emblem: 'compare',
  },
]

const EDITS: { title: string; slugs: string[] }[] = [
  { title: '有风吹过的城', slugs: ['paris', 'kyoto', 'cape-town'] },
  { title: '去海边走走', slugs: ['singapore', 'santorini', 'sydney'] },
  { title: '沿古街看日落', slugs: ['rome', 'siem-reap', 'cusco'] },
  { title: '夜色正好', slugs: ['hong-kong', 'new-york-city', 'tokyo'] },
  { title: '在山与湖之间', slugs: ['vancouver', 'queenstown', 'hangzhou'] },
  { title: '这一站，吃点什么', slugs: ['chengdu', 'bangkok', 'mexico-city'] },
]

const CITY_NOTES: Record<string, string> = {
  paris: '塞纳河光影、奥斯曼街区与日常烘焙美学。',
  kyoto: '古寺石阶与四季风物，适合放慢脚步穿行街巷。',
  'cape-town': '一半是桌山的平顶，一半是大西洋与印度洋的弧线。',
  singapore: '多元文化街区、小贩中心烟火与热带花园绿意。',
  santorini: '爱琴海悬崖上的白墙蓝顶，把黄昏留给海湾与落日。',
  sydney: '港湾白帆、轮渡水线与松弛自在的海岸步道。',
  rome: '古罗马拱券、文艺复兴广场与街角小馆同城叠印。',
  'siem-reap': '热带林海掩映高棉石刻，破晓莲池映出千年塔影。',
  cusco: '安第斯山谷里的印加石墙与通往云端古城的起点。',
  'hong-kong': '维港渡轮剪开夜色，山海缆车与街市霓虹彼此交织。',
  'new-york-city': '天际线灯火、世界级博物馆与昼夜不息的多元街区。',
  tokyo: '海湾夜色、高效轨道与安静巷弄里的四季日常。',
  vancouver: '雪山、海湾与温带雨林环抱的海岸宜居之城。',
  queenstown: '瓦卡蒂普湖水映着南阿尔卑斯山影，四季皆宜户外探索。',
  hangzhou: '西湖烟柳、茶山竹径与江南水岸的温润慢行。',
  chengdu: '街巷茶馆、川味烟火与千年水利孕育的闲适步调。',
  bangkok: '湄南河船影、金顶寺院与夜色里热气腾腾的街头风味。',
  'mexico-city': '高原阳光下的古老广场、壁画艺术与丰沛的市集滋味。',
  beijing: '沿中轴线读懂明清皇城格局、山地长城与胡同烟火。',
  lisbon: '七丘坡道上的黄色电车、瓷砖外墙与大西洋海风。',
  marrakech: '红砂城墙、庭院光影与香料市集交织的北非门户。',
  cairo: '尼罗河畔千年都市，连接吉萨金字塔群与历史街区。',
  luxor: '尼罗河东西两岸神庙与帝王谷并立的露天古埃及画卷。',
  'san-francisco': '海雾掠过金门海峡，起伏街坡串联海湾与人文社区。',
  toronto: '安大略湖畔的多元都会，博物馆、岛屿与街区生机盎然。',
  'los-angeles': '太平洋海岸落日、山顶天文台与阳光充沛的艺术街区。',
  'rio-de-janeiro': '山海相拥的弧形海滩、花岗岩奇峰与热情的南美节拍。',
  santiago: '安第斯雪峰脚下的智利首都，连接山谷酒乡与历史街区。',
  lima: '太平洋悬崖海风、历史城区阳台与享誉世界的秘鲁风味。',
  auckland: '双港帆影与火山锥绿地相伴的南太平洋门户城市。',
  melbourne: '涂鸦巷弄、咖啡香气与海岸公路交汇的文化之都。',
}

const LANDMARKS = [
  {
    slug: 'machu-picchu',
    name: '马丘比丘',
    en: 'Machu Picchu',
    country: '秘鲁',
    type: '古城遗址',
    theme: '历史文化',
    note: '云从梯田间升起，石砌的印加古城在安第斯山脊上浮现。',
    photo: photos.R0011,
  },
  {
    slug: 'jiuzhaigou',
    name: '九寨沟',
    en: 'Jiuzhaigou',
    country: '中国',
    type: '湖泊景观、瀑布景观',
    theme: '自然风光',
    note: '山林在岸上映出层次，钙华水色却藏着一抹清冽的蓝。',
    photo: photos.R0023,
  },
  {
    slug: 'palace-museum',
    name: '故宫博物院',
    en: 'The Palace Museum',
    country: '中国',
    type: '宫殿建筑',
    theme: '历史文化',
    note: '沿中轴线次第展开的殿宇与院落，红墙琉璃间读懂百年光阴。',
    photo: photos.R0017,
  },
  {
    slug: 'sydney-opera-house',
    name: '悉尼歌剧院',
    en: 'Sydney Opera House',
    country: '澳大利亚',
    type: '现代建筑',
    theme: '城市漫步',
    note: '海港风起，白色壳体屋顶像一列将要出发的风帆停在岸边。',
    photo: photos.R0014,
  },
] as const

function shortAuthor(author: string) {
  return author
    .replace(/（Wikimedia Commons.*$/u, '')
    .replace(/\s*from\s+[^,]+,\s*[^,]+$/i, '')
    .split(' at https:')[0]
    .trim()
}

function CardCompareToggle({ slug }: { slug: string }) {
  const list = useCompare()
  const [full, setFull] = useState(false)
  const on = list.includes(slug)
  return (
    <>
      <button
        type="button"
        aria-pressed={on}
        onClick={() => {
          if (on) removeFromCompare(slug)
          else if (!addToCompare(slug)) {
            setFull(true)
            window.setTimeout(() => setFull(false), 3200)
          }
        }}
        className={`album-compare-btn ${on ? 'is-active' : ''}`}
      >
        {on ? <Check size={15} aria-hidden="true" /> : <Layers size={15} aria-hidden="true" />}
        <span>{on ? '已入对比' : '加入对比'}</span>
      </button>
      {full &&
        !on &&
        list.length >= COMPARE_MAX &&
        createPortal(
          <span
            role="status"
            className="fixed bottom-24 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-md bg-ink px-4 py-3 text-sm text-white shadow-lg"
          >
            最多对比 {COMPARE_MAX} 个目的地，请先移除一个。
            <Link to="/compare" className="ml-1 underline underline-offset-4">
              查看对比
            </Link>
          </span>,
          document.body,
        )}
    </>
  )
}

function FeaturedDestinations() {
  const [continent, setContinent] = useState('')
  const [editIdx, setEditIdx] = useState(0)
  const from = useFromState()

  const cityBySlug = Object.fromEntries(home.cities.map((c) => [c.slug, c]))
  const currentEdit = EDITS[editIdx]
  const cities = continent
    ? home.cities.filter((c) => c.continent === continent).slice(0, 3)
    : currentEdit.slugs.map((s) => cityBySlug[s]).filter(Boolean)

  const headingTitle = continent ? `${continent}精选` : currentEdit.title

  return (
    <section data-block="P0-B3" aria-labelledby="home-cities" className="container-page home-collection">
      <div className="chapter-head">
        <h2 id="home-cities">
          <span>{headingTitle}</span>
          <em lang="en">Destinations</em>
        </h2>
        <div className="roam-actions">
          {!continent && (
            <button
              type="button"
              className="text-action divide-action"
              onClick={() => setEditIdx((i) => (i + 1) % EDITS.length)}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>换一组</span>
            </button>
          )}
          <Link
            className="text-action"
            to={continent ? `/destinations?continent=${encodeURIComponent(continent)}` : '/destinations'}
          >
            <span>全部目的地</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div role="group" aria-label="按主题或大洲切换精选目的地" className="region-tabs scrollbar-none mb-6">
        <button type="button" aria-pressed={continent === ''} onClick={() => setContinent('')}>
          主题策展
        </button>
        {home.continents.map((c) => (
          <button type="button" key={c} aria-pressed={continent === c} onClick={() => setContinent(c)}>
            {c}
          </button>
        ))}
      </div>

      <ul className="album-grid-3" key={`${continent}-${editIdx}`} aria-live="polite">
        {cities.map((c) => (
          <li key={c.slug} className="album-card enter">
            <div className="album-card-media">
              <Link to={`/destinations/${c.slug}`} state={from} className="album-card-photo" aria-label={`查看${c.name}详情`}>
                <img
                  className="zoom-img"
                  src={c.image.thumb}
                  alt={c.image.alt}
                  loading="lazy"
                  style={{
                    objectPosition:
                      c.slug === 'paris' ? '56% 32%' : c.slug === 'kyoto' ? '12% center' : undefined,
                  }}
                />
              </Link>
              <FavoriteButton type="destination" id={c.slug} name={c.name} iconOnly />
              <div className="photo-source">
                <a href={c.image.pageUrl} target="_blank" rel="noreferrer">
                  {shortAuthor(c.image.author)}
                </a>
                {' · '}
                <a href={c.image.licenseUrl} target="_blank" rel="noreferrer license">
                  {c.image.license}
                </a>
              </div>
            </div>
            <div className="album-card-body">
              <div className="card-kicker">
                {c.country} / {c.continent} · {c.attractions} 处景点
              </div>
              <h3>
                <Link to={`/destinations/${c.slug}`} state={from}>
                  {c.name}
                  {c.nameEn && <em lang="en">{c.nameEn}</em>}
                </Link>
              </h3>
              <p>{CITY_NOTES[c.slug] ?? `探索${c.country}${c.name}的城市风貌、景点与实用出行资料。`}</p>
              <div className="album-card-foot">
                <Link to={`/destinations/${c.slug}`} state={from} className="text-action">
                  <span>查看详情</span>
                  <ChevronRight size={15} aria-hidden="true" />
                </Link>
                <CardCompareToggle slug={c.slug} />
              </div>
            </div>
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
      <HeroStage />

      {/* 从心动到出发：极简双色矢量四门入口 */}
      <section className="guide-section container-page" aria-labelledby="home-plan">
        <div className="chapter-head flex-wrap">
          <h2 id="home-plan">
            <span>从心动到出发</span>
            <em lang="en">Plan your trip</em>
          </h2>
          <div className="flex items-center gap-4">
            <Link to="/install" className="text-action">
              <Download size={16} aria-hidden="true" />
              <span>安装此程</span>
            </Link>
            <button type="button" onClick={openManual} className="text-action hidden sm:inline-flex">
              <span>快速说明</span>
            </button>
            <Link to="/guide" className="text-action">
              <span>使用指南</span>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="guide-doors">
          {DOORS.map(({ title, summary, to, emblem }) => (
            <Link key={to} to={to} className="door">
              <TravelEmblem kind={emblem} />
              <span className="door-text">
                <strong>
                  <span>{title}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </strong>
                <span>{summary}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 内嵌 88 秒品牌短片放映区 */}
      <FilmShowcase variant="home" />

      {/* P0-B3 精选目的地 */}
      <FeaturedDestinations />

      {/* P0-B4 风景图鉴 / 代表景点 */}
      <section data-block="P0-B4" aria-labelledby="home-sights" className="container-page home-collection">
        <div className="chapter-head">
          <h2 id="home-sights">
            <span>风景图鉴</span>
            <em lang="en">Landmarks</em>
          </h2>
          <Link to="/attractions" className="text-action">
            <span>全部景点</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <ul className="album-grid-4">
          {LANDMARKS.map((s) => (
            <li key={s.slug} className="album-card">
              <div className="album-card-media">
                <Link to={`/attractions/${s.slug}`} state={from} className="album-card-photo" aria-label={`查看${s.name}详情`}>
                  <Photo photo={s.photo} className="h-full w-full" sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" />
                </Link>
                <FavoriteButton type="attraction" id={s.slug} name={s.name} iconOnly />
                <div className="photo-source">
                  <a href={s.photo.pageUrl} target="_blank" rel="noreferrer">
                    {shortAuthor(s.photo.author)}
                  </a>
                  {' · '}
                  <a href={s.photo.licenseUrl} target="_blank" rel="noreferrer license">
                    {s.photo.license}
                  </a>
                </div>
              </div>
              <div className="album-card-body">
                <div className="card-kicker">
                  {s.country} / {s.type}
                </div>
                <h3>
                  <Link to={`/attractions/${s.slug}`} state={from}>
                    {s.name}
                  </Link>
                </h3>
                <p>{s.note}</p>
                <div className="album-card-foot">
                  <Link to={`/attractions/${s.slug}`} state={from} className="text-action">
                    <span>景点详情</span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </Link>
                  <span className="text-[13px] text-ink-3">{s.theme}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* P0-B5 3D 地球仪 */}
      <section data-block="P0-B5" aria-labelledby="home-globe" className="container-page home-collection">
        <div className="globe-feature dark-section">
          <div>
            <p className="globe-eyebrow" lang="en">
              Interactive Globe · {home.counts.cities} Cities & {home.counts.attractions} Landmarks
            </p>
            <h2 id="home-globe" className="t-h2">
              转动地球，遇见一座城
            </h2>
            <p>点选国家或城市，查看当地景点、适宜月份和参考费用。</p>
            <Link to="/globe" className="btn btn-light">
              <Earth size={17} aria-hidden="true" />
              打开地球仪
            </Link>
          </div>
          <Link to="/globe" aria-label="在地球仪上查找城市" className="tile-link">
            <img src="/maps/globe-poster.webp" alt="" className="zoom-img" loading="lazy" />
          </Link>
        </div>
      </section>

      {/* P0-B6 资料来源与署名 */}
      <section data-block="P0-B6" aria-label="资料来源" className="container-page home-sources">
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-2">
          <p>此程提供中立的旅行资料，不做商业推广。资料检索于 {home.retrievedAt}。</p>
          <Link to="/about#sources" className="link-arrow">
            来源核实与更新原则 <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <details>
          <summary>首页视频、插画与摄影署名许可</summary>
          <div className="mt-3 space-y-3">
            <p className="text-[13px] text-ink-2">
              十景实拍片段：{HERO_SLIDES.map((s, i) => (
                <span key={s.id}>
                  {i > 0 && '；'}
                  {s.title}（
                  <a href={s.creditUrl} target="_blank" rel="noreferrer" className="link">
                    {s.creditAuthor}
                  </a>
                  ，
                  <a href={s.licenseUrl} target="_blank" rel="noreferrer license" className="link">
                    {s.license}
                  </a>
                  ）
                </span>
              ))}
              。短片封面中的平板与手机画面为本站界面截图：平板画面含巴黎实拍静帧（
              <a href={EDITORIAL_CREDITS[1].url} target="_blank" rel="noreferrer" className="link">
                Mixkit
              </a>
              ，
              <a href={EDITORIAL_CREDITS[1].licenseUrl} target="_blank" rel="noreferrer license" className="link">
                {EDITORIAL_CREDITS[1].license}
              </a>
              ），手机画面含伊亚小镇照片（
              <a href={EDITORIAL_CREDITS[2].url} target="_blank" rel="noreferrer" className="link">
                TomasEE
              </a>
              ，
              <a href={EDITORIAL_CREDITS[2].licenseUrl} target="_blank" rel="noreferrer license" className="link">
                {EDITORIAL_CREDITS[2].license}
              </a>
              ）。短片底图取自吴哥寺日出（R0032）。完整来源见
              <Link to="/about#media" className="link">
                关于此程 · 多媒体署名
              </Link>
              。
            </p>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {[...home.cities.slice(0, 12).map((c) => c.image), ...LANDMARKS.map((s) => s.photo)]
                .filter((item, i, list) => list.findIndex((x) => x.pageUrl === item.pageUrl) === i)
                .map((item) => (
                  <li key={item.pageUrl}>
                    <Credit photo={item} />
                  </li>
                ))}
            </ul>
          </div>
        </details>
      </section>
    </>
  )
}
