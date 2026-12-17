// 此程 Tripscape 账户与用户数据云端同步核心（零外部依赖，使用 Node 原生 node:sqlite 与 node:crypto）
// 供本地 Vite 中间件（server/vite-plugin.ts）与生产常驻服务（server/account-server.mjs）共同复用。
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

const COOKIE_NAME = 'tripscape_session'
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 天
const MAX_BODY_BYTES = 256 * 1024 // 256 KB
const RATE_WINDOW_MS = 15 * 60 * 1000 // 15 分钟
const RATE_MAX_AUTH = 30 // 每 IP 每 15 分钟最多 30 次登录/注册尝试

const FAV_TYPES = new Set(['destination', 'attraction', 'food'])
const USERNAME_RE = /^[\p{L}\p{N}_.-]{2,24}$/u

function sha256Hex(input) {
  return createHash('sha256').update(input).digest('hex')
}

function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(password, salt, 64).toString('hex')
  return { salt, hash }
}

function verifyPassword(password, salt, expectedHex) {
  const actual = scryptSync(password, salt, 64)
  const expected = Buffer.from(expectedHex, 'hex')
  if (actual.length !== expected.length) return false
  return timingSafeEqual(actual, expected)
}

function parseCookies(header) {
  const out = {}
  if (!header || typeof header !== 'string') return out
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx < 0) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(val)
  }
  return out
}

function isSecureRequest(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase()
  return proto === 'https' || Boolean(req.socket?.encrypted)
}

function buildCookie(name, value, maxAgeSec, secure) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for']
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim()
  const real = req.headers['x-real-ip']
  if (typeof real === 'string' && real.trim()) return real.trim()
  return req.socket?.remoteAddress || 'local'
}

function checkSameOrigin(req) {
  const origin = req.headers.origin
  if (!origin) return true
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim().toLowerCase()
  if (!host) return true
  try {
    return new URL(origin).host.toLowerCase() === host
  } catch {
    return false
  }
}

export function sanitizeUserData(raw) {
  const input = raw && typeof raw === 'object' ? raw : {}

  // 1. 收藏列表（最多 500 项，按 type:id 去重）
  const favMap = new Map()
  if (Array.isArray(input.favorites)) {
    for (const item of input.favorites) {
      if (!item || typeof item !== 'object') continue
      const type = typeof item.type === 'string' ? item.type : ''
      const id = typeof item.id === 'string' ? item.id.trim() : ''
      if (!FAV_TYPES.has(type) || !id || id.length > 120) continue
      const savedAt = Number.isFinite(item.savedAt) ? Math.floor(item.savedAt) : Date.now()
      const key = `${type}:${id}`
      const prev = favMap.get(key)
      if (!prev || savedAt > prev.savedAt) {
        favMap.set(key, { type, id, savedAt })
      }
      if (favMap.size >= 500) break
    }
  }
  const favorites = [...favMap.values()].sort((a, b) => b.savedAt - a.savedAt)

  // 2. 对比列表（最多 3 个城市 slug）
  const compare = []
  if (Array.isArray(input.compare)) {
    for (const slug of input.compare) {
      if (typeof slug !== 'string') continue
      const s = slug.trim()
      if (!s || s.length > 100 || compare.includes(s)) continue
      compare.push(s)
      if (compare.length >= 3) break
    }
  }

  // 3. 反馈记录（最多 100 条）
  const feedback = []
  const fbSeen = new Set()
  if (Array.isArray(input.feedback)) {
    for (const item of input.feedback) {
      if (!item || typeof item !== 'object') continue
      const rec = {
        page: String(item.page ?? '').slice(0, 120),
        path: String(item.path ?? '').slice(0, 240),
        rating: String(item.rating ?? '').slice(0, 40),
        text: String(item.text ?? '').slice(0, 1000),
        time: String(item.time ?? '').slice(0, 80),
      }
      if (!rec.page && !rec.rating && !rec.text) continue
      const key = `${rec.time}|${rec.page}|${rec.text}`
      if (fbSeen.has(key)) continue
      fbSeen.add(key)
      feedback.push(rec)
      if (feedback.length >= 100) break
    }
  }

  // 4. 偏好设置（随行音乐开关与音量）
  const prefs = {}
  const soundRaw = input.prefs && typeof input.prefs === 'object' ? input.prefs.sound : undefined
  if (soundRaw && typeof soundRaw === 'object') {
    const enabled = Boolean(soundRaw.enabled)
    const vol = Number(soundRaw.volume)
    const volume = Number.isFinite(vol) ? Math.max(1, Math.min(100, Math.round(vol))) : 20
    prefs.sound = { enabled, volume }
  }

  return { favorites, compare, feedback, prefs }
}

