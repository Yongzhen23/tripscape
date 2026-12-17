import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDown, ArrowRight, BookOpen, ChevronRight, Play, X } from 'lucide-react'
import home from '../data/generated/home.json'
import { Logo } from '../components/Logo'
import { SoundWave } from '../components/SoundPlayer'
import { TravelEmblem, type EmblemKind } from '../components/TravelEmblem'
import { FilmShowcase } from '../components/FilmShowcase'
import { scrollToInlineFilm } from '../lib/film'
import { enterSiteWithSound, toggleSound, useSound } from '../lib/sound'
import { openManual, resetHeroStage, uiStore } from '../lib/store'
import { useDocumentTitle } from '../lib/nav'

// 文案取自小组「十景高清预览」HTML 指南页；城市与地标数量按本站实际数据显示（原稿为该版本的 60 城 / 135 处）
const CHOICES: readonly { title: string; hint: string; to: string; emblem: EmblemKind }[] = [
  {
    title: '还没定好去哪',
    hint: `先逛遍六大洲 ${home.counts.cities} 座城与 ${home.counts.attractions} 处地标，或按预算、天数和时节筛出候选地。`,
    to: '/',
    emblem: 'compass',
  },
  {
    title: '心里已有目标',
    hint: '直接搜一座城或一处景点，核实交通、花销与官方入口。',
    to: '/search',
    emblem: 'search',
  },
]

/** 开场双栏邀请与使用指南页（/guide）：左栏指南入口、两条去路与入站音乐开关，右栏圣托里尼画意与 88 秒发布短片 */
export default function Guide() {
  useDocumentTitle('使用指南')
  const navigate = useNavigate()
  const { enabled, requested, playing, failed } = useSound()
  const ui = uiStore.use()
  const blocked = Boolean(ui.manual || ui.assistant || ui.feedback || ui.auth)
  const armed = enabled && !failed

  // 与 HTML 版一致：经过指南页后，首页重新从短片封面开始
  useEffect(resetHeroStage, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !blocked && !document.querySelector('dialog[open]')) {
        enterSiteWithSound()
        navigate('/')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [blocked, navigate])

  return (
    <div className="guide-page">
      <section className="arrival" aria-labelledby="arrival-title">
      <div className="letter">
        <div className="welcome-brand">
          <Link to="/" onClick={enterSiteWithSound} aria-label="此程 Tripscape 首页" className="brand-link">
            <Logo height={23} />
          </Link>
        </div>

        <div className="invitation">
          <button type="button" className="help-open" aria-haspopup="dialog" onClick={openManual}>
            <BookOpen size={21} strokeWidth={1.6} aria-hidden="true" />
            <span>使用指南</span>
            <em aria-hidden="true" lang="en">
              Travel Guide
            </em>
            <ChevronRight size={17} aria-hidden="true" />
          </button>
          <h1 id="arrival-title">
            旅行者，<span>你好。</span>
          </h1>
          <p>出发前最耗神的，往往不是买票，是在广告和零散攻略里挑出真正想去的地方。</p>
          <p className="welcome-promise">此程只做一件事：把一座城的时节、花销、交通和可靠出处理清楚，剩下的交给你决定。</p>
          <div className="entry-choices">
            {CHOICES.map(({ title, hint, to, emblem }) => (
              <Link key={to} to={to} onClick={enterSiteWithSound} className="entry-row">
                <TravelEmblem kind={emblem} />
                <span>
                  <strong>{title}</strong>
                  <small>{hint}</small>
                </span>
                <ArrowRight size={22} strokeWidth={1.6} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>

        <div className="letter-foot">
          <button
            type="button"
            className={`music-choice ${playing ? 'sounding' : ''}`}
            aria-pressed={armed}
            aria-label={`${armed ? '关闭' : '开启'}${requested ? '随行音乐' : '入站音乐'}《沿海慢行》`}
            onClick={() => toggleSound(true)}
          >
            <SoundWave />
            <span>{requested ? '随行音乐' : '入站音乐'}</span>
            <span className="sound-switch" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="arrival-visual dark-section">
        <img
          className="coast"
          src="/media/editorial/santorini.avif"
          alt="希腊圣托里尼的蓝顶白屋、海湾与帆船，AI 创作"
          fetchPriority="high"
        />
        <button
          type="button"
          className="play-launch"
          onClick={() => scrollToInlineFilm(true)}
          aria-label="下滑观看此程发布短片"
        >
          <span className="seal-play">
            <Play size={22} fill="currentColor" aria-hidden="true" />
          </span>
          <span className="launch-caption">
            <strong>观看此程短片</strong>
            <small lang="en">
              Tripscape Film <i aria-hidden="true" /> 01:28
            </small>
            <span className="launch-scroll-hint">
              <span>下滑观看</span>
              <ArrowDown size={13} aria-hidden="true" />
            </span>
          </span>
        </button>
        <small className="cover-note">圣托里尼 · AI 创作</small>
      </div>

      <Link
        to="/"
        onClick={enterSiteWithSound}
        className="skip-guide"
        aria-label="关闭使用指南，进入首页"
        title="关闭指南，进入首页"
      >
        <X size={20} />
      </Link>
    </section>

    <FilmShowcase variant="guide" onNavigate={enterSiteWithSound} />
    </div>
  )
}
