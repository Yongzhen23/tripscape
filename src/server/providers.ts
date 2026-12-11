// AI 提供商适配层：AI_PROVIDER = workers-ai（默认）| gemini | anthropic
// 每个提供商把同一份 system + user（检索上下文）转成各自的请求，统一返回 { ok, text, truncated, usage }。
// 只用 Web 标准 API，可在 Cloudflare Pages Functions 与 Node（Vite 中间件）中运行。

export interface WorkersAIBinding {
  run(model: string, inputs: Record<string, unknown>): Promise<unknown>
}
export interface ProviderEnv {
  AI_PROVIDER?: string
  /** Cloudflare Workers AI 绑定（wrangler.toml: [ai] binding = "AI"） */
  AI?: WorkersAIBinding
  WORKERS_AI_MODEL?: string
  GEMINI_API_KEY?: string
  GEMINI_MODEL?: string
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
  id: 'workers-ai' | 'gemini' | 'anthropic'
  model: string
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
export const GEMINI_DEFAULT_MODEL = 'gemini-3.8-flash'
export const ANTHROPIC_DEFAULT_MODEL = 'claude-haiku-5-5'
const ANTHROPIC_VERSION = '2026-10-21'
const GEMINI_API_REVISION = '2026-05-20'
const TIMEOUT_MS = 30_000

const fail = (message: string): GenerateResult => ({ ok: false, message })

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

// ---------------- Gemini（Interactions API） ----------------
function gemini(env: ProviderEnv): Provider {
  const model = env.GEMINI_MODEL?.trim() || GEMINI_DEFAULT_MODEL
  return {
    id: 'gemini',
    model,
    configured: !!env.GEMINI_API_KEY?.trim(),
    missing: ' GEMINI_API_KEY 密钥',
    async generate({ system, user, maxTokens }) {
      let res: Response
      try {
        res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY!.trim(), 'Api-Revision': GEMINI_API_REVISION },
          body: JSON.stringify({
            model,
            system_instruction: system,
            input: user,
            // max_output_tokens 含思考 token；gemini-3.8-flash 不能关闭思考，最低为 low
            generation_config: { max_output_tokens: maxTokens, thinking_level: 'low' },
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
      } catch {
        return fail('AI 服务暂时无法连接，请稍后再试')
      }
      if (!res.ok) {
        console.error('Gemini API error', res.status, (await res.text().catch(() => '')).slice(0, 400))
        return fail(res.status === 429 ? 'AI 免费额度已用完或服务繁忙，请稍后再试' : res.status === 401 || res.status === 403 ? 'AI 密钥无效（请站点管理员检查配置）' : 'AI 服务暂时不可用')
      }
      const d = (await res.json()) as { steps?: { type: string; content?: { type: string; text?: string }[] }[]; status?: string; usage?: unknown; output_text?: string }
      const text =
        d.output_text ??
        (d.steps ?? [])
          .filter((s) => s.type === 'model_output')
          .flatMap((s) => s.content ?? [])
          .filter((c) => c.type === 'text')
          .map((c) => c.text ?? '')
          .join('')
      return { ok: true, text, truncated: d.status === 'incomplete', usage: d.usage }
    },
  }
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
  const id = (env.AI_PROVIDER || 'workers-ai').trim().toLowerCase()
  if (id === 'gemini') return gemini(env)
  if (id === 'anthropic') return anthropic(env)
  return workersAI(env)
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
