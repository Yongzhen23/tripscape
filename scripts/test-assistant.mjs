// npm run test:assistant [-- --url http://127.0.0.1:3500 --provider gemini]
// 测试 /api/assistant：
//   · 服务端已配置（status=ready）→ 实际问 2 个问题，打印回答、引用、提供商与模型、耗时
//   · 未配置 → 验证 GET 返回 not_configured、POST 返回 503 + status=not_configured
// 提供商由服务端环境变量 AI_PROVIDER 决定（gemini 默认 / deepseek / workers-ai / anthropic）；--provider 只用于核对服务端实际使用的提供商，
// 省略时跟随本地环境变量 AI_PROVIDER（若已设置），都没有则不核对。
// 先启动服务：npm run dev（3500，Vite 中间件）或 wrangler pages dev --port 3500（Pages Functions）。
const args = Object.fromEntries(
  process.argv
    .slice(2)
    .join(' ')
    .split(/\s*--/)
    .filter(Boolean)
    .map((s) => s.trim().split(/\s+/)),
)
const base = (args.url || process.env.ASSISTANT_URL || 'http://localhost:3500').replace(/\/$/, '')
const url = `${base}/api/assistant`
const expected = (args.provider || process.env.AI_PROVIDER || '').trim().toLowerCase() || null
const QUESTIONS = [
  { question: '北京适合几月去？参考费用大概多少？', page: { kind: 'destination', slug: 'beijing' } },
  { question: '我想 10 月去欧洲看历史古迹，预算每人 1 万元、7 天，有什么推荐？', page: null },
]

let failed = false
const check = (ok, msg) => {
  console.log(`${ok ? '✔' : '✘'} ${msg}`)
  if (!ok) failed = true
}

const status = await fetch(url).then((r) => r.json())
console.log(`GET ${url} →`, JSON.stringify(status))
if (expected) check(status.provider === expected, `服务端提供商为 ${expected}（实际 ${status.provider}）`)

if (status.status !== 'ready') {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(QUESTIONS[0]) })
  const j = await r.json()
  check(status.status === 'not_configured', 'GET 返回 not_configured')
  check(r.status === 503 && j.status === 'not_configured', `POST 返回 503 + not_configured（${r.status} ${j.message}）`)
} else {
  for (const q of QUESTIONS) {
    const t0 = Date.now()
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(q) })
    const j = await r.json()
    console.log(`\n—— 问：${q.question}`)
    console.log(`   状态 ${r.status} · ${j.provider ?? ''} ${j.model ?? ''} · ${((Date.now() - t0) / 1000).toFixed(1)}s · 上下文 ${j.contextDocs ?? '-'} 篇`)
    if (j.status !== 'ok') {
      check(false, `回答失败：${j.message}`)
      continue
    }
    console.log(j.answer)
    console.log('   引用：')
    for (const c of j.citations) console.log(`   · ${c.title} ${c.route} ${c.sources.map((s) => s.url).slice(0, 2).join(' ')}`)
    check(/[一-鿿]/.test(j.answer), '回答为中文')
    check(j.citations.length > 0, '返回结构化引用')
  }
}
process.exit(failed ? 1 : 0)
