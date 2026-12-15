// 品牌标识：小组作业 1 原版图标（《第五小组-作业1.docx》图表 1，深绿圆角底 + 浅绿世界地图圆盘 + 行李箱 + 橙色目的地圆点）
// 搭配画册风格“此程 Tripscape”中英字标（支持深浅背景自适应，保留原版图标不改色）。

export function LogoMark({ size = 34 }: { size?: number }) {
  return <img src="/brand/tripscape-mark.webp" width={size} height={size} alt="" aria-hidden="true" className="shrink-0 rounded-[24%]" decoding="async" />
}

/** 横排 Logo：原版图标 + 画册衬线/斜体字标，在透明深色封面、浅色顶栏与深色页脚均清晰呈现 */
export function Logo({ on = 'light', height = 22 }: { on?: 'light' | 'dark' | 'hero'; height?: number }) {
  const iconSize = Math.round(height * 1.72)
  const zhSize = Math.round(height * 1.12)
  const enSize = Math.round(height * 1.18)
  return (
    <span className={`brand-mark inline-flex items-center gap-2.5 leading-none ${on === 'dark' || on === 'hero' ? 'text-white' : 'text-ink'}`}>
      <LogoMark size={iconSize} />
      <span className="inline-flex items-baseline gap-1.5">
        <span className="brand-zh font-bold tracking-[0.04em]" style={{ fontSize: zhSize }}>
          此程
        </span>
        <em lang="en" className="brand-en" style={{ fontSize: enSize }}>
          Tripscape
        </em>
      </span>
    </span>
  )
}
