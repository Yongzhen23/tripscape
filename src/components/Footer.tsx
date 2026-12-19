import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from './Logo'
import { FILM_SECTION_ID, scrollToInlineFilm } from '../lib/film'
import { findStore, openAssistant, openFeedback, openManual } from '../lib/store'

/** G6 全局页脚：融合画册版功能入口与主站中立声明、多媒体署名 */
export function Footer() {
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const goFilm = () => {
    if (!scrollToInlineFilm(true)) {
      navigate(`/#${FILM_SECTION_ID}`, { state: { autoplayFilm: true } })
    }
  }

  const askAssistant = () => {
    const [, type, slug] = pathname.split('/')
    if (slug && (type === 'destinations' || type === 'attractions')) {
      openAssistant({ kind: type === 'destinations' ? 'destination' : 'attraction', slug })
    } else {
      const { draft, submitted } = findStore.get()
      openAssistant({ kind: 'find', conditions: pathname === '/find/results' && submitted ? submitted : draft })
    }
  }

  return (
    <footer data-block="G6" className="bg-night text-white">
      <div className="container-page grid grid-cols-2 gap-x-6 gap-y-8 py-11 md:grid-cols-12 md:py-14">
        <div className="col-span-2 md:col-span-5">
          <Logo on="dark" height={23} />
          <p className="mt-4 max-w-[30em] text-[14.5px] leading-relaxed text-white/80">
            从一次心动，到选好下一站。此程提供独立、中立的旅行资料，不做商业推广，不提供预订交易。参观与预约请以官方页面为准。
          </p>
          <p className="mt-4 text-[13px] text-white/60">北京大学信息管理系《信息架构设计与实践》第五小组 · 课程作业</p>
        </div>

        <div className="md:col-span-2">
          <h2 className="text-sm font-medium text-[#f0d9af]">发现旅途</h2>
          <ul className="mt-3 text-[14px]">
            {[
              { to: '/find', label: '帮我找目的地' },
              { to: '/destinations', label: '浏览目的地' },
              { to: '/attractions', label: '浏览景点' },
              { to: '/globe', label: '3D 地球仪' },
            ].map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2">
          <h2 className="text-sm font-medium text-[#f0d9af]">工具与短片</h2>
          <ul className="mt-3 text-[14px]">
            {[
              { to: '/compare', label: '目的地对比' },
              { to: '/favorites', label: '我的收藏' },
              { to: '/search', label: '直接搜索' },
              { to: '/install', label: '下载与安装此程' },
            ].map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={goFilm}
                className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9"
              >
                观看此程短片
              </button>
            </li>
          </ul>
        </div>

        <div className="col-span-2 md:col-span-3">
          <h2 className="text-sm font-medium text-[#f0d9af]">关于与帮助</h2>
          <ul className="mt-3 text-[14px]">
            <li>
              <Link to="/guide" className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9">
                网站使用指南
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={openManual}
                className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9"
              >
                快速使用说明
              </button>
            </li>
            <li>
              <Link to="/about" className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9">
                关于此程与来源原则
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={askAssistant}
                className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9"
              >
                AI 旅行助手
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => openFeedback(document.title.split(' · ')[0] || '此程')}
                className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:text-white hover:underline md:min-h-9"
              >
                反馈与资料纠错
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-5 text-[12.5px] leading-relaxed text-white/65">
          <p>
            景观照片来自 Wikimedia Commons（CC 许可）；地图底图 Natural Earth；文字摘要来自维基百科 / 维基导游（CC BY-SA 4.0）；住宿点 © OpenStreetMap contributors。
          </p>
          <p className="flex flex-wrap gap-x-3 gap-y-1">
            <span>圣托里尼意象由 AI 辅助创作</span>
            <span>·</span>
            <a href="/media/motion/sources.txt" target="_blank" rel="noreferrer" className="underline underline-offset-3 hover:text-white">
              轮播实拍来源
            </a>
            <span>·</span>
            <a href="/media/film/launch-credits.txt" target="_blank" rel="noreferrer" className="underline underline-offset-3 hover:text-white">
              短片署名
            </a>
            <span>·</span>
            <a href="/media/music/credits.txt" target="_blank" rel="noreferrer" className="underline underline-offset-3 hover:text-white">
              随行音乐
            </a>
            <span>·</span>
            <Link to="/about#assets" className="underline underline-offset-3 hover:text-white">
              字体与素材清单
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
