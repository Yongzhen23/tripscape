// 把 docs/materials/素材/图片 里的 15 张景观照片压成 webp（1600 宽 + 800 宽缩略图），
// 并把网站地图 17_网站地图.png 转成 webp，输出到 public/images/。
// 注意：docs/materials（小组原始课程资料）不在版本库中，需要本地自行放置后才能运行本脚本。
// public/images/ 已是生成好的结果，npm run dev / build 不依赖本脚本。
import sharp from 'sharp'
import { readdirSync, mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'docs/materials/素材/图片')
const out = join(root, 'public/images')
if (!existsSync(src)) {
  console.error('未找到 docs/materials/素材/图片：原始课程资料未纳入版本库，请先在本地放置。public/images/ 中已有生成好的图片。')
  process.exit(1)
}
mkdirSync(out, { recursive: true })

for (const f of readdirSync(src).filter((n) => n.endsWith('.jpg'))) {
  const id = f.slice(0, 5) // R0002
  const img = sharp(join(src, f)).rotate()
  const meta = await img.metadata()
  await img.clone().resize({ width: Math.min(1600, meta.width ?? 1600) }).webp({ quality: 78 }).toFile(join(out, `${id}.webp`))
  await img.clone().resize({ width: 800 }).webp({ quality: 74 }).toFile(join(out, `${id}-800.webp`))
  console.log(id, meta.width, meta.height)
}
await sharp(join(root, 'docs/materials/17_网站地图.png')).resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 85 }).toFile(join(out, 'sitemap.webp'))
console.log('sitemap done')
