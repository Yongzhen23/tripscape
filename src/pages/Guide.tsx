import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Info, Play, X } from 'lucide-react'
import { Logo } from '../components/Logo'
import { SoundWave } from '../components/SoundPlayer'
import { enterSiteWithSound, toggleSound, useSound } from '../lib/sound'
import { openFilm, openManual, uiStore } from '../lib/store'
import { useDocumentTitle } from '../lib/nav'

const CHOICES = [
  {
    title: '自由浏览',
    hint: '从首页出发，去看山海与灯火。',
    to: '/',
    art: 'art-0',
  },
  {
    title: '已有目的地',
    hint: '搜一座城，看看怎么去、怎么玩。',
    to: '/search',
    art: 'art-2',
  },
] as const

/** 开场双栏邀请与使用指南页（/guide）：左栏水彩入口与入站音乐开关，右栏海岸画意与 36 秒发布短片 */
export default function Guide() {
  useDocumentTitle('使用指南')
  const navigate = useNavigate()
  const { enabled, requested, playing, failed } = useSound()
  const ui = uiStore.use()
  const blocked = Boolean(ui.film || ui.manual || ui.assistant || ui.feedback)
  const armed = enabled && !failed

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
    <section className="arrival" aria-labelledby="arrival-title">
      <div className="letter">
        <div className="welcome-brand">
          <Link to="/" onClick={enterSiteWithSound} aria-label="此程 Tripscape 首页" className="brand-link">
            <Logo height={23} />
          </Link>
        </div>

        <div className="invitation">
          <div className="guide-label">
            <span aria-hidden="true" />
            使用指南
            <em lang="en">Travel Guide</em>
          </div>
          <h1 id="arrival-title">
            下一程，<span>去哪里？</span>
          </h1>
          <p>
            按季节、天数和预算，挑一个适合你的目的地。
            <br className="letter-break" />
            点亮爱心，收藏沿途的风景。选两三座城，比比花费。
          </p>
          <div className="entry-choices">
            {CHOICES.map(({ title, hint, to, art }) => (
              <Link key={to} to={to} onClick={enterSiteWithSound} className="entry-row">
                <span className={`desk-art ${art}`} aria-hidden="true" />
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
          <button type="button" className="help-open" onClick={openManual}>
            <Info size={16} aria-hidden="true" />
            <span>查看详细说明</span>
          </button>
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
          src="/media/editorial/coast.avif"
          alt="海湾与山城的旅行插画，由 AI 创作"
          fetchPriority="high"
        />
        <button type="button" className="play-launch" onClick={openFilm} aria-label="观看此程发布短片">
          <span className="seal-play">
            <Play size={22} fill="currentColor" aria-hidden="true" />
          </span>
          <span className="launch-caption">
            <strong>观看此程短片</strong>
            <small lang="en">
              Tripscape Film <i aria-hidden="true" /> 00:36
            </small>
          </span>
        </button>
        <small className="cover-note">海岸意象 · AI 创作</small>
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
  )
}
