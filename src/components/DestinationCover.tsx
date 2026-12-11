import type { Destination } from '../data/types'
import { photos } from '../data/photos'
import { Photo } from './Photo'

/**
 * 目的地封面：北京 / 罗马 / 悉尼借用关联景点照片（详情页标注作者与许可）；
 * 巴黎 / 新加坡没有图片素材，用品牌色排版封面（城市名 + 外文名 + 国家），不使用生成或来源不明的图片。
 */
export function DestinationCover({ d, className = '', sizes, eager }: { d: Destination; className?: string; sizes?: string; eager?: boolean }) {
  const photo = d.coverPhotoId ? photos[d.coverPhotoId] : null
  if (photo) return <Photo photo={{ ...photo, alt: `${d.name}：${photo.alt}` }} className={className} sizes={sizes} eager={eager} />
  return (
    <div className={`@container relative overflow-hidden bg-brand text-white ${className}`} role="img" aria-label={`${d.name}（${d.country}）排版封面，暂无城市图片素材`}>
      <svg className="absolute inset-0 h-full w-full opacity-[0.16]" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 400 300">
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`h${i}`} x1="0" x2="400" y1={i * 37.5} y2={i * 37.5} stroke="#A8E1C4" strokeWidth="0.8" />
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={`v${i}`} y1="0" y2="300" x1={i * 40} x2={i * 40} stroke="#A8E1C4" strokeWidth="0.8" />
        ))}
      </svg>
      <div className="zoom-img absolute inset-0 flex flex-col justify-between p-[min(20px,8cqw)]">
        <span className="text-[min(12px,7cqw)] font-medium tracking-wide text-mint-200">
          {d.country} · {d.continent}
        </span>
        <div>
          <span className="block text-[min(44px,22cqw)] leading-none font-bold tracking-tight">{d.name}</span>
          <span className="mt-2 block text-[min(15px,7cqw)] font-medium text-mint-200 uppercase tracking-[0.2em]">{d.latin}</span>
        </div>
      </div>
      <span className="absolute top-[min(20px,8cqw)] right-[min(20px,8cqw)] size-2.5 rounded-full bg-accent" aria-hidden="true" />
    </div>
  )
}
