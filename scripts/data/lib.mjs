// 爬虫公共工具：本地缓存、按主机限速（Wikidata/Wikimedia ≥1s）、失败重试、带联系方式的 User-Agent
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const CACHE_DIR = path.join(ROOT, 'scripts/data/.cache')
export const UA = 'TripscapeCourseProject/1.0 (https://github.com/Yongzhen23/tripscape)'

/** 每个主机的最小请求间隔（毫秒）。Wikimedia 系列统一 ≥1000ms；其余开放 API 也保持礼貌间隔 */
const HOST_INTERVAL = {
  'query.wikidata.org': 1500,
  'www.wikidata.org': 1100,
  'commons.wikimedia.org': 1100,
  'upload.wikimedia.org': 1100,
  'zh.wikipedia.org': 1000,
  'en.wikipedia.org': 1000,
  'zh.wikivoyage.org': 1000,
  'en.wikivoyage.org': 1000,
  'archive-api.open-meteo.com': 1500,
  'api.worldbank.org': 1000,
  'overpass-api.de': 2000,
  'overpass.kumi.systems': 2000,
}
const lastHit = new Map()
const hostChain = new Map() // 同一主机串行（并发 1）；不同主机最多两个任务并行由调用方控制

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function throttle(host) {
  const prev = hostChain.get(host) || Promise.resolve()
  let release
  const mine = new Promise((r) => (release = r))
  hostChain.set(host, prev.then(() => mine))
  await prev
  const wait = (lastHit.get(host) || 0) + (HOST_INTERVAL[host] ?? 1000) - Date.now()
  if (wait > 0) await sleep(wait)
  return () => {
    lastHit.set(host, Date.now())
    release()
  }
}

/** 某个请求在本地缓存中的文件路径 */
export function cachePath(url, { kind = 'json', method = 'GET', body, headers = {} } = {}) {
  const key = createHash('sha1').update(method + ' ' + url + (body || '') + JSON.stringify(headers)).digest('hex')
  const ext = kind === 'buffer' ? 'bin' : kind === 'json' ? 'json' : 'txt'
  return path.join(CACHE_DIR, 'http', key.slice(0, 2), `${key}.${ext}`)
}

export const stats = { network: 0, cached: 0, failed: 0, retries: 0 }

export function cov(list, fn) {
  const n = list.filter(fn).length
  const percent = 100 * n / list.length
  // 301/302 显示 99.7%，避免四舍五入成全部覆盖。
  const digits = (n > 0 && percent < 0.5) || (n < list.length && percent >= 99.5) ? 1 : 0
  return { n, total: list.length, pct: list.length ? `${percent.toFixed(digits)}%` : '—' }
}

/**
 * 带缓存的 fetch。kind: 'json' | 'text' | 'buffer'。
 * 缓存键 = URL + body 的 sha1；命中缓存时不发请求（可增量重跑）。
 */
/** 单次请求超时（含读取响应体）；Retry-After 最多等待这么久，避免服务器给出超长等待导致“卡死” */
const ATTEMPT_TIMEOUT_MS = Number(process.env.DATA_FETCH_TIMEOUT_MS || 45_000)
const MAX_RETRY_WAIT_MS = 60_000

/** 带硬性截止时间的 Promise：即便底层流未响应 abort，也会在 ms 后拒绝 */
function withDeadline(promise, ms, what) {
  let t
  return Promise.race([
    promise,
    new Promise((_, rej) => {
      t = setTimeout(() => rej(new Error(`超时 ${ms}ms：${what}`)), ms)
    }),
  ]).finally(() => clearTimeout(t))
}

/**
 * 带缓存的 fetch。kind: 'json' | 'text' | 'buffer'。
 * 缓存键 = URL + body 的 sha1；命中缓存时不发请求（可增量重跑）。
 * 每次尝试：AbortController + 硬截止（覆盖连接与读取响应体），失败按指数退避重试。
 */
