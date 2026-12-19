// 此程始终使用线上页面。仅在导航断网时显示重试页，不缓存账号、问答或旅行资料。
self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      url.origin !== self.location.origin || /^\/(?:api|app|downloads|media|assets|images|data)\//.test(url.pathname)) return

  event.respondWith(fetch(request).catch(() => new Response(
    `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>网络连接中断 · 此程</title>
    <style>body{min-height:90vh;display:grid;place-items:center;background:#fbfaf4;color:#174c40;font:16px/1.7 system-ui}main{padding:20px}h1{font-size:1.6rem}a{display:inline-block;color:white;padding:10px 23px;border-radius:28px;background:#0f6a52;text-decoration:none}</style>
    <main>此程　Tripscape<h1>暂时连不上网络</h1><p>联网后再试一次，就能继续查看旅行资料。</p>
    <a href="">重新加载</a></main></html>`,
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  )))
})
