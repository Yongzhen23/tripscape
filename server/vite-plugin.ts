// 本地开发 / 预览用的 Vite 中间件：
// 1) /api/assistant 转给与 Cloudflare Pages Functions 相同的核心逻辑；
// 2) /api/auth/* 与 /api/user/data 转给与生产服务相同的账户与云端同步核心（SQLite）。
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, runnerImport, type Plugin } from 'vite'
import type { AssistantEnv } from '../src/server/assistant-core'
import { restWorkersAI } from '../src/server/providers'
import { createAccountHandler, type AccountHandler } from './account-core.mjs'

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
  let rootDir = process.cwd()
  let account: AccountHandler | null = null

  const getAccount = () => {
    if (!account) {
      const dbPath = process.env.TRIPSCAPE_DB_PATH || path.join(rootDir, '.data', 'tripscape.db')
      account = createAccountHandler({ dbPath })
    }
    return account
  }

  const accountMiddleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = req.url || ''
    if (!url.startsWith('/api/auth/') && !url.startsWith('/api/user/') && url !== '/api/health') {
      return next()
    }
    const handled = await getAccount().handle(req, res)
    if (!handled) next()
  }

  const assistantMiddleware = (load: () => Promise<AssistantModule>) => async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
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
      rootDir = config.root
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
      server.middlewares.use(accountMiddleware)
      server.middlewares.use(assistantMiddleware(() => server.ssrLoadModule('/src/server/assistant-core.ts') as Promise<AssistantModule>))
    },
    configurePreviewServer(server) {
      server.middlewares.use(accountMiddleware)
      let core: Promise<AssistantModule> | undefined
      server.middlewares.use(assistantMiddleware(() => core ??= runnerImport<AssistantModule>('./src/server/assistant-core.ts', { configFile: false }).then((r) => r.module)))
    },
  }
}