export async function cachedFetch(url, { kind = 'json', method = 'GET', body, headers = {}, retries = 4, timeoutMs = ATTEMPT_TIMEOUT_MS } = {}) {
  const file = cachePath(url, { kind, method, body, headers })
  if (existsSync(file)) {
    stats.cached++
    const raw = await readFile(file)
    return kind === 'buffer' ? raw : kind === 'json' ? JSON.parse(raw.toString('utf8')) : raw.toString('utf8')
  }
  const host = new URL(url).host
  let lastErr
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) stats.retries++
    const done = await throttle(host)
    const ctrl = new AbortController()
    let res, buf
    try {
      ;({ res, buf } = await withDeadline(
        (async () => {
          const r = await fetch(url, {
            method,
            body,
            headers: { 'User-Agent': UA, 'Api-User-Agent': UA, ...headers },
            signal: ctrl.signal,
          })
          // 404 / 429 / 5xx 不读大响应体
          if (!r.ok) {
            r.body?.cancel().catch(() => {})
            return { res: r, buf: null }
          }
          return { res: r, buf: Buffer.from(await r.arrayBuffer()) }
        })(),
        timeoutMs,
        url,
      ))
    } catch (e) {
      ctrl.abort()
      done()
      lastErr = e
      if (process.env.DATA_VERBOSE !== '0') console.warn(`  ↻ 第 ${attempt + 1} 次失败（${e.message.slice(0, 120)}），重试`)
      await sleep(Math.min(2000 * 2 ** attempt, MAX_RETRY_WAIT_MS))
      continue
    }
    done()
    if (res.status === 404) {
      // 不存在的页面也缓存，避免重复请求
      stats.network++
      await mkdir(path.dirname(file), { recursive: true })
      const empty = kind === 'json' ? '{"__notFound":true}' : ''
      await writeFile(file, empty)
      return kind === 'json' ? { __notFound: true } : kind === 'buffer' ? Buffer.alloc(0) : ''
    }
    if (res.status === 429 || res.status >= 500) {
      const ra = Number(res.headers.get('retry-after'))
      lastErr = new Error(`HTTP ${res.status} ${url}`)
      const wait = Math.min((Number.isFinite(ra) && ra > 0 ? ra * 1000 : 3000 * 2 ** attempt) + 500, MAX_RETRY_WAIT_MS)
      console.warn(`  ↻ HTTP ${res.status}，${Math.round(wait / 1000)}s 后重试 ${url.slice(0, 100)}`)
      await sleep(wait)
      continue
    }
    if (!res.ok) {
      stats.failed++
      throw new Error(`HTTP ${res.status} ${url}`)
    }
    if (kind === 'json') {
      try {
        const parsed = JSON.parse(buf.toString('utf8'))
        // MediaWiki API 以 200 返回参数错误：不缓存，直接报错
        // World Bank API 以 200 返回 [{ message: [...] }] 表示错误：同样不缓存
        if (Array.isArray(parsed) && parsed.length === 1 && parsed[0]?.message) {
          stats.failed++
          throw Object.assign(new Error(`API 错误 ${JSON.stringify(parsed[0].message).slice(0, 200)} ${url}`), { fatal: true })
        }
        if (parsed && !Array.isArray(parsed) && parsed.error && parsed.error.code) {
          stats.failed++
          throw Object.assign(new Error(`API 错误 ${parsed.error.code}: ${parsed.error.info} ${url}`), { fatal: true })
        }
      } catch (e) {
        if (e.fatal) throw e
        lastErr = new Error(`非 JSON 响应 ${url}: ${buf.toString('utf8').slice(0, 200)}`)
        await sleep(Math.min(3000 * 2 ** attempt, MAX_RETRY_WAIT_MS))
        continue
      }
    }
    stats.network++
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, buf)
    return kind === 'buffer' ? buf : kind === 'json' ? JSON.parse(buf.toString('utf8')) : buf.toString('utf8')
  }
  stats.failed++
  throw lastErr
}

export async function sparql(query) {
  const url = 'https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(query)
  const data = await cachedFetch(url, { headers: { Accept: 'application/sparql-results+json' }, timeoutMs: 90_000 })
  return data.results.bindings
}

export const qidOf = (uri) => uri.replace('http://www.wikidata.org/entity/', '')

export async function readJSON(p, fallback) {
  try {
    return JSON.parse(await readFile(p, 'utf8'))
  } catch {
    return fallback
  }
}
export async function writeJSON(p, data) {
  await mkdir(path.dirname(p), { recursive: true })
  await writeFile(p, JSON.stringify(data, null, 2) + '\n')
}

export function chunk(arr, n) {
  const out = []
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n))
  return out
}

/** 以并发 limit 运行任务（默认 2，符合“并发 ≤2”） */
export async function pool(items, fn, limit = 2) {
  const results = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++
        results[idx] = await fn(items[idx], idx)
      }
    }),
  )
  return results
}

export function slugify(s) {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** 本地日期 YYYY-MM-DD（检索日期，按运行机器时区） */
export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
/** 日志：本地时间 + 时区标注 */
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone
export const log = (...a) => console.log(`[${new Date().toLocaleTimeString('zh-CN', { hour12: false })} ${TZ}]`, ...a)
