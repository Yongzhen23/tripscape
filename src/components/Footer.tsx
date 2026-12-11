import { Link } from 'react-router-dom'
import { Logo } from './Logo'

/** G6 全局页脚：重申不提供商业推广与预订交易，链接 P7 */
export function Footer() {
  return (
    <footer data-block="G6" className="mt-20 border-t border-line bg-surface">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-[30em] text-[14px] leading-relaxed text-ink-2">
            此程 Tripscape 专注旅行目的地发现与中立信息查阅，<strong className="font-semibold text-ink">不提供商业推广与预订交易</strong>。景点的预约和购票请通过各页面的“官方入口”前往官方页面办理。
          </p>
        </div>
        <div>
          <h2 className="text-[14px] font-bold">关于本站</h2>
          <ul className="mt-3 space-y-2 text-[14px] text-ink-2">
            <li>
              <Link to="/about" className="hover:text-ink hover:underline underline-offset-2">
                关于此程
              </Link>
            </li>
            <li>
              <Link to="/about#sources" className="hover:text-ink hover:underline underline-offset-2">
                来源核实与更新原则
              </Link>
            </li>
            <li>
              <Link to="/about#credits" className="hover:text-ink hover:underline underline-offset-2">
                图片署名与使用许可
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-[14px] font-bold">课程作业演示站</h2>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-2">北京大学信息管理系《信息架构设计与实践》第五小组。收藏、对比和反馈只保存在当前设备的浏览器中。</p>
        </div>
      </div>
      <div className="border-t border-line">
        <p className="container-page py-4 text-[12.5px] text-ink-3">景观图片来自 Wikimedia Commons，按各自的 CC 许可使用，署名见图片下方与“关于此程”。文字资料为小组依据所列来源整理。</p>
      </div>
    </footer>
  )
}
