import { Link } from 'react-router-dom'
import { Logo } from './Logo'

const cols = [
  {
    title: '查找',
    links: [
      { to: '/find', label: '帮我找目的地' },
      { to: '/destinations', label: '浏览目的地' },
      { to: '/attractions', label: '浏览景点' },
      { to: '/globe', label: '地球仪' },
    ],
  },
  {
    title: '工具',
    links: [
      { to: '/compare', label: '目的地对比' },
      { to: '/favorites', label: '我的收藏' },
      { to: '/search', label: '直接搜索' },
    ],
  },
  {
    title: '关于',
    links: [
      { to: '/about', label: '关于此程' },
      { to: '/about#sources', label: '来源核实与更新原则' },
      { to: '/about#credits', label: '图片、地图与字体署名' },
    ],
  },
]

/** G6 全局页脚：重申不提供商业推广与预订交易，链接 P7 */
export function Footer() {
  return (
    <footer data-block="G6" className="bg-night text-white">
      <div className="container-page grid grid-cols-2 gap-x-5 gap-y-8 py-10 md:grid-cols-12 md:py-14">
        <div className="col-span-2 md:col-span-5">
          <Logo on="dark" />
          <p className="mt-5 max-w-[30em] text-sm leading-relaxed text-white/80">
            此程提供中立的旅行资料，不做商业推广，不提供预订交易。预约与购票请前往景点详情页的“官方入口”。
          </p>
          <p className="mt-4 text-[13px] text-white/65">北京大学信息管理系《信息架构设计与实践》第五小组 · 课程作业</p>
        </div>
        {cols.map((c, i) => (
          <div key={c.title} className={i === 2 ? 'col-span-2 md:col-span-3' : 'md:col-span-2'}>
            <h2 className="font-cond text-sm text-white/65">{c.title}</h2>
            <ul className="mt-3 text-[14px]">
              {c.links.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="inline-flex min-h-11 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-5 text-[13px] leading-relaxed text-white/65">
          图片来自 Wikimedia Commons（各自 CC 许可，署名见图片旁与“关于此程”）；地图底图 Natural Earth（公有领域）；文字摘要来自维基百科 / 维基导游（CC BY-SA 4.0）；住宿点 © OpenStreetMap contributors（ODbL）。收藏、对比和反馈只保存在本机浏览器。
        </p>
      </div>
    </footer>
  )
}
