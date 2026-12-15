import { useEffect, useRef, useState } from 'react'
import { setSoundVolume, toggleSound, useSound } from '../lib/sound'

export function SoundWave({ className = '' }: { className?: string }) {
  return (
    <span className={`sound-wave ${className}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}

/** 顶部导航随行音乐控制器《沿海慢行》：支持一键静音/恢复、音量调节，播放短片或切后台自动暂停 */
export function SoundPlayer() {
  const { enabled, volume, playing, failed } = useSound()
  const [expanded, setExpanded] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setExpanded(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && rootRef.current?.contains(document.activeElement)) {
        setExpanded(false)
        ;(document.activeElement as HTMLElement | null)?.blur()
      }
    }
    document.addEventListener('click', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const sliderVal = enabled ? volume : 0
  const stateLabel = failed ? '点声波重试' : playing ? '播放中' : '已暂停'

  return (
    <div
      ref={rootRef}
      className={`sound-player ${expanded ? 'expanded' : ''}`}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setExpanded(false)
      }}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) {
          setExpanded(false)
        }
      }}
    >
      <button
        type="button"
        className={`sound-key ${playing ? 'sounding' : ''}`}
        aria-pressed={playing}
        aria-label={`${playing ? '关闭' : '开启'}随行音乐《沿海慢行》`}
        title={`随行音乐《沿海慢行》 · ${stateLabel}`}
        onClick={() => {
          toggleSound(false)
          setExpanded(true)
        }}
      >
        <SoundWave />
      </button>
      <div className="sound-controls" role="group" aria-label="随行音乐音量">
        <div className="track">
          <strong>沿海慢行</strong>
          <span>{stateLabel}</span>
        </div>
        <label htmlFor="tripscape-sound-level">
          <span>音量</span>
          <input
            id="tripscape-sound-level"
            type="range"
            min={0}
            max={100}
            step={1}
            value={sliderVal}
            onChange={(e) => setSoundVolume(Number(e.target.value))}
          />
          <output htmlFor="tripscape-sound-level">{sliderVal}%</output>
        </label>
        <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-[11.5px] text-ink-3">
          <span>看短片时自动暂停</span>
          <a href="/media/music/credits.txt" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-brand">
            配乐手记
          </a>
        </div>
      </div>
    </div>
  )
}
