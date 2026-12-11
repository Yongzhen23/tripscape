// 品牌标识：小组作业 1 原版 Logo（《第五小组-作业1.docx》“名称、logo 与设计说明”一节，图表 1，
// 原文件 word/media/image2.png）。图标（深绿圆角底 + 浅绿世界地图圆盘 + 行李箱 + 点状路线 + 橙色目的地圆点）
// 与字标“此程 Tripscape”（i 的圆点为橙色）均按原图裁切、压缩为 webp 使用，未重绘、未改色。
// 资源：public/brand/tripscape-mark.webp、tripscape-wordmark.webp（原图另存 tripscape-logo-original.webp）。

export function LogoMark({ size = 34 }: { size?: number }) {
  return <img src="/brand/tripscape-mark.webp" width={size} height={size} alt="" aria-hidden="true" className="shrink-0" decoding="async" />
}

/** 横排 Logo：原版图标 + 原版字标。on="dark" 时把原版字标放在浅色底片上，保证在深色区域也不改动原色 */
export function Logo({ on = 'light', height = 22 }: { on?: 'light' | 'dark'; height?: number }) {
  const word = (
    <img src="/brand/tripscape-wordmark.webp" alt="此程 Tripscape" height={height} width={Math.round((height * 587) / 96)} style={{ height, width: 'auto' }} decoding="async" />
  )
  return (
    <span className={`inline-flex items-center gap-2.5 ${on === 'dark' ? 'rounded-[4px] bg-[#fbfaf6] py-1.5 pr-3 pl-1.5' : ''}`}>
      <LogoMark size={Math.round(height * 1.6)} />
      {word}
    </span>
  )
}
