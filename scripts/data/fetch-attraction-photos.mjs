// Wikidata 首图缺失或许可不符时，单独选图。按作品名核对，不能自动选取搜索结果的第一张。
import assert from 'node:assert/strict'
import path from 'node:path'
import { mkdir, stat } from 'node:fs/promises'
import sharp from 'sharp'
import { ROOT, cachePath, cachedFetch, writeJSON } from './lib.mjs'

const selections = {
  Q482485: ['Front view of the Imperial Throne Hall Geunjeongjeon at Gyeongbokgung Palace with blue sky in Seoul.jpg', '景福宫勤政殿与殿前广场'],
  Q477157: ['Changdeokgung-Injeongjeon.jpg', '昌德宫仁政殿正面与彩绘屋檐'],
  Q171857: ['20191204 Czerwony Fort w Agrze 1014 6679 DxO.jpg', '阿格拉堡的红砂岩城墙和入口'],
  Q233678: ['Jama Mosque Old Delhi, full view.jpg', '从庭院看贾玛清真寺的穹顶与双塔'],
  Q45957: ['Delhi fort.jpg', '德里红堡城墙与正门'],
  Q1318766: ['Tomb of Itimad-ud-daulah.jpg', '国柱陵内部的装饰墙面和石棺'],
  Q91274: ['Galata, Beyoğlu - Aerial view - 01.jpg', '俯瞰加拉达塔及周围街区'],
  Q204871: ['Charles Bridge (Karlův most), Vltava River, Prague, 2015.jpg', '查理大桥、伏尔塔瓦河与布拉格城堡'],
  Q245347: ['The India Gate, originally named the All India War Memorial, Delhi, India.jpg', '新德里印度门与周围草坪'],
  Q850593: ['La Rambla - panoramio (1).jpg', '兰布拉大道的林荫步行街'],
  Q940843: ['LotusDelhi.jpg', '夜色中灯光照亮的莲花寺'],
  Q822881: ['Catalunya Barcelona1 tango7174.jpg', '从高处看加泰罗尼亚广场'],
  Q76925: ['Porto di Lido-San Nicolò.jpg', '空中俯瞰威尼斯潟湖与出海口'],
  Q1353869: ['Melbourne Museum 2012.JPG', '墨尔本博物馆外的玻璃幕墙和长廊'],
  Q421678: ['Christmas Old Town Square Prague 2007.jpg', '2007 年布拉格老城广场的圣诞市集'],
  Q13700: ['Una orilla del lago de texcoco 01.jpg', '特斯科科湖沿岸的水面和草地'],
}

const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
  action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo',
  iiprop: 'url|size|mime|extmetadata', iiurlwidth: '1280',
  iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist',
  titles: Object.values(selections).map(([file]) => `File:${file}`).join('|'),
})
const { query } = await cachedFetch(url)
const retrievedAt = (await stat(cachePath(url))).mtime.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
const dir = path.join(ROOT, 'public/images/attractions')
await mkdir(dir, { recursive: true })
const photos = {}
for (const [qid, [work, alt]] of Object.entries(selections)) {
  const info = query.pages.find((p) => p.title === `File:${work}`)?.imageinfo?.[0]
  assert(info?.thumburl && info.descriptionurl, `图片不可用：${work}`)
  const m = info.extmetadata
  const license = m.LicenseShortName?.value
  const licenseUrl = m.LicenseUrl?.value?.replace(/^http:/, 'https:')
  const author = m.Artist?.value?.replace(/<[^>]+>/g, '').trim()
  assert(author && /^(CC0|CC BY(-SA)? \d\.\d)$/.test(license) && licenseUrl?.startsWith('https://creativecommons.org/'), `请复核署名与许可：${work}`)
  const data = await cachedFetch(info.thumburl, { kind: 'buffer' })
  const image = sharp(data).rotate()
  const save = (width, file) => image.clone().resize({ width, withoutEnlargement: true }).webp({ quality: 72, effort: 5 }).toFile(path.join(dir, file))
  const { width, height } = await save(1120, `${qid}.webp`)
  await save(640, `${qid}-640.webp`)
  photos[qid] = {
    src: `/images/attractions/${qid}.webp`, thumb: `/images/attractions/${qid}-640.webp`,
    width, height, alt, work, author, license, licenseUrl, pageUrl: info.descriptionurl,
    source: 'Wikimedia Commons', retrievedAt,
  }
}
await writeJSON(path.join(ROOT, 'src/data/generated/attraction-photos.json'), photos)
console.log(`已生成 ${Object.keys(photos).length} 张景点补图及缩略图。`)
