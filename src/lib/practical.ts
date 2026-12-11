// 完整实用信息（P2.1-B7 / B8：Wikivoyage 章节原文、OSM 住宿点列表等）按城市从 /data/practical/<slug>.json 按需加载。
// 核心数据里的 practical 是精简版（lite），足够判断模块是否显示与做对比/推荐；完整版加载完成前先显示精简版。
import { useEffect, useState } from 'react'
import type { Practical } from '../data/types'

const cache = new Map<string, Promise<Practical | null>>()

export function loadPractical(slug: string): Promise<Practical | null> {
  let p = cache.get(slug)
  if (!p) {
    p = fetch(`/data/practical/${slug}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Practical>) : null))
      .catch(() => null)
    cache.set(slug, p)
  }
  return p
}

/** 返回完整实用信息；加载中或失败时返回精简版（lite），并给出 loading 状态 */
export function usePractical(slug: string | undefined, lite: Practical | null) {
  const [full, setFull] = useState<{ slug: string; p: Practical | null } | null>(null)
  useEffect(() => {
    if (!slug || !lite) return
    let alive = true
    loadPractical(slug).then((p) => alive && setFull({ slug, p }))
    return () => {
      alive = false
    }
  }, [slug, lite])
  const ready = full && full.slug === slug
  return { practical: (ready && full.p) || lite, loading: !!lite && !ready }
}
