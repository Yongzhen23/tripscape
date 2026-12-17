export type EmblemKind = 'compass' | 'map' | 'landmarks' | 'compare' | 'search'

/** 极简编辑风双色矢量徽章：森林绿线条 + 薄荷底色 + 品牌暖橙点缀，与全站字体与 Logo 体系一致 */
export function TravelEmblem({ kind }: { kind: EmblemKind }) {
  return (
    <span className="travel-emblem" aria-hidden="true">
      {kind === 'compass' && (
        <svg viewBox="0 0 40 40" fill="none">
          <circle cx="20" cy="20" r="14.5" fill="var(--color-mint)" fillOpacity=".65" stroke="currentColor" strokeWidth="1.5" />
          <path d="M20 7.5v2.2M20 30.3v2.2M7.5 20h2.2M30.3 20h2.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity=".55" />
          <polygon points="26.2,13.8 22.3,22.3 17.7,17.7" fill="var(--color-accent)" />
          <polygon points="13.8,26.2 17.7,17.7 22.3,22.3" fill="currentColor" fillOpacity=".2" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" />
          <circle cx="20" cy="20" r="1.7" fill="white" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      )}
      {kind === 'map' && (
        <svg viewBox="0 0 40 40" fill="none">
          <path
            d="M7.5 11.5 15.5 8.5 24.5 12 32.5 9v19.5l-8 3-9-3.5-8 3V11.5Z"
            fill="var(--color-mint)"
            fillOpacity=".65"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M15.5 8.5V28M24.5 12v19.5" stroke="currentColor" strokeWidth="1.35" opacity=".45" />
          <path d="M11.5 23.5c2.2-1.6 4.4-2.2 6.8-1.4 2.2.7 4.2-.2 6.6-2.4" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.2 2.4" strokeLinecap="round" />
          <circle cx="27.8" cy="16.5" r="2.6" fill="var(--color-accent)" />
        </svg>
      )}
      {kind === 'landmarks' && (
        <svg viewBox="0 0 40 40" fill="none">
          <rect x="7" y="9" width="26" height="22" rx="4.5" fill="var(--color-mint)" fillOpacity=".62" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="26.5" cy="15.5" r="2.6" fill="var(--color-accent)" />
          <path
            d="M8 27.5 15.6 18.6a1.4 1.4 0 0 1 2.2.05L22.5 24.4l2.7-3.1a1.35 1.35 0 0 1 2.08.05L32.2 27.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {kind === 'compare' && (
        <svg viewBox="0 0 40 40" fill="none">
          <rect x="7.5" y="12.5" width="16" height="19.5" rx="3" fill="white" stroke="currentColor" strokeWidth="1.45" opacity=".55" />
          <rect x="15.5" y="8" width="17" height="22" rx="3.2" fill="var(--color-mint)" fillOpacity=".82" stroke="currentColor" strokeWidth="1.5" />
          <path d="M19.5 15.5h9M19.5 20h6.5M19.5 24.5h4.5" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M27.2 8v6.2l-2-1.4-2 1.4V8" fill="var(--color-accent)" />
        </svg>
      )}
      {kind === 'search' && (
        <svg viewBox="0 0 40 40" fill="none">
          <circle cx="18.5" cy="18.5" r="10.5" fill="var(--color-mint)" fillOpacity=".68" stroke="currentColor" strokeWidth="1.5" />
          <path d="m26.2 26.2 5.6 5.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M18.5 12.6a4.4 4.4 0 0 1 4.4 4.4c0 2.9-4.4 7.2-4.4 7.2S14.1 19.9 14.1 17a4.4 4.4 0 0 1 4.4-4.4Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
            fill="white"
          />
          <circle cx="18.5" cy="16.9" r="1.7" fill="var(--color-accent)" />
        </svg>
      )}
    </span>
  )
}