/** 登录时合并云端数据与当前浏览器的访客数据（保留两者不丢失） */
export function mergeUserData(cloudRaw, localRaw) {
  const cloud = sanitizeUserData(cloudRaw)
  const local = sanitizeUserData(localRaw)

  const favMap = new Map()
  for (const item of [...local.favorites, ...cloud.favorites]) {
    const key = `${item.type}:${item.id}`
    const prev = favMap.get(key)
    if (!prev || item.savedAt > prev.savedAt) favMap.set(key, item)
  }
  const favorites = [...favMap.values()].sort((a, b) => b.savedAt - a.savedAt).slice(0, 500)

  const compare = [...cloud.compare]
  for (const slug of local.compare) {
    if (compare.length >= 3) break
    if (!compare.includes(slug)) compare.push(slug)
  }

  const feedback = []
  const fbSeen = new Set()
  for (const rec of [...cloud.feedback, ...local.feedback]) {
    const key = `${rec.time}|${rec.page}|${rec.text}`
    if (fbSeen.has(key)) continue
    fbSeen.add(key)
    feedback.push(rec)
    if (feedback.length >= 100) break
  }

  const prefs = {
    ...(local.prefs || {}),
    ...(cloud.prefs || {}),
  }

  return { favorites, compare, feedback, prefs }
}

function validateCredentials(usernameRaw, passwordRaw) {
  const username = typeof usernameRaw === 'string' ? usernameRaw.trim() : ''
  const password = typeof passwordRaw === 'string' ? passwordRaw : ''
  if (!USERNAME_RE.test(username)) {
    return { error: '用户名需为 2–24 位中文、字母、数字或 _ - .（不含空格）' }
  }
  if (password.length < 6 || password.length > 128) {
    return { error: '密码长度需为 6–128 位' }
  }
  return { username, usernameNorm: username.toLowerCase(), password }
}

async function readJsonBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.length
    if (total > MAX_BODY_BYTES) {
      const err = new Error('请求内容过大')
      err.statusCode = 413
      throw err
    }
    chunks.push(buf)
  }
  if (!chunks.length) return {}
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    const err = new Error('请求格式不正确，请使用 JSON')
    err.statusCode = 400
    throw err
  }
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload)
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v)
  }
  res.end(body)
}

