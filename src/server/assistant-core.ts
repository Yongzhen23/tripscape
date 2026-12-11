// G4 AI 助手服务端核心逻辑（Cloudflare Pages Functions 与本地 Vite 中间件共用）。
// 只用 Web 标准 API（fetch / Request / Response），不依赖 Node 或 Workers 专有接口。
// 提供商可插拔：环境变量 AI_PROVIDER = gemini（默认）| workers-ai | anthropic，见 ./providers.ts。
// 同一套检索上下文（≈4k tokens）、max_tokens 600、每 IP 每小时 20 次限流、问题 ≤ 500 字、
// 未配置时返回 status: "not_configured"（前端改用离线演示回答）。
import { buildContext, setPracticalLookup, type Doc, type PageRef } from './retrieval'
import fullCities from '../data/generated/cities.json'
import type { Practical } from '../data/types'

// 服务端使用完整实用信息（抵达方式原文、住宿点名称等），前端只加载精简版
const practicalBySlug = new Map((fullCities as unknown as { slug: string; practical: Practical | null }[]).map((c) => [c.slug, c.practical]))
setPracticalLookup((slug) => practicalBySlug.get(slug) ?? null)
import { resolveProvider, type ProviderEnv } from './providers'

export interface AssistantEnv extends ProviderEnv {
  /** 可选：Cloudflare KV 绑定，用于跨实例限流 */
  RATE_LIMIT?: KVLike
}
export interface KVLike {
  get(key: string): Promise<string | null>
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>
}

export const MAX_TOKENS = 600
export const MAX_QUESTION_CHARS = 500
export const RATE_LIMIT_PER_HOUR = 20

export interface Citation {
  title: string
  route: string
  sources: { name: string; url: string }[]
}
export type AssistantResponse =
  | { status: 'ok'; answer: string; citations: Citation[]; provider: string; model: string; contextDocs: number; usage?: unknown }
  | { status: 'not_configured'; message: string }
  | { status: 'rate_limited'; message: string; retryAfterSeconds: number }
  | { status: 'invalid'; message: string }
  | { status: 'error'; message: string }

// ---------------- 限流 ----------------
// 内存 Map 兜底：只在单个实例内有效（多实例/冷启动下不严格），README 有说明。配置 KV 绑定 RATE_LIMIT 时改用 KV。
const memoryHits = new Map<string, number[]>()
async function checkRate(ip: string, env: AssistantEnv): Promise<{ ok: boolean; retryAfter: number }> {
  const now = Date.now()
  const hourMs = 3600_000
  if (env.RATE_LIMIT) {
    const bucket = Math.floor(now / hourMs)
    const key = `rl:${ip}:${bucket}`
    const n = Number((await env.RATE_LIMIT.get(key)) || 0)
    if (n >= RATE_LIMIT_PER_HOUR) return { ok: false, retryAfter: Math.ceil(((bucket + 1) * hourMs - now) / 1000) }
    await env.RATE_LIMIT.put(key, String(n + 1), { expirationTtl: 3700 })
    return { ok: true, retryAfter: 0 }
  }
  const list = (memoryHits.get(ip) || []).filter((t) => now - t < hourMs)
  if (list.length >= RATE_LIMIT_PER_HOUR) {
    memoryHits.set(ip, list)
    return { ok: false, retryAfter: Math.ceil((list[0] + hourMs - now) / 1000) }
  }
  list.push(now)
  memoryHits.set(ip, list)
  if (memoryHits.size > 5000) for (const [k, v] of memoryHits) if (!v.some((t) => now - t < hourMs)) memoryHits.delete(k)
  return { ok: true, retryAfter: 0 }
}

// ---------------- 提示词 ----------------
const SYSTEM_PROMPT = `你是“此程 Tripscape”旅行目的地网站的 AI 助手。此程是一个中立、无广告的旅行信息网站（信息架构课程第五小组作品），不提供预订和商业推广。

回答规则：
1. 只依据用户消息里 <资料> 中提供的站内资料回答。资料里没有的信息（例如签证、开放时间、门票价格、实时天气、资料未提及的景点），直接说明“站内资料没有收录”，不要用自己的知识补充，也不要猜测。
2. 用简体中文回答，语气平实具体，3–6 句或一个简短列表，总长度控制在 300 字以内。英文资料可以用中文转述要点，但要说明来源是英文资料。
3. 每个要点后用方括号标注依据的资料编号，例如 [D2]；只引用实际用到的资料。
4. “参考费用”是按公开公式得出的估算值，“适宜月份”是依据气候数据按规则推导的，提到时要说明这一点。
5. 不提供订票、比价或商业推荐。`

