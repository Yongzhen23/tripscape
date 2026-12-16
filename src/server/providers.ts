// AI 提供商适配层：AI_PROVIDER = gemini（默认，免费层）| deepseek | workers-ai | anthropic
// 每个提供商把同一份 system + user（检索上下文）转成各自的请求，统一返回 { ok, text, truncated, usage }。
// 只用 Web 标准 API，可在 Cloudflare Pages Functions 与 Node（Vite 中间件）中运行。

export interface WorkersAIBinding {
  run(model: string, inputs: Record<string, unknown>): Promise<unknown>
}
export interface ProviderEnv {
  AI_PROVIDER?: string
  DEEPSEEK_API_KEY?: string
  DEEPSEEK_MODEL?: string
  /** Cloudflare Workers AI 绑定（wrangler.toml: [ai] binding = "AI"） */
  AI?: WorkersAIBinding
  WORKERS_AI_MODEL?: string
  GEMINI_API_KEY?: string
  GEMINI_MODEL?: string
  GEMINI_FALLBACK_MODELS?: string
  ANTHROPIC_API_KEY?: string
  ANTHROPIC_MODEL?: string
}
export interface GenerateInput {
  system: string
  user: string
  maxTokens: number
}
export type GenerateResult = { ok: true; text: string; truncated: boolean; usage?: unknown } | { ok: false; message: string }
export interface Provider {
  id: 'deepseek' | 'workers-ai' | 'gemini' | 'anthropic'
  model: string
  maxTokens?: number
  configured: boolean
  /** 未配置时缺少的东西（中文，用于提示） */
  missing: string
  generate(input: GenerateInput): Promise<GenerateResult>
}

/**
 * Workers AI 默认模型（暂定，尚未实测）。两个免费候选：@cf/google/gemma-4-26b-a4b-it、@cf/openai/gpt-oss-20b。
 * 2026-12-11 本地测试受阻（令牌无 Workers AI 权限、账号未开通 workers.dev 子域名，远程 AI 绑定无法建立），
 * 暂选 Gemma 4：走普通 messages 接口、没有推理 token 占用 600 的输出上限。实测步骤与记录见 docs/dev-notes/AI_MODEL_TEST.md；
 * 可用 WORKERS_AI_MODEL 覆盖。
 */
export const WORKERS_AI_DEFAULT_MODEL = '@cf/google/gemma-4-26b-a4b-it'
export const WORKERS_AI_CANDIDATES = ['@cf/google/gemma-4-26b-a4b-it', '@cf/openai/gpt-oss-20b']
/**
 * Gemini 默认模型：gemini-3.5-flash-lite（2026-12-11 实测：免费层直接调用与 /api/assistant 端到端测试均 HTTP 200，
 * 中文回答正常、带引用编号，约 1–2 秒，几乎不占思考 token）。
 * 同日实测：gemini-3.8-flash 连续 503（high demand）；gemini-3.7-flash 一次 200、两次 503；gemini-2.5-flash 对新用户 404。
 * 备用链：gemini-3.7-flash（主模型返回 429/5xx 时自动尝试）。可用 GEMINI_MODEL / GEMINI_FALLBACK_MODELS（逗号分隔）覆盖。
 */
export const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_FALLBACK_DEFAULT = 'gemini-3.7-flash'
export const DEEPSEEK_DEFAULT_MODEL = 'deepseek-flash'
export const ANTHROPIC_DEFAULT_MODEL = 'claude-haiku-5-5'
const ANTHROPIC_VERSION = '2026-10-21'
const TIMEOUT_MS = 30_000

const fail = (message: string): GenerateResult => ({ ok: false, message })

