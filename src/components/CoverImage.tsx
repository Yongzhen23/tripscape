import { useState, type ComponentProps } from 'react'

type Props = Pick<ComponentProps<'img'>, 'width' | 'height' | 'className' | 'style' | 'fetchPriority' | 'loading' | 'decoding'> & {
  src: string
  alt: string
}

/** 封面和十景静帧均有同名 JPEG。不支持 AVIF 的浏览器直接选 JPEG，加载或解码失败时也回退一次。 */
export function CoverImage({ src, alt, ...props }: Props) {
  const [fallback, setFallback] = useState(false)
  return (
    <picture className="contents">
      {!fallback && <source type="image/avif" srcSet={src} />}
      <img {...props} src={src.replace(/\.avif$/, '.jpg')} alt={alt} onError={() => setFallback(true)} />
    </picture>
  )
}