export function createAccountHandler({ dbPath }) {
  mkdirSync(path.dirname(dbPath), { recursive: true })
  const db = new DatabaseSync(dbPath)
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      username_norm TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS user_data (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      favorites_json TEXT NOT NULL DEFAULT '[]',
      compare_json TEXT NOT NULL DEFAULT '[]',
      feedback_json TEXT NOT NULL DEFAULT '[]',
      prefs_json TEXT NOT NULL DEFAULT '{}',
      updated_at INTEGER NOT NULL
    );
  `)

  const stmtFindUserByNorm = db.prepare(
    'SELECT id, username, password_hash, password_salt, created_at FROM users WHERE username_norm = ?',
  )
  const stmtInsertUser = db.prepare(
    'INSERT INTO users (username, username_norm, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?, ?)',
  )
  const stmtInsertSession = db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  )
  const stmtFindSession = db.prepare(`
    SELECT s.token_hash, s.expires_at, u.id, u.username, u.created_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `)
  const stmtDeleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?')
  const stmtPruneSessions = db.prepare('DELETE FROM sessions WHERE expires_at < ?')
  const stmtGetData = db.prepare(
    'SELECT favorites_json, compare_json, feedback_json, prefs_json, updated_at FROM user_data WHERE user_id = ?',
  )
  const stmtUpsertData = db.prepare(`
    INSERT INTO user_data (user_id, favorites_json, compare_json, feedback_json, prefs_json, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      favorites_json = excluded.favorites_json,
      compare_json = excluded.compare_json,
      feedback_json = excluded.feedback_json,
      prefs_json = excluded.prefs_json,
      updated_at = excluded.updated_at
  `)

  // 简单内存限流（防止暴力试探密码）
  const authBuckets = new Map()
  function checkAuthRateLimit(ip) {
    const now = Date.now()
    const bucket = authBuckets.get(ip)
    if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
      authBuckets.set(ip, { start: now, count: 1 })
      return true
    }
    bucket.count += 1
    return bucket.count <= RATE_MAX_AUTH
  }

  function loadUserData(userId) {
    const row = stmtGetData.get(userId)
    if (!row) {
      return { data: sanitizeUserData({}), updatedAt: null }
    }
    try {
      return {
        data: sanitizeUserData({
          favorites: JSON.parse(row.favorites_json),
          compare: JSON.parse(row.compare_json),
          feedback: JSON.parse(row.feedback_json),
          prefs: JSON.parse(row.prefs_json),
        }),
        updatedAt: Number(row.updated_at) || null,
      }
    } catch {
      return { data: sanitizeUserData({}), updatedAt: null }
    }
  }

  function saveUserData(userId, data) {
    const clean = sanitizeUserData(data)
    const now = Date.now()
    stmtUpsertData.run(
      userId,
      JSON.stringify(clean.favorites),
      JSON.stringify(clean.compare),
      JSON.stringify(clean.feedback),
      JSON.stringify(clean.prefs),
      now,
    )
    return { data: clean, updatedAt: now }
  }

  function createSession(userId, req) {
    const now = Date.now()
    stmtPruneSessions.run(now)
    const token = randomBytes(32).toString('hex')
    const tokenHash = sha256Hex(token)
    stmtInsertSession.run(tokenHash, userId, now, now + SESSION_TTL_MS)
    return buildCookie(COOKIE_NAME, token, Math.floor(SESSION_TTL_MS / 1000), isSecureRequest(req))
  }

  function getSessionUser(req) {
    const cookies = parseCookies(req.headers.cookie)
    const token = cookies[COOKIE_NAME]
    if (!token || token.length > 256) return null
    const tokenHash = sha256Hex(token)
    const row = stmtFindSession.get(tokenHash)
    if (!row) return null
    if (Number(row.expires_at) < Date.now()) {
      stmtDeleteSession.run(tokenHash)
      return null
    }
    return {
      tokenHash,
      user: {
        id: Number(row.id),
        username: String(row.username),
        createdAt: Number(row.created_at),
      },
    }
  }

  async function handle(req, res) {
    const urlObj = new URL(req.url || '/', 'http://localhost')
    const pathname = urlObj.pathname
    const method = (req.method || 'GET').toUpperCase()

    if (pathname === '/api/health' && method === 'GET') {
      sendJson(res, 200, { ok: true })
      return true
    }

    if (!pathname.startsWith('/api/auth/') && pathname !== '/api/user/data') {
      return false
    }

    if ((method === 'POST' || method === 'PUT' || method === 'DELETE') && !checkSameOrigin(req)) {
      sendJson(res, 403, { error: '来源校验未通过' })
      return true
    }

    try {
      // GET /api/auth/me
      if (pathname === '/api/auth/me' && method === 'GET') {
        const session = getSessionUser(req)
        if (!session) {
          sendJson(res, 200, { user: null, data: null, updatedAt: null })
          return true
        }
        const { data, updatedAt } = loadUserData(session.user.id)
        sendJson(res, 200, { user: session.user, data, updatedAt })
        return true
      }

      // POST /api/auth/register
      if (pathname === '/api/auth/register' && method === 'POST') {
        if (!checkAuthRateLimit(getClientIp(req))) {
          sendJson(res, 429, { error: '操作过于频繁，请 15 分钟后再试' })
          return true
        }
        const body = await readJsonBody(req)
        const checked = validateCredentials(body.username, body.password)
        if (checked.error) {
          sendJson(res, 400, { error: checked.error })
          return true
        }
        if (stmtFindUserByNorm.get(checked.usernameNorm)) {
          sendJson(res, 409, { error: '该用户名已被注册，请换一个或直接登录' })
          return true
        }
        const { salt, hash } = hashPassword(checked.password)
        const now = Date.now()
        let userId
        try {
          const result = stmtInsertUser.run(checked.username, checked.usernameNorm, hash, salt, now)
          userId = Number(result.lastInsertRowid)
        } catch (err) {
          if (String(err?.message || '').includes('UNIQUE')) {
            sendJson(res, 409, { error: '该用户名已被注册，请换一个或直接登录' })
            return true
          }
          throw err
        }
        const saved = saveUserData(userId, body.localData || {})
        const cookie = createSession(userId, req)
        sendJson(
          res,
          201,
          {
            user: { id: userId, username: checked.username, createdAt: now },
            data: saved.data,
            updatedAt: saved.updatedAt,
          },
          { 'Set-Cookie': cookie },
        )
        return true
      }

      // POST /api/auth/login
      if (pathname === '/api/auth/login' && method === 'POST') {
        if (!checkAuthRateLimit(getClientIp(req))) {
          sendJson(res, 429, { error: '登录尝试过于频繁，请 15 分钟后再试' })
          return true
        }
        const body = await readJsonBody(req)
        const username = typeof body.username === 'string' ? body.username.trim() : ''
        const password = typeof body.password === 'string' ? body.password : ''
        if (!username || !password) {
          sendJson(res, 400, { error: '请输入用户名和密码' })
          return true
        }
        const row = stmtFindUserByNorm.get(username.toLowerCase())
        if (!row || !verifyPassword(password, String(row.password_salt), String(row.password_hash))) {
          sendJson(res, 401, { error: '用户名或密码不正确' })
          return true
        }
        const userId = Number(row.id)
        const existing = loadUserData(userId)
        const merged = body.localData ? mergeUserData(existing.data, body.localData) : existing.data
        const saved = saveUserData(userId, merged)
        const cookie = createSession(userId, req)
        sendJson(
          res,
          200,
          {
            user: { id: userId, username: String(row.username), createdAt: Number(row.created_at) },
            data: saved.data,
            updatedAt: saved.updatedAt,
          },
          { 'Set-Cookie': cookie },
        )
        return true
      }

      // POST /api/auth/logout
      if (pathname === '/api/auth/logout' && method === 'POST') {
        const session = getSessionUser(req)
        if (session) stmtDeleteSession.run(session.tokenHash)
        const clearCookie = buildCookie(COOKIE_NAME, '', 0, isSecureRequest(req))
        sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearCookie })
        return true
      }

      // GET / PUT /api/user/data
      if (pathname === '/api/user/data' && (method === 'GET' || method === 'PUT' || method === 'POST')) {
        const session = getSessionUser(req)
        if (!session) {
          sendJson(res, 401, { error: '请先登录账号' })
          return true
        }
        if (method === 'GET') {
          const { data, updatedAt } = loadUserData(session.user.id)
          sendJson(res, 200, { data, updatedAt })
          return true
        }
        const body = await readJsonBody(req)
        const saved = saveUserData(session.user.id, body)
        sendJson(res, 200, { ok: true, data: saved.data, updatedAt: saved.updatedAt })
        return true
      }

      sendJson(res, 405, { error: '不支持的请求方法' })
      return true
    } catch (err) {
      const code = Number(err?.statusCode) || 500
      const msg = code < 500 ? String(err.message || '请求无效') : '服务器处理失败，请稍后重试'
      if (code >= 500) console.error('[tripscape-account]', err)
      sendJson(res, code, { error: msg })
      return true
    }
  }

  return {
    handle,
    close: () => db.close(),
  }
}
