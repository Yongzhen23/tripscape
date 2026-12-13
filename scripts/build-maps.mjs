// npm run maps —— 用 Natural Earth（公有领域）矢量数据渲染：
//   public/maps/globe-4096.webp / globe-2048.webp  地球仪贴图（等距圆柱投影，绿色陆地 + 深蓝海洋 + 细国界）
//   public/maps/countries-110m.json               用于识别和高亮国家的多边形
// 运行前将 GeoJSON 放入 scripts/data/.cache/ne/（见 README）。
import { readFile, writeFile, mkdir } from 'node:fs/promises'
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

const GLOBE = {
  ocean: '#16324f',
  land: '#6f9a6b',
  land2: '#5f8a5d',
  coast: '#a9c7a0',
  border: '#4f7a50',
  lake: '#1f4266',
  grat: '#2b4c70',
}

function rings(geom) {
  if (!geom) return []
  if (geom.type === 'Polygon') return geom.coordinates
  if (geom.type === 'MultiPolygon') return geom.coordinates.flat()
  return []
}
function pathFor(features, project) {
  let d = ''
  for (const f of features) {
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

await globe(4096)
await globe(2048)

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
  await writeFile(path.join(OUT, 'countries-110m.json'), JSON.stringify(out))
  console.log(`国家多边形 ${out.length} 个 → public/maps/countries-110m.json`)
}
