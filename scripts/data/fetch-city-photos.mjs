// Wikidata 城市首图缺失、许可不符或长宽比过扁时，单独从 Wikimedia Commons 核对选图并转 webp 本地托管。
import assert from 'node:assert/strict'
import path from 'node:path'
import { mkdir, stat } from 'node:fs/promises'
import sharp from 'sharp'
import { ROOT, cachePath, cachedFetch, writeJSON } from './lib.mjs'

const selections = {
  Q1353: ['Rashrapati Bhavan in September 2024.jpg', '新德里总统府与莫卧儿花园水景'],
  Q727: ['Amsterdam Canal Tour.jpg', '阿姆斯特丹运河、三孔砖桥与圣尼古拉教堂穹顶'],
  Q641: ["Doge's Palace (Venice) at night 2023-msu-2023-0I9A6405-.jpg", '威尼斯总督宫与圣马可广场蓝调夜景'],
}

const url =
  'https://commons.wikimedia.org/w/api.php?' +
  new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1280',
    iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist',
    titles: Object.values(selections)
      .map(([file]) => `File:${file}`)
      .join('|'),
  })

const { query } = await cachedFetch(url)
const retrievedAt = (await stat(cachePath(url))).mtime.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
const dir = path.join(ROOT, 'public/images/cities')
await mkdir(dir, { recursive: true })
const photos = {}

for (const [qid, [work, alt]] of Object.entries(selections)) {
  const info = query.pages.find((p) => p.title === `File:${work}`)?.imageinfo?.[0]
  assert(info?.thumburl && info.descriptionurl, `图片不可用：${work}`)
  const m = info.extmetadata
  const license = m.LicenseShortName?.value
  const licenseUrl = m.LicenseUrl?.value?.replace(/^http:/, 'https:')
  const author = m.Artist?.value?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  assert(
    author && /^(CC0|CC BY(-SA)? \d\.\d)$/.test(license) && licenseUrl?.startsWith('https://creativecommons.org/'),
    `请复核署名与许可：${work} (${license} / ${author})`,
  )
  const data = await cachedFetch(info.thumburl, { kind: 'buffer' })
  const image = sharp(data).rotate()
  const save = (width, file) =>
    image
      .clone()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 76, effort: 5 })
      .toFile(path.join(dir, file))
  const { width, height } = await save(1120, `${qid}.webp`)
  await save(640, `${qid}-640.webp`)
  photos[qid] = {
    src: `/images/cities/${qid}.webp`,
    thumb: `/images/cities/${qid}-640.webp`,
    width,
    height,
    alt,
    work,
    author,
    license,
    licenseUrl,
    pageUrl: info.descriptionurl,
    source: 'Wikimedia Commons',
    retrievedAt,
  }
}

await writeJSON(path.join(ROOT, 'src/data/generated/city-photos.json'), photos)
console.log(`已生成 ${Object.keys(photos).length} 张城市补图及缩略图。`)
