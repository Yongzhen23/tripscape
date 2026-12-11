// 一次性脚本：从 11_素材交接清单.csv + 05_内容映射表.txt 生成 src/data/sources.ts（R0001–R0060 管理元数据）
// 注意：docs/materials（小组原始课程资料）不在版本库中，需要本地自行放置后，在项目根目录运行 node scripts/gen-sources.mjs。
// src/data/sources.ts 已是生成好的结果，npm run dev / build 不依赖本脚本。
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
for (const f of ['docs/materials/11_素材交接清单.csv', 'docs/materials/05_内容映射表.txt']) {
  if (!existsSync(f)) {
    console.error(`未找到 ${f}：原始课程资料未纳入版本库，请先在本地放置。src/data/sources.ts 已是生成好的结果。`)
    process.exit(1)
  }
}
const csv = readFileSync('docs/materials/11_素材交接清单.csv', 'utf8').replace(/^﻿/, '')
function parse(text) {
  const rows = []; let row = [], f = '', q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++ } else q = false } else f += c }
    else if (c === '"') q = true
    else if (c === ',') { row.push(f); f = '' }
    else if (c === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = '' }
    else f += c
  }
  if (f || row.length) { row.push(f); rows.push(row) }
  return rows
}
const [head, ...rows] = parse(csv)
const idx = Object.fromEntries(head.map((h, i) => [h, i]))
const types = {}
for (const line of readFileSync('docs/materials/05_内容映射表.txt', 'utf8').split('\n')) {
  const m = line.match(/^(R\d{4}) \| [^|]+ \| ([^|]+) \|/)
  if (m) types[m[1]] = m[2].trim()
}
const cleanAuthor = {
  R0008: 'Yann；King of Hearts 编辑；Jbarta 衍生作品',
  R0011: 'Pedro Szekely',
}
const out = {}
for (const r of rows) {
  const g = (k) => (r[idx[k]] ?? '').trim()
  const id = g('编号'); if (!/^R\d{4}$/.test(id)) continue
  const proc = g('处理方式')
  let license, licenseUrl
  if (g('内容形式') === '图像') { license = g('使用许可'); licenseUrl = g('许可链接') }
  else if (proc === '官方入口') license = '仅链接：站外官方页面，本站不转载其内容'
  else if (proc === '复用组员素材') license = '小组原稿（依据来源页核对事实）'
  else license = '小组依据来源页重新撰写的中文整理稿，非原文转载'
  const item = {
    id, title: g('名称'), contentType: types[id] ?? '', org: g('来源机构'), sourceTitle: g('来源页标题或作品名'),
    url: g('来源'), updated: g('来源标注日期') && g('来源标注日期') !== '未提供' ? g('来源标注日期') : null,
    accessed: g('本次查阅日期'), license, ...(licenseUrl ? { licenseUrl } : {}),
    ...(g('内容形式') === '图像' ? { author: cleanAuthor[id] ?? g('素材作者') } : {}),
    language: g('素材语言'), note: g('备注'),
  }
  out[id] = item
}
const body = `// 由 scripts/gen-sources.mjs 从 docs/materials/11_素材交接清单.csv 生成（R0001–R0060 管理元数据）。
// “更新时间”对应元数据“来源更新日期”：交接清单全部为“未提供”，因此 updated 为 null，页面显示“来源未标注”，不以采集/查阅日期代替。
import type { SourceItem } from './types'

export const sources: Record<string, SourceItem> = ${JSON.stringify(out, null, 2)}
`
writeFileSync('src/data/sources.ts', body)
console.log(Object.keys(out).length, 'sources')
