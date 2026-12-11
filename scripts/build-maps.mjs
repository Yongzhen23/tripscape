// npm run maps —— 用 Natural Earth（公有领域）矢量数据渲染：
//   public/maps/globe-4096.webp / globe-2048.webp  地球仪贴图（等距圆柱投影，纸白陆地 + 灰蓝海洋 + 细国界）
//   public/maps/<slug>.webp                         沙盘页迷你地图（以城市为中心、半宽 MAP_HALF_W 经度的局部等距投影，480×360）
// 前端按同一投影公式（src/lib/geo.ts）把城市与景点坐标画到迷你地图上，保证位置一致。
// 数据：scripts/data/.cache/ne/ne_50m_land / ne_50m_admin_0_countries / ne_50m_lakes（npm run maps 前需先下载，见 README）。
import { readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const NE = path.join(ROOT, 'scripts/data/.cache/ne')
const OUT = path.join(ROOT, 'public/maps')
await mkdir(OUT, { recursive: true })
const readJSON = async (p) => JSON.parse(await readFile(p, 'utf8'))

const land = await readJSON(path.join(NE, 'ne_50m_land.geojson'))
const countries = await readJSON(path.join(NE, 'ne_50m_admin_0_countries.geojson'))
const lakes = await readJSON(path.join(NE, 'ne_50m_lakes.geojson'))
const cities = await readJSON(path.join(ROOT, 'src/data/generated/cities.json'))

// 与 src/lib/geo.ts 保持一致
const MAP_HALF_W = 5 // 迷你地图半宽（经度，乘以 cos(纬度) 后的等距度数）
const MAP_W = 480
const MAP_H = 360

// 地球仪：深蓝海洋 + 绿色陆地（第三轮反馈）；迷你地图保持浅色纸面，便于在玻璃面板上阅读
const GLOBE = {
  ocean: '#16324f',
  oceanEdge: '#1d3d5e',
  land: '#6f9a6b',
  land2: '#5f8a5d',
  coast: '#a9c7a0',
  border: '#4f7a50',
  lake: '#1f4266',
  grat: '#2b4c70',
}
const COLORS = {
  ocean: '#cdd8d6',
  land: '#f6f3ec',
  coast: '#8f9b97',
  border: '#b9bdb5',
  lake: '#cdd8d6',
  grat: '#e3e9e7',
}

function rings(geom) {
  if (!geom) return []
  if (geom.type === 'Polygon') return geom.coordinates
  if (geom.type === 'MultiPolygon') return geom.coordinates.flat()
  return []
}
function pathFor(features, project, filter = () => true) {
  let d = ''
  for (const f of features) {
    if (!filter(f)) continue
    for (const ring of rings(f.geometry)) {
      let first = true
      for (const [lon, lat] of ring) {
        const [x, y] = project(lon, lat)
        d += `${first ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
        first = false
      }
      d += 'Z'
    }
  }
  return d
}
function bbox(f) {
  let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity
  for (const r of rings(f.geometry)) for (const [x, y] of r) {
    if (x < a) a = x
    if (y < b) b = y
    if (x > c) c = x
    if (y > e) e = y
  }
  return [a, b, c, e]
}

// ---------- 地球仪贴图 ----------
async function globe(W) {
  const H = W / 2
  const project = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H]
  let grat = ''
  for (let lon = -180; lon <= 180; lon += 15) grat += `M${project(lon, 90)[0]} 0V${H}`
  for (let lat = -75; lat <= 75; lat += 15) grat += `M0 ${project(0, lat)[1]}H${W}`
  const sw = W / 4096
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${GLOBE.land2}"/><stop offset=".5" stop-color="${GLOBE.land}"/><stop offset="1" stop-color="${GLOBE.land2}"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="${GLOBE.ocean}"/>
<path d="${grat}" stroke="${GLOBE.grat}" stroke-width="${1.4 * sw}" fill="none" opacity=".8"/>
<path d="${pathFor(land.features, project)}" fill="url(#lg)" stroke="${GLOBE.coast}" stroke-width="${1.6 * sw}" stroke-linejoin="round"/>
<path d="${pathFor(lakes.features, project)}" fill="${GLOBE.lake}" stroke="${GLOBE.coast}" stroke-width="${0.8 * sw}"/>
<path d="${pathFor(countries.features, project)}" fill="none" stroke="${GLOBE.border}" stroke-width="${1.1 * sw}" stroke-linejoin="round" opacity=".9"/>
</svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(path.join(OUT, `globe-${W}.webp`))
  console.log(`globe-${W}.webp`)
}

// ---------- 迷你地图 ----------
async function miniMap(c) {
  const { lat: lat0, lon: lon0 } = c.coord
  const k = Math.cos((lat0 * Math.PI) / 180)
  const halfH = (MAP_HALF_W * MAP_H) / MAP_W
  const project = (lon, lat) => [MAP_W / 2 + (((lon - lon0) * k) / MAP_HALF_W) * (MAP_W / 2), MAP_H / 2 - ((lat - lat0) / halfH) * (MAP_H / 2)]
  const lonSpan = MAP_HALF_W / k + 1
  const near = (f) => {
    const [a, b, cc, e] = bbox(f)
    return !(cc < lon0 - lonSpan || a > lon0 + lonSpan || e < lat0 - halfH - 1 || b > lat0 + halfH + 1)
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${MAP_W}" height="${MAP_H}" viewBox="0 0 ${MAP_W} ${MAP_H}">
<rect width="${MAP_W}" height="${MAP_H}" fill="${COLORS.ocean}"/>
<path d="${pathFor(land.features, project, near)}" fill="${COLORS.land}" stroke="${COLORS.coast}" stroke-width="1" stroke-linejoin="round"/>
<path d="${pathFor(lakes.features, project, near)}" fill="${COLORS.lake}" stroke="${COLORS.coast}" stroke-width=".6"/>
<path d="${pathFor(countries.features, project, near)}" fill="none" stroke="${COLORS.border}" stroke-width="1" stroke-dasharray="3 2" stroke-linejoin="round"/>
</svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 80 }).toFile(path.join(OUT, `${c.slug}.webp`))
}

await globe(4096)
await globe(2048)
let n = 0
for (const c of cities) if (c.coord) {
  await miniMap(c)
  n++
}
console.log(`迷你地图 ${n} 张 → public/maps/`)

// ---------- 地球仪国家多边形（1:110m，点击识别国家并高亮） ----------
{
  const c110 = await readJSON(path.join(NE, 'ne_110m_admin_0_countries.geojson'))
  const r2 = (x) => Math.round(x * 100) / 100
  // 中文名优先用 Natural Earth 的 NAME_ZH；少数按中文网站通行叫法覆盖
  const ZH = { TWN: '台湾', CHN: '中国', KOR: '韩国', PRK: '朝鲜' }
  const out = c110.features.map((f) => ({
    a3: f.properties.ADM0_A3,
    zh: ZH[f.properties.ADM0_A3] ?? f.properties.NAME_ZH ?? f.properties.NAME,
    en: f.properties.NAME,
    rings: rings(f.geometry).map((ring) => ring.map(([lon, lat]) => [r2(lon), r2(lat)])),
  }))
  const { writeFile } = await import('node:fs/promises')
  await writeFile(path.join(OUT, 'countries-110m.json'), JSON.stringify(out))
  console.log(`国家多边形 ${out.length} 个 → public/maps/countries-110m.json`)
}