// ---------------- DeepSeek（Chat Completions） ----------------
function deepseek(env: ProviderEnv): Provider {
  const key = env.DEEPSEEK_API_KEY?.trim()
  const model = env.DEEPSEEK_MODEL?.trim() || DEEPSEEK_DEFAULT_MODEL
  return {
    id: 'deepseek',
    model,
    // 思考和最终回答共用输出额度，避免正文和引用被截断。
    maxTokens: 2048,
    configured: !!key,
    missing: ' DEEPSEEK_API_KEY 密钥',
    async generate({ system, user, maxTokens }) {
      try {
        const res = await fetch('https://api.deepseek.com/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model,
            messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
            thinking: { type: 'enabled' },
            reasoning_effort: 'low',
            max_tokens: maxTokens,
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
        if (!res.ok) {
          console.error('DeepSeek API error', model, res.status)
          if (res.status === 401 || res.status === 403) return fail('AI 密钥无效（请站点管理员检查配置）')
          if (res.status === 402) return fail('AI 服务余额不足，请联系站点管理员')
          if (res.status === 429 || res.status === 503) return fail('AI 服务繁忙，请稍后再试')
          return fail('AI 服务暂时不可用')
        }
        const data = (await res.json()) as {
          choices?: { message?: { content?: string | null }; finish_reason?: string }[]
          usage?: unknown
        }
        const choice = data.choices?.[0]
        if (choice?.finish_reason === 'content_filter') return fail('这个问题暂时无法回答，请换个问法')
        if (choice?.finish_reason === 'insufficient_system_resource' || choice?.finish_reason === 'aborted') return fail('AI 服务繁忙，请稍后再试')
        const text = choice?.message?.content
        if (typeof text !== 'string' || !text.trim()) return fail('AI 没有返回内容，请换个问法')
        return { ok: true, text, truncated: choice?.finish_reason === 'length', usage: data.usage }
      } catch {
        return fail('AI 服务暂时不可用，请稍后再试')
      }
    },
  }
}

// ---------------- Workers AI ----------------
/** 从 Workers AI 各种返回格式里取出文本（传统 {response}、OpenAI chat 兼容 {choices}、Responses API {output}） */
export function workersAIText(r: unknown): { text: string; truncated: boolean; usage?: unknown } {
  const o = (r ?? {}) as Record<string, any>
  if (typeof o.response === 'string') return { text: o.response, truncated: false, usage: o.usage }
  if (o.response && typeof o.response === 'object') return workersAIText(o.response)
  if (Array.isArray(o.choices)) {
    const c = o.choices[0] ?? {}
    return { text: c.message?.content ?? c.text ?? '', truncated: c.finish_reason === 'length', usage: o.usage }
  }
  if (Array.isArray(o.output)) {
    const text = o.output
      .filter((x: any) => x?.type === 'message')
      .flatMap((x: any) => (Array.isArray(x.content) ? x.content : []))
      .filter((c: any) => c?.type === 'output_text' || c?.type === 'text')
      .map((c: any) => c.text ?? '')
      .join('')
    return { text, truncated: o.status === 'incomplete', usage: o.usage }
  }
  return { text: typeof o.output_text === 'string' ? o.output_text : '', truncated: false, usage: o.usage }
}

/** 某些推理模型会把思考过程以 <think>…</think> 放在正文里：去掉 */
const stripThink = (t: string) => t.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^[\s\S]*?<\/think>/i, '').trim()

function workersAI(env: ProviderEnv): Provider {
  const model = env.WORKERS_AI_MODEL?.trim() || WORKERS_AI_DEFAULT_MODEL
  return {
    id: 'workers-ai',
    model,
    configured: !!env.AI && typeof env.AI.run === 'function',
    missing: ' Workers AI 绑定（AI）',
    async generate({ system, user, maxTokens }) {
      try {
        // gpt-oss 系列走 Responses API 风格输入（instructions + input + reasoning.effort）；其他模型用 messages
        const inputs = /gpt-oss/.test(model)
          ? { instructions: system, input: user, reasoning: { effort: 'low' }, max_output_tokens: maxTokens }
          : { messages: [{ role: 'system', content: system }, { role: 'user', content: user }], max_tokens: maxTokens }
        const r = await withTimeout(env.AI!.run(model, inputs), TIMEOUT_MS)
        const { text, truncated, usage } = workersAIText(r)
        return { ok: true, text: stripThink(text), truncated, usage }
      } catch (e) {
        console.error('Workers AI error', model, String(e).slice(0, 400))
        return fail(/limit|neuron|429|capacity/i.test(String(e)) ? 'AI 免费额度今日已用完或服务繁忙，请稍后再试' : 'AI 服务暂时不可用')
      }
    },
  }
}

// ---------------- Gemini（Generative Language API · generateContent，免费层） ----------------
async function geminiOnce(key: string, model: string, { system, user, maxTokens }: GenerateInput): Promise<{ status: number; result: GenerateResult }> {
  let res: Response
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      // 密钥只放在请求头 x-goog-api-key，不出现在 URL 与日志中
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        // maxOutputTokens 含思考 token；thinkingLevel=low 让 600 tokens 基本都用于回答
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.4, thinkingConfig: { thinkingLevel: 'low' } },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    return { status: 0, result: fail('AI 服务暂时无法连接，请稍后再试') }
  }
  if (!res.ok) {
    console.error('Gemini API error', model, res.status, (await res.text().catch(() => '')).slice(0, 300))
    return {
      status: res.status,
      result: fail(res.status === 429 ? 'AI 免费额度已用完或服务繁忙，请稍后再试' : res.status === 401 || res.status === 403 ? 'AI 密钥无效（请站点管理员检查配置）' : 'AI 服务暂时不可用'),
    }
  }
  const d = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[]; usageMetadata?: unknown; promptFeedback?: { blockReason?: string } }
  const c = d.candidates?.[0]
  if (!c) return { status: 200, result: fail(d.promptFeedback?.blockReason ? '这个问题暂时无法回答，请换个问法' : 'AI 没有返回内容') }
  const text = (c.content?.parts ?? [])
    .filter((p) => !p.thought)
    .map((p) => p.text ?? '')
    .join('')
  return { status: 200, result: { ok: true, text, truncated: c.finishReason === 'MAX_TOKENS', usage: d.usageMetadata } }
}