function formatContext(docs: Doc[]): string {
  return docs.map((d, i) => `<资料 编号="D${i + 1}" 标题="${d.title}" 页面="${d.route}">\n${d.text}\n</资料>`).join('\n\n')
}

// ---------------- 主处理函数 ----------------
function json(body: AssistantResponse | Record<string, unknown>, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra },
  })
}

export async function handleAssistant(request: Request, env: AssistantEnv, ip: string): Promise<Response> {
  const provider = resolveProvider(env)

  if (request.method === 'GET') {
    return json({
      status: provider.configured ? 'ready' : 'not_configured',
      provider: provider.id,
      model: provider.configured ? provider.model : null,
      reason: provider.configured ? undefined : provider.missing.trim(),
      maxTokens: MAX_TOKENS,
      ratePerHour: RATE_LIMIT_PER_HOUR,
    })
  }
  if (request.method !== 'POST') return json({ status: 'invalid', message: '只支持 GET / POST' }, 405, { Allow: 'GET, POST' })

  let body: { question?: unknown; page?: unknown }
  try {
    body = (await request.json()) as { question?: unknown; page?: unknown }
  } catch {
    return json({ status: 'invalid', message: '请求格式不正确' }, 400)
  }
  const question = typeof body.question === 'string' ? body.question.trim() : ''
  if (!question) return json({ status: 'invalid', message: '请输入问题' }, 400)
  if ([...question].length > MAX_QUESTION_CHARS) return json({ status: 'invalid', message: `问题请控制在 ${MAX_QUESTION_CHARS} 字以内` }, 400)

  if (!provider.configured) {
    return json({ status: 'not_configured', message: `AI 未配置（站点管理员未提供 ${provider.missing.trim()}）` }, 503)
  }

  const rate = await checkRate(ip || 'unknown', env)
  if (!rate.ok) {
    return json(
      { status: 'rate_limited', message: `提问太频繁了：每位访客每小时最多 ${RATE_LIMIT_PER_HOUR} 个问题，请约 ${Math.ceil(rate.retryAfter / 60)} 分钟后再试。`, retryAfterSeconds: rate.retryAfter },
      429,
      { 'Retry-After': String(rate.retryAfter) },
    )
  }

  const page = parsePage(body.page)
  const docs = buildContext(question, page)
  const pageNote = page && 'slug' in page && page.slug ? `用户当前所在页面：${page.kind === 'destination' ? '目的地' : '景点'}「${docs[0]?.title ?? page.slug}」。` : ''
  const userContent = `<资料>\n${formatContext(docs)}\n</资料>\n\n${pageNote}\n用户问题：${question}`

  const result = await provider.generate({ system: SYSTEM_PROMPT, user: userContent, maxTokens: MAX_TOKENS })
  if (!result.ok) return json({ status: 'error', message: result.message }, 502)
  let answer = result.text.trim()
  if (!answer) return json({ status: 'error', message: 'AI 没有给出回答，请换个问法再试' }, 502)
  if (result.truncated) answer += '……（回答过长被截断）'

  // 依据回答中的 [D数字] 生成结构化引用；没有标注时引用当前页面对象
  const cited = new Set<number>()
  for (const m of answer.matchAll(/\[D(\d+)\]/g)) cited.add(Number(m[1]) - 1)
  if (!cited.size && docs.length) cited.add(0)
  const order = [...cited].filter((i) => docs[i]).sort((a, b) => a - b)
  const remap = new Map(order.map((i, n) => [i, n + 1]))
  answer = answer.replace(/\s*\[D(\d+)\]/g, (_, n) => (remap.has(Number(n) - 1) ? `[${remap.get(Number(n) - 1)}]` : ''))
  const citations: Citation[] = order.map((i) => ({ title: docs[i].title, route: docs[i].route, sources: docs[i].sources.slice(0, 4) }))

  return json({ status: 'ok', answer, citations, provider: provider.id, model: provider.model, contextDocs: docs.length, usage: result.usage })
}

function parsePage(p: unknown): PageRef | null {
  if (!p || typeof p !== 'object') return null
  const o = p as Record<string, unknown>
  if ((o.kind === 'destination' || o.kind === 'attraction') && typeof o.slug === 'string' && /^[a-z0-9-]{1,80}$/.test(o.slug)) return { kind: o.kind, slug: o.slug }
  if (o.kind === 'find') return { kind: 'find' }
  return null
}
