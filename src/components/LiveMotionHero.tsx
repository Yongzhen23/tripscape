import type { ReactNode } from 'react'

export interface HeroImage {
  src: string
  srcSet?: string
  alt: string
  focus?: string
}

/** 封面仅渲染一次照片和正文。动画只作用于照片，让标题、控件与署名始终在正常文档流中。 */
export function LiveMotionHero({ image, block, children, className }: {
  image: HeroImage | null
  block: string
  children: ReactNode
  className: string
}) {
  return (
    <section data-block={block} className={`photo-hero dark-section ${className}`}>
      {image && (
        <img
          key={image.src}
          className="hero-photo"
          src={image.src}
          srcSet={image.srcSet}
          sizes="100vw"
          alt={image.alt}
          fetchPriority="high"
          style={{ objectPosition: image.focus }}
        />
      )}
      <div className="container-page">{children}</div>
    </section>
  )
}