function gemini(env: ProviderEnv): Provider {
  const model = env.GEMINI_MODEL?.trim() || GEMINI_DEFAULT_MODEL
  const fallbacks = (env.GEMINI_FALLBACK_MODELS ?? GEMINI_FALLBACK_DEFAULT)
    .split(',')
    .map((m) => m.trim())
    .filter((m) => m && m !== model)
  const p: Provider = {
    id: 'gemini',
    model,
    configured: !!env.GEMINI_API_KEY?.trim(),
    missing: ' GEMINI_API_KEY 密钥',
    async generate(input) {
      const key = env.GEMINI_API_KEY!.trim()
      let last: GenerateResult = fail('AI 服务暂时不可用')
      // 主模型高负载（503）或限流（429）时依次尝试备用免费模型
      for (const m of [model, ...fallbacks]) {
        const { status, result } = await geminiOnce(key, m, input)
        if (result.ok) {
          p.model = m
          return result
        }
        last = result
        if (![429, 500, 503, 0].includes(status)) break
      }
      return last
    },
  }
  return p
}

// ---------------- Anthropic（Messages API，raw HTTP） ----------------
function anthropic(env: ProviderEnv): Provider {
  const model = env.ANTHROPIC_MODEL?.trim() || ANTHROPIC_DEFAULT_MODEL
  return {
    id: 'anthropic',
    model,
    configured: !!env.ANTHROPIC_API_KEY?.trim(),
    missing: ' ANTHROPIC_API_KEY 密钥',
    async generate({ system, user, maxTokens }) {
      let res: Response
      try {
        res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY!.trim(), 'anthropic-version': ANTHROPIC_VERSION },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            // Haiku 5.5 默认开启 adaptive thinking、effort 默认 medium；
            // effort 设为 low 并关闭 thinking（Haiku 5.5 在 effort ≤ high 时允许 disabled），600 tokens 全部用于回答。
            thinking: { type: 'disabled' },
            output_config: { effort: 'low' },
            system,
            messages: [{ role: 'user', content: user }],
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
      } catch {
        return fail('AI 服务暂时无法连接，请稍后再试')
      }
      if (!res.ok) {
        console.error('Anthropic API error', res.status, (await res.text().catch(() => '')).slice(0, 400))
        return fail(res.status === 429 || res.status === 529 ? 'AI 服务繁忙，请稍后再试' : res.status === 401 ? 'AI 密钥无效（请站点管理员检查配置）' : 'AI 服务暂时不可用')
      }
      const d = (await res.json()) as { content?: { type: string; text?: string }[]; stop_reason?: string; usage?: unknown }
      if (d.stop_reason === 'refusal') return fail('这个问题暂时无法回答，请换个问法')
      const text = (d.content ?? [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text ?? '')
        .join('')
      return { ok: true, text, truncated: d.stop_reason === 'max_tokens', usage: d.usage }
    },
  }
}

export function resolveProvider(env: ProviderEnv): Provider {
  const id = env.AI_PROVIDER?.trim().toLowerCase()
  if (id === 'deepseek') return deepseek(env)
  if (id === 'workers-ai') return workersAI(env)
  if (id === 'anthropic') return anthropic(env)
  // 未设置或无法识别时默认 Gemini 免费层（与 wrangler.toml 的 AI_PROVIDER 一致）
  return gemini(env)
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let t: ReturnType<typeof setTimeout>
  return Promise.race([p, new Promise<T>((_, rej) => (t = setTimeout(() => rej(new Error('timeout')), ms)))]).finally(() => clearTimeout(t))
}

/**
 * 本地 Node 开发用：用 Workers AI REST API 模拟 AI 绑定（需显式设置 WORKERS_AI_ACCOUNT_ID 与 WORKERS_AI_API_TOKEN）。
 * 部署到 Pages 时不使用，直接用 [ai] 绑定。
 */
export function restWorkersAI(accountId: string, token: string): WorkersAIBinding {
  return {
    async run(model, inputs) {
      const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(inputs),
      })
      const j = (await r.json()) as { success?: boolean; result?: unknown; errors?: { message: string }[] }
      if (!r.ok || j.success === false) throw new Error(`Workers AI REST ${r.status}: ${j.errors?.map((e) => e.message).join('; ')}`)
      return j.result
    },
  }
}
