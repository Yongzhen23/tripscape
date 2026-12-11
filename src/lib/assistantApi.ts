// 前端调用 /api/assistant（G4）：服务端已配置密钥时用真实模型回答；
// 未配置 / 不可用时返回 null，由面板改用离线规则化回答。
import type { AssistantContext } from './assistant'

export type ApiStatus = 'unknown' | 'ready' | 'not_configured' | 'unavailable'
export interface ApiCitation {
  title: string
  route: string
  sources: { name: string; url: string }[]
}
export type ApiResult =
  | { kind: 'ok'; answer: string; citations: ApiCitation[]; model: string }
  | { kind: 'not_configured' }
  | { kind: 'unavailable' }
  | { kind: 'message'; message: string } // 限流、问题过长、服务错误等

let statusPromise: Promise<{ status: ApiStatus; model: string | null }> | null = null

export function getApiStatus() {
  statusPromise ??= fetch('/api/assistant', { headers: { Accept: 'application/json' } })
    .then(async (r) => {
      if (!r.headers.get('content-type')?.includes('json')) return { status: 'unavailable' as const, model: null }
      const j = (await r.json()) as { status?: string; model?: string | null }
      return { status: j.status === 'ready' ? ('ready' as const) : j.status === 'not_configured' ? ('not_configured' as const) : ('unavailable' as const), model: j.model ?? null }
    })
    .catch(() => ({ status: 'unavailable' as const, model: null }))
  return statusPromise
}

export async function askApi(ctx: AssistantContext, question: string): Promise<ApiResult> {
  const page = ctx.kind === 'find' ? { kind: 'find' } : { kind: ctx.kind, slug: ctx.slug }
  let q = question
  if (ctx.kind === 'find') {
    const c = ctx.conditions
    const parts = [c.themes.length && `兴趣标签：${c.themes.join('、')}`, c.month && `出行月份：${c.month}月`, c.budget && `旅行预算：${c.budget} 元/人`, c.days && `旅行天数：${c.days} 天`].filter(Boolean)
    if (parts.length) q = `${question}\n（我在“帮我找目的地”填写的条件——${parts.join('；')}）`
  }
  let r: Response
  try {
    r = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, page }) })
  } catch {
    return { kind: 'unavailable' }
  }
  if (!r.headers.get('content-type')?.includes('json')) return { kind: 'unavailable' }
  const j = (await r.json()) as { status: string; answer?: string; citations?: ApiCitation[]; model?: string; message?: string }
  if (j.status === 'ok') return { kind: 'ok', answer: j.answer ?? '', citations: j.citations ?? [], model: j.model ?? '' }
  if (j.status === 'not_configured') {
    statusPromise = Promise.resolve({ status: 'not_configured', model: null })
    return { kind: 'not_configured' }
  }
  return { kind: 'message', message: j.message ?? 'AI 服务暂时不可用' }
}
