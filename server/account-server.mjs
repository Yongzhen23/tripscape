// 此程 Tripscape 生产环境轻量账户与数据同步 API 服务（systemd 常驻运行，仅监听本机回环端口由 Nginx 反向代理）
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createAccountHandler } from './account-core.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const HOST = process.env.HOST || '127.0.0.1'
const PORT = Number(process.env.PORT || 3501)
const DB_PATH = process.env.TRIPSCAPE_DB_PATH || path.resolve(__dirname, '../.data/tripscape.db')

const account = createAccountHandler({ dbPath: DB_PATH })

const server = http.createServer(async (req, res) => {
  try {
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
  console.log(`[tripscape-api] listening on http://${HOST}:${PORT} (db: ${DB_PATH})`)
})

function shutdown() {
  server.close(() => {
    account.close()
    process.exit(0)
  })
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
