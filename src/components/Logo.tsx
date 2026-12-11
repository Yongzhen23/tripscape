// 品牌标识：深绿底色 + 浅绿世界地图（经纬线简化）+ 点状路线 + 橙色目的地标记（作业 1 Logo 设计说明）
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="8" fill="#0F6A52" />
      <circle cx="16" cy="16" r="9.5" fill="none" stroke="#A8E1C4" strokeWidth="1.4" opacity=".55" />
      <path d="M16 6.5c-3 2.6-3 16.4 0 19M16 6.5c3 2.6 3 16.4 0 19M6.8 13h18.4M6.8 19h18.4" fill="none" stroke="#A8E1C4" strokeWidth="1.1" opacity=".45" />
      <path d="M6 17.5c3-1.2 5.2-.6 7 .8 2 1.5 4.3 2 7.2.6" fill="none" stroke="#E6F5EE" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="0.1 3.2" />
      <path d="M23 8.2a3.4 3.4 0 0 0-3.4 3.4c0 2.5 3.4 5.6 3.4 5.6s3.4-3.1 3.4-5.6A3.4 3.4 0 0 0 23 8.2z" fill="#F28524" />
      <circle cx="23" cy="11.6" r="1.2" fill="#0F6A52" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex items-baseline gap-1.5 leading-none">
        <span className="text-[19px] font-bold tracking-tight text-ink">此程</span>
        <span className="text-[15px] font-semibold tracking-tight text-brand">Tripscape</span>
      </span>
    </span>
  )
}
