import { useLayoutEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Play, X } from 'lucide-react'
import { FILM_SECTION_ID, scrollToInlineFilm } from '../lib/film'
import { closeManual } from '../lib/store'

/** 此程使用指南弹窗：手风琴式快速说明，连接各核心功能入口 */
export function ManualDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="manual-dialog-title"
      className="travel-dialog manual-dialog"
      onCancel={closeManual}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeManual()
      }}
    >
      <div className="dialog-top">
        <h2 id="manual-dialog-title">此程使用指南</h2>
        <button type="button" aria-label="关闭使用指南" onClick={closeManual}>
          <X size={18} />
        </button>
      </div>
      <div className="manual-list">
        <details open>
          <summary>还没想好去哪里？</summary>
          <p>
            点<Link to="/" onClick={closeManual}>还没定好去哪</Link>，从首页的十处实拍风景出发；打开
            <Link to="/destinations" onClick={closeManual}>浏览目的地</Link>或
            <Link to="/globe" onClick={closeManual}>3D 地球仪</Link>，按地区、气候与主题寻找灵感；也可以打开
            <Link to="/find" onClick={closeManual}>帮我找目的地</Link>，按预算、天数、出行月份与兴趣匹配适合你的候选城市。
          </p>
        </details>
        <details>
          <summary>已经有想去的地方？</summary>
          <p>
            前往<Link to="/search" onClick={closeManual}>直接搜索</Link>，输入城市、国家或景点名称（支持别称与外文名，如输入“紫禁城”即可匹配“故宫博物院”）。在任意页面也可以点击右上角放大镜，或按键盘 <kbd className="rounded border border-line-strong bg-white px-1.5 py-0.5 text-xs">/</kbd> 键快速搜索。
          </p>
        </details>
        <details>
          <summary>怎样展开城市资料？</summary>
          <p>
            在城市页点一下标题或右侧的加号，就能展开概况、景点、美食等内容。可以同时展开好几栏，再点标题即可收起。也可以用页内目录直接跳到想看的地方。试试
            <Link to="/destinations/paris#attractions" onClick={closeManual}>巴黎的精选景点</Link>。
          </p>
        </details>
        <details>
          <summary>怎样看风景轮播与短片？</summary>
          <p>
            进入<Link to="/" onClick={closeManual}>首页</Link>，点「播放短片」在页内观看 91 秒发布短片，片下的八个入口可以直达对应功能。想先逛逛，可以点「直接看风景」。左右滑动、按方向键或点缩略图换景，点「静帧」停下来欣赏照片，右上角可全屏查看大图。想再看一遍，点「回看此程短片」。
          </p>
        </details>
        <details>
          <summary>想听音乐，或者安静逛逛？</summary>
          <p>
            <Link to="/guide" onClick={closeManual}>开场指南</Link>底部的「入站音乐」决定进入站点时是否响起《沿海慢行》。浏览途中点击顶部导航栏的声波图标即可暂停或恢复，悬停或展开可调节音量。观看短片或切到后台标签页时，随行音乐会自动停下。{' '}
            <a href="/media/music/credits.txt" target="_blank" rel="noreferrer">配乐手记</a>
          </p>
        </details>
        <details>
          <summary>怎么收藏和对比花费？</summary>
          <p>
            点击卡片或详情页上的爱心即可加入<Link to="/favorites" onClick={closeManual}>我的收藏</Link>；在城市卡片上点击“加入对比”，选定 2 至 3 座城市后进入
            <Link to="/compare" onClick={closeManual}>目的地对比</Link>，调整同行人数与天数即可并排查看适宜月份与当地参考费用（估算，不含跨城往返大交通）。
          </p>
        </details>
        <details>
          <summary>怎样使用 AI 助手与核对出行信息？</summary>
          <p>
            点击右上角「AI 助手」可结合当前正在浏览的城市、景点或筛选条件提问。此程提供中立旅行资料，不提供预订交易；票价与开放时段请以景点详情页“官方入口”的最新公告为准。未登录时收藏、对比和反馈保存在本机浏览器，登录账号后自动同步至云端。
          </p>
        </details>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Link to="/" onClick={closeManual} className="btn btn-primary">
          去首页看看
        </Link>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            closeManual()
            window.setTimeout(() => {
              if (!scrollToInlineFilm(true)) {
                navigate(`/#${FILM_SECTION_ID}`, { state: { autoplayFilm: true } })
              }
            }, 40)
          }}
        >
          <Play size={15} fill="currentColor" aria-hidden="true" />
          观看此程短片
        </button>
      </div>
    </dialog>
  )
}
