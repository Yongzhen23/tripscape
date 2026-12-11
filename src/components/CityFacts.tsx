// 城市要点的小部件（地球仪面板、3D 沙盘玻璃面板、P2.1 共用）：适宜月份条、气候小图、参考费用一行。
// 数据只来自数据集：适宜月份依据 Open-Meteo 2015–2024 月均值推导（不是实时天气）；费用为 World Bank 价格水平估算。
import { useState } from 'react'
import type { CostEstimate, Destination } from '../data/types'

const M = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']

/** 12 个月的条带，适宜月份实心 */
export function MonthStrip({ months, tone = 'ink' }: { months: number[]; tone?: 'ink' | 'light' }) {
  const on = new Set(months)
  return (
    <div>
      <ol className="grid grid-cols-12 gap-[3px]" aria-label={`适宜月份：${months.length ? months.map((m) => `${m}月`).join('、') : '无'}`}>
        {M.map((m, i) => (
          <li key={m} className="flex flex-col items-center gap-1" aria-hidden="true">
            <span className={`h-1.5 w-full rounded-[1px] ${on.has(i + 1) ? 'bg-brand' : tone === 'light' ? 'bg-white/20' : 'bg-ink/10'}`} />
            <span className={`num text-[12px] leading-none ${on.has(i + 1) ? (tone === 'light' ? 'text-white' : 'text-ink') : tone === 'light' ? 'text-white/45' : 'text-ink-3'}`}>{m}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * 气候小图：上为月均气温折线、下为月降水柱（两个独立刻度的小倍数，不做双轴），共用月份横轴；
 * 适宜月份用浅底色带标出。悬停或聚焦某月显示该月数值。完整数表见 P2.1 的“适宜月份”表格。
 */
export function ClimateChart({ d, tone = 'ink', width = 300 }: { d: Destination; tone?: 'ink' | 'light'; width?: number }) {
  const [hi, setHi] = useState<number | null>(null)
  const c = d.climate
  if (!c) return null
  const months = new Set(d.suitableMonths?.months ?? [])
  const W = width
  const pad = 4
  const colW = (W - pad * 2) / 12
  const tH = 54
  const pH = 34
  const temps = c.monthlyMeanTempC
  const prec = c.monthlyPrecipMm
  const tMin = Math.min(...temps, 0)
  const tMax = Math.max(...temps, 1)
  const pMax = Math.max(...prec, 1)
  const x = (i: number) => pad + colW * i + colW / 2
  const ty = (t: number) => 8 + (1 - (t - tMin) / (tMax - tMin || 1)) * (tH - 16)
  const ink = tone === 'light' ? '#f3f1ea' : '#1a1d1b'
  const muted = tone === 'light' ? 'rgba(243,241,234,.55)' : '#646a65'
  const band = tone === 'light' ? 'rgba(185,216,200,.16)' : 'rgba(15,106,82,.09)'
  const bar = tone === 'light' ? 'rgba(170,196,206,.75)' : '#8ea7ae'
  const line = temps.map((t, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${ty(t).toFixed(1)}`).join('')
  const i = hi
  return (
    <figure className="m-0">
      <div className="mb-1 flex items-baseline justify-between text-[12px]" style={{ color: muted }}>
        <span>月均气温 °C</span>
        <span className="num" aria-live="polite" style={{ color: ink }}>
          {i !== null ? `${i + 1} 月 · ${Math.round(temps[i])}°C · ${prec[i]} 毫米` : `${Math.round(Math.min(...temps))}–${Math.round(Math.max(...temps))}°C`}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${tH + pH + 22}`} width="100%" role="img" aria-label={`${d.name}各月平均气温 ${temps.map((t) => Math.round(t)).join('、')} 摄氏度；月降水量 ${prec.join('、')} 毫米`} onMouseLeave={() => setHi(null)}>
        {temps.map((_, k) => months.has(k + 1) && <rect key={`b${k}`} x={pad + colW * k} y={0} width={colW} height={tH + pH + 6} fill={band} />)}
        <path d={line} fill="none" stroke={ink} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {i !== null && <circle cx={x(i)} cy={ty(temps[i])} r={4} fill={ink} stroke={tone === 'light' ? '#121815' : '#fbfaf6'} strokeWidth={2} />}
        <line x1={pad} x2={W - pad} y1={tH + pH + 6} y2={tH + pH + 6} stroke={muted} strokeWidth={1} opacity={0.5} />
        {prec.map((p, k) => {
          const h = Math.max(1.5, (p / pMax) * pH)
          return <rect key={`p${k}`} x={x(k) - colW * 0.28} y={tH + pH + 6 - h} width={colW * 0.56} height={h} rx={1.5} fill={bar} opacity={i === null || i === k ? 1 : 0.55} />
        })}
        {M.map((m, k) => (
          <text key={m} x={x(k)} y={tH + pH + 20} textAnchor="middle" fontSize={11} fill={months.has(k + 1) ? ink : muted} fontFamily="var(--font-serif)">
            {m}
          </text>
        ))}
        {/* 悬停热区（整列） */}
        {M.map((m, k) => (
          <rect key={`h${m}`} x={pad + colW * k} y={0} width={colW} height={tH + pH + 22} fill="transparent" onMouseEnter={() => setHi(k)} onTouchStart={() => setHi(k)} />
        ))}
      </svg>
      <figcaption className="mt-1 flex justify-between text-[12px]" style={{ color: muted }}>
        <span>月降水（柱）</span>
        <span>底色为适宜月份</span>
      </figcaption>
    </figure>
  )
}

export function costText(cost: CostEstimate | null) {
  if (!cost) return null
  return `${cost.dailyLow.toLocaleString('zh-CN')}–${cost.dailyHigh.toLocaleString('zh-CN')}`
}
