// 本地开发 / 预览用的 Vite 中间件：把 /api/assistant 转给与 Cloudflare Pages Functions 相同的核心逻辑。
// 配置读取顺序：进程环境变量 → .env / .env.local（Vite loadEnv）→ .dev.vars（Wrangler 约定）。均已在 .gitignore 中。
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, runnerImport, type Plugin } from 'vite'
import type { AssistantEnv } from '../src/server/assistant-core'
import { restWorkersAI } from '../src/server/providers'

type AssistantModule = typeof import('../src/server/assistant-core')

function readDevVars(root: string): Record<string, string> {
  const file = path.join(root, '.dev.vars')
  if (!existsSync(file)) return {}
  const out: Record<string, string> = {}
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}

export function assistantApi(): Plugin {
  let env: AssistantEnv = {}
  const middleware = (load: () => Promise<AssistantModule>) => async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url || !req.url.startsWith('/api/assistant')) return next()
    const { handleAssistant } = await load()
    const chunks: Buffer[] = []
    for await (const c of req) chunks.push(c as Buffer)
    const body = chunks.length ? Buffer.concat(chunks) : undefined
    const request = new Request(`http://localhost${req.url}`, {
      method: req.method,
      headers: req.headers as Record<string, string>,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
    })
    const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0].trim() || req.socket.remoteAddress || 'local'
    const response = await handleAssistant(request, env, ip)
    res.statusCode = response.status
    response.headers.forEach((v, k) => res.setHeader(k, v))
    res.end(Buffer.from(await response.arrayBuffer()))
  }
  return {
    name: 'tripscape-assistant-api',
    configResolved(config) {
      const fileEnv = { ...readDevVars(config.root), ...loadEnv(config.mode, config.root, ['AI_', 'DEEPSEEK_', 'WORKERS_AI_', 'GEMINI_', 'ANTHROPIC_']) }
      const get = (k: string) => process.env[k] || fileEnv[k] || undefined
      const accountId = get('WORKERS_AI_ACCOUNT_ID')
      const token = get('WORKERS_AI_API_TOKEN')
      env = {
        AI_PROVIDER: get('AI_PROVIDER'),
        DEEPSEEK_API_KEY: get('DEEPSEEK_API_KEY'),
        DEEPSEEK_MODEL: get('DEEPSEEK_MODEL'),
        // Node 环境没有 Workers AI 绑定；只有显式提供账户 ID 与令牌时才用 REST API 模拟（否则返回“AI 未配置”）
        AI: accountId && token ? restWorkersAI(accountId, token) : undefined,
        WORKERS_AI_MODEL: get('WORKERS_AI_MODEL'),
        GEMINI_API_KEY: get('GEMINI_API_KEY'),
        GEMINI_MODEL: get('GEMINI_MODEL'),
        GEMINI_FALLBACK_MODELS: get('GEMINI_FALLBACK_MODELS'),
        ANTHROPIC_API_KEY: get('ANTHROPIC_API_KEY'),
        ANTHROPIC_MODEL: get('ANTHROPIC_MODEL'),
      }
    },
    configureServer(server) {
      // 避免把整套景点和城市数据打进配置文件。数据变更只刷新相关模块，不反复重启 Vite。
      server.middlewares.use(middleware(() => server.ssrLoadModule('/src/server/assistant-core.ts') as Promise<AssistantModule>))
    },
    configurePreviewServer(server) {
      // 预览没有开发服务器的模块图，每个进程加载一次，复用检索索引和限流状态。
      let core: Promise<AssistantModule> | undefined
      server.middlewares.use(middleware(() => core ??= runnerImport<AssistantModule>('./src/server/assistant-core.ts', { configFile: false }).then((r) => r.module)))
    },
  }
}
