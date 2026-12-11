import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Landmark, Map, Search } from 'lucide-react'
import { destinations } from '../data/destinations'
import { attractionBySlug, attractions } from '../data/attractions'
import { Carousel } from '../components/Carousel'
import { AttractionCard, DestinationCard } from '../components/Cards'
import { SearchBox } from '../components/SearchBox'
import { SectionTitle } from '../components/ui'
import { useDocumentTitle } from '../lib/nav'

// P0-B4：按景观类型各取一个代表景点（自然景观 / 古代建筑 / 遗址遗迹 / 现代建筑）
const featured = ['huangshan', 'palace-museum', 'machu-picchu', 'sydney-opera-house'].map((s) => attractionBySlug[s])

const entries = [
  { to: '/find', icon: Compass, title: '帮我找目的地', text: '还没定去哪儿：填旅行预算、天数、出行月份和兴趣标签，得到带推荐依据的候选目的地。', accent: true },
  { to: '/destinations', icon: Map, title: '浏览目的地', text: `按国家/地区和旅行主题，看看已收录的 ${destinations.length} 个城市目的地。` },
  { to: '/attractions', icon: Landmark, title: '浏览景点', text: `按景观类型浏览 ${attractions.length} 处景点，如山岳景观、宫殿建筑、古城遗址。` },
]

/** P0 首页 */
export default function Home() {
  useDocumentTitle('')
  return (
    <>
      {/* P0-B1 定位简介与四大任务入口区 */}
      <section data-block="P0-B1" className="border-b border-line bg-[linear-gradient(180deg,#ffffff_0%,#f6faf8_100%)]">
        <div className="container-page pt-10 pb-12 md:pt-16 md:pb-16">
          <p className="enter eyebrow">中立查阅 · 无广告推广 · 不提供预订交易</p>
          <h1 className="enter-2 mt-3 text-balance text-[30px] leading-[1.25] font-bold tracking-tight md:text-[42px]">
            旅行目的地与景点资料，<span className="text-brand">每条注明来源</span>
          </h1>
          <p className="enter-3 mt-4 max-w-[40em] text-[16px] leading-relaxed text-ink-2 md:text-[17px]">
            收录全球 {destinations.length} 个城市目的地和 {attractions.length} 处景点：概况、适宜月份、参考费用（估算）、交通与住宿，北京、罗马、悉尼、巴黎、新加坡另有小组整理的详细内容。没定去处，可以按条件找候选；已有目标，直接搜索名称或别称。
          </p>

          <ul className="enter-3 mt-9 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 nav:grid-cols-4">
            {entries.map((e) => (
              <li key={e.to}>
                <Link to={e.to} className="card card-link group flex h-full flex-col gap-3 p-5">
                  <span className={`grid size-10 place-items-center rounded-lg ${e.accent ? 'bg-accent text-ink' : 'bg-mint text-brand'}`}>
                    <e.icon size={20} aria-hidden="true" />
                  </span>
                  <span className="flex items-center gap-1.5 text-[17px] font-bold">
                    {e.title}
                    <ArrowRight size={16} aria-hidden="true" className="text-ink-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </span>
                  <span className="text-[14px] leading-relaxed text-ink-2">{e.text}</span>
                </Link>
              </li>
            ))}
            <li className="card flex flex-col gap-3 p-5">
              <span className="grid size-10 place-items-center rounded-lg bg-mint text-brand">
                <Search size={20} aria-hidden="true" />
              </span>
              <span className="text-[17px] font-bold">直接搜索</span>
              <span className="text-[14px] leading-relaxed text-ink-2">已有目标：输入国家、城市或景点名，别称和外文名也能找到，如“兵马俑”“Colosseum”。</span>
              <SearchBox className="mt-auto" placeholder="城市或景点" />
            </li>
          </ul>
        </div>
      </section>

      <div className="container-page space-y-16 pt-12 md:space-y-20 md:pt-16">
        <Carousel />

        {/* P0-B3 精选目的地列表入口区 */}
        <section data-block="P0-B3" aria-labelledby="featured-destinations">
          <SectionTitle
            id="featured-destinations"
            title="已收录的目的地"
            sub="目的地概况、市内交通和特色美食各一项素材（R0046–R0060）。"
            aside={
              <Link to="/destinations" className="link text-[14.5px] font-medium">
                查看全部目的地
              </Link>
            }
          />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {destinations.map((d) => (
              <li key={d.slug}>
                <DestinationCard d={d} compact />
              </li>
            ))}
          </ul>
        </section>

        {/* P0-B4 代表性景点列表入口区 */}
        <section data-block="P0-B4" aria-labelledby="featured-attractions">
          <SectionTitle
            id="featured-attractions"
            title="按景观类型看代表景点"
            sub="自然景观、古代建筑、遗址遗迹、现代建筑各选一处。"
            aside={
              <Link to="/attractions" className="link text-[14.5px] font-medium">
                浏览全部 {attractions.length} 个景点
              </Link>
            }
          />
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((a) => (
              <li key={a.slug}>
                <AttractionCard a={a} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
