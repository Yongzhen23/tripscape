// 此程 Tripscape 生产环境轻量后端 API 服务（systemd 常驻运行，仅监听本机回环端口由 Nginx 反向代理）
// 提供：
// 1) /api/auth/*、/api/user/data、/api/health —— 账户注册登录与云端收藏同步（SQLite）
// 2) /api/assistant —— AI 旅行助手（当同目录存在打包后的 assistant-core.mjs 时自动启用）
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { createAccountHandler } from './account-core.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const HOST = process.env.HOST || '127.0.0.1'
const PORT = Number(process.env.PORT || 3501)
const DB_PATH = process.env.TRIPSCAPE_DB_PATH || path.resolve(__dirname, '../.data/tripscape.db')
const ASSISTANT_MODULE_PATH = process.env.TRIPSCAPE_ASSISTANT_PATH || path.join(__dirname, 'assistant-core.mjs')

const account = createAccountHandler({ dbPath: DB_PATH })

let assistantPromise = null
function loadAssistant() {
  if (!assistantPromise) {
    if (!fs.existsSync(ASSISTANT_MODULE_PATH)) {
      assistantPromise = Promise.resolve(null)
    } else {
      assistantPromise = import(pathToFileURL(ASSISTANT_MODULE_PATH).href).catch((err) => {
        console.error('[tripscape-api] failed to load assistant-core.mjs:', err)
        return null
      })
    }
  }
  return assistantPromise
}

function assistantEnv() {
  return {
    AI_PROVIDER: process.env.AI_PROVIDER,
    DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY,
    DEEPSEEK_MODEL: process.env.DEEPSEEK_MODEL,
    WORKERS_AI_MODEL: process.env.WORKERS_AI_MODEL,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
    GEMINI_FALLBACK_MODELS: process.env.GEMINI_FALLBACK_MODELS,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    ANTHROPIC_MODEL: process.env.ANTHROPIC_MODEL,
  }
}

async function handleAssistantRequest(req, res) {
  const mod = await loadAssistant()
  if (!mod || typeof mod.handleAssistant !== 'function') {
    res.statusCode = 503
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end('{"status":"not_configured","message":"AI 未配置（服务端未部署 assistant-core 模块）"}')
    return
  }

  const chunks = []
  let total = 0
  const MAX_BODY = 64 * 1024
  for await (const chunk of req) {
    total += chunk.length
    if (total > MAX_BODY) {
      res.statusCode = 413
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end('{"status":"invalid","message":"请求体过大"}')
      return
    }
    chunks.push(chunk)
  }

  const body = chunks.length ? Buffer.concat(chunks) : undefined
  const method = req.method || 'GET'
  const request = new Request(`http://${HOST}:${PORT}${req.url}`, {
    method,
    headers: req.headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : body,
  })

  const xff = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0].trim() : ''
  const xri = typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'].trim() : ''
  const ip = xri || xff || req.socket.remoteAddress || 'local'

  const response = await mod.handleAssistant(request, assistantEnv(), ip)
  res.statusCode = response.status
  response.headers.forEach((v, k) => res.setHeader(k, v))
  res.end(Buffer.from(await response.arrayBuffer()))
}

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url || ''
    if (url === '/api/assistant' || url.startsWith('/api/assistant?')) {
      await handleAssistantRequest(req, res)
      return
    }
    const handled = await account.handle(req, res)
    if (!handled) {
      res.statusCode = 404
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end('{"error":"Not Found"}')
    }
  } catch (err) {
    console.error('[tripscape-api] unhandled error:', err)
    if (!res.headersSent) {
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end('{"error":"Internal Server Error"}')
    }
  }
})

server.listen(PORT, HOST, () => {
  const aiStatus = fs.existsSync(ASSISTANT_MODULE_PATH) ? `provider=${process.env.AI_PROVIDER || 'default'}` : 'disabled'
  console.log(`[tripscape-api] listening on http://${HOST}:${PORT} (db: ${DB_PATH}, ai: ${aiStatus})`)
})

function shutdown() {
  server.close(() => {
    account.close()
    process.exit(0)
  })
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
