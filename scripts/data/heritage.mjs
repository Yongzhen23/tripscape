// 名录编号与景点 QID 不是一一对应：一座建筑可能属于两个项目，一个项目也可能横跨多座城市。
// 逐处核对名录页、构成要素和百科正文，不用坐标半径或同城关系推断。名称采用便于旅行者辨认的中文简称。
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { cachePath, cachedFetch } from './lib.mjs'

// 编号、首次列入年份、英文题名锚点、中文名、关联景点、范围与阅读提示、该部分后续纳入年份（如有）。
const reviewed = [
  [438, 1987, 'The Great Wall', '长城', 'Q212610',
    '慕田峪是长城的一段。名录中的长城跨越多个地区，包含不同时期修筑的遗存。'],
  [439, 1987, 'Imperial Palaces', '明清故宫', 'Q80290',
    '北京故宫先列入名录，2004 年项目扩展到沈阳故宫。两座宫殿分属不同城市。'],
  [441, 1987, 'Mausoleum of the First Qin Emperor', '秦始皇陵及兵马俑坑', 'Q910180',
    '兵马俑坑是陵园的一部分。遗产范围还包括陵墓和周围的其他遗迹。'],
  [637, 1992, 'Jiuzhaigou Valley', '九寨沟风景名胜区', 'Q4111',
    '从谷底到山顶，海拔变化带来多样的森林生态。沿沟谷分布的湖泊、瀑布和钙华滩流也是这里的代表性景观。'],
  [547, 1990, 'Mount Huangshan', '黄山', 'Q36034',
    '花岗岩峰林、松树和云雾塑造了黄山的景观。山水画与文学中对黄山的长期描绘，也是它的遗产价值所在。'],
  [881, 1998, 'Temple of Heaven', '北京皇家祭坛——天坛', 'Q125445',
    '祭祀建筑、林木和道路组成完整的礼仪空间。坛墙和建筑的方圆之别表达了古人对天地的理解。'],
  [880, 1998, 'Summer Palace', '北京皇家园林——颐和园', 'Q4132',
    '园林借万寿山和昆明湖铺开，殿堂、长廊与桥梁把山水串联起来。'],
  [1714, 2024, 'Beijing Central Axis', '北京中轴线', 'Q80290 Q125445 Q164055 Q1074318',
    '从钟鼓楼到永定门，7.8 公里的中轴线串起 15 处遗产构成要素。故宫、天坛分别是其中一处，中国国家博物馆则与天安门广场等共同组成“天安门广场及建筑群”。'],
  [1442, 2014, 'Silk Roads:', '丝绸之路：长安—天山廊道的路网', 'Q1047061',
    '西安大雁塔是这项跨国遗产中的一处。沿线除了商贸与交通遗迹，还有记录佛教传播的寺塔。'],
  [1334, 2011, 'West Lake Cultural Landscape', '杭州西湖文化景观', 'Q502371',
    '遗产既包括西湖和三面环湖的群山，也包括堤、岛、寺塔等人工景观。历代诗画又影响了人们观看西湖的方式。'],
  [688, 1994, 'Historic Monuments of Ancient Kyoto', '古都京都的文化遗产', 'Q221716 Q270983 Q2859566 Q748040',
    '清水寺、鹿苑寺（金阁寺）、岚山的天龙寺和比叡山的延历寺同属这项遗产。列入名录的是这些寺院，并非整个岚山地区或整座比叡山。'],
  [816, 1997, 'Changdeokgung', '昌德宫建筑群', 'Q477157',
    '宫殿、生活区和后苑顺应地形布置，建筑轴线随着山势转折。'],
  [738, 1995, 'Jongmyo Shrine', '首尔宗庙', 'Q490497',
    '这里供奉朝鲜王朝历代君主及王后的神位。沿庭院展开的长殿与祭祀礼仪紧密相关。'],
  [1483, 2015, 'Singapore Botanic Gardens', '新加坡植物园', 'Q3046409',
    '这座热带植物园以文化遗产身份入选，园区记录了植物研究、引种、保护与教育的发展。'],
  [1328, 2010, 'Central Sector of the Imperial Citadel', '河内升龙皇城中心区', 'Q206219',
    '列入名录的是皇城中心区。地面上的建筑与地下叠压的遗迹，记录了多个时期在同一地点的营建。'],
  [668, 1992, 'Angkor', '吴哥遗址', 'Q43473 Q223665 Q654024 Q790099 Q790118 Q592846',
    '吴哥窟只是其中一处。吴哥城内的巴戎寺、巴普昂寺，以及塔布隆寺、女王宫等古迹，都可以放在高棉都城的演变中来看。'],
  [252, 1983, 'Taj Mahal', '泰姬陵', 'Q9141',
    '白色大理石陵墓是整组建筑的中心。沿水渠望去，花园、倒影和两侧建筑共同构成对称的景观。'],
  [251, 1983, 'Agra Fort', '阿格拉堡', 'Q171857',
    '红砂岩城墙内保留着莫卧儿王朝的宫殿、庭院和清真寺。阿格拉堡与德里红堡在名录中是两个项目。'],
  [255, 1986, 'Fatehpur Sikri', '法塔赫布尔西格里', 'Q179046',
    '阿克巴时期的这座都城作为首都只有约十年，城内仍保留着风格统一的宫殿和宗教建筑。'],
  [231, 2007, 'Red Fort Complex', '德里红堡建筑群', 'Q45957',
    '这座宫城得名于红砂岩外墙。名录项目还包括相邻、年代更早的萨利姆加尔堡。'],
  [232, 1993, "Humayun's Tomb", '德里的胡马雍陵', 'Q189648',
    '陵墓与几何分区的花园共同构成一座园陵，这种布局后来也影响了泰姬陵的设计。'],
  [121, 1979, 'Kathmandu Valley', '加德满都谷地', 'Q380384 Q889902 Q12946982 Q6122177 Q1062150',
    '这项遗产由七组古迹组成，包括三座城市的王宫广场、两座佛塔和两处印度教寺庙。'],
  [326, 1985, 'Petra', '佩特拉古城', 'Q5788',
    '红海和死海之间的商路在这里交汇。古城的一部分由石块砌成，另一部分直接从岩壁中凿出。'],
  [356, 1985, 'Historic Areas of Istanbul', '伊斯坦布尔历史区', 'Q80541 Q170495 Q178643',
    '托普卡帕宫、蓝色清真寺和苏莱曼清真寺分布在历史半岛上，从海面望去，穹顶与塔楼勾勒出城市天际线。'],
  [91, 1980, 'Historic Centre of Rome', '罗马历史中心及相关建筑', 'Q10285 Q99309 Q180212',
    '斗兽场、古罗马广场和万神殿都是罗马历史中心的古迹。项目在 1990 年扩展了范围。'],
  [286, 1984, 'Vatican City', '梵蒂冈城', 'Q12512 Q2943',
    '圣彼得大教堂和西斯汀小堂同属梵蒂冈城。两处的建筑、绘画与雕塑可以对照欣赏。'],
  [174, 1982, 'Historic Centre of Florence', '佛罗伦萨历史中心', 'Q51252 Q191739 Q29286 Q208633 Q271928 Q51177',
    '老桥连接阿尔诺河两岸。大教堂、旧宫、圣十字圣殿和乌菲齐所在的建筑群，与对岸的皮蒂宫同属这片历史城区。'],
  [394, 1987, 'Venice and its Lagoon', '威尼斯及其潟湖', 'Q172988 Q189883 Q217527 Q76925 Q52505 Q52517',
    '名录把城与潟湖放在一起。圣马可广场一带的建筑、岛屿之间的桥梁和水道，呈现了人们如何在水上营建城市。'],
  [83, 1979, 'Palace and Park of Versailles', '凡尔赛宫及其园林', 'Q2946',
    '宫殿与园林共同列入名录。穿过宫殿朝花园看去，轴线继续向水池、林地和远处的运河延伸。'],
  [600, 1991, 'Paris, Banks of the Seine', '巴黎塞纳河畔', 'Q243 Q19675 Q2981',
    '巴黎圣母院、卢浮宫和埃菲尔铁塔沿河分布。名录关注的是两岸建筑与城市空间在不同时代的变化。'],
  [488, 1988, 'Tower of London', '伦敦塔', 'Q62378',
    '白塔是这组历史建筑的核心。围绕它逐步形成的城墙、塔楼和宫室，记录了几个世纪的扩建。'],
  [426, 1987, 'Palace of Westminster', '威斯敏斯特宫、威斯敏斯特教堂及圣玛格丽特教堂', 'Q5933 Q41225',
    '大本钟所在的伊丽莎白塔属于威斯敏斯特宫。宫殿和附近两座教堂共同列入名录。'],
  [728, 1995, 'Old and New Towns of Edinburgh', '爱丁堡旧城和新城', 'Q212065 Q505950 Q1547466',
    '沿旧城山脊从城堡走向荷里路德宫，途中会经过圣吉尔斯大教堂。旧城的街巷与新城规则的街区形成鲜明对照。'],
  [320, 1984, 'Works of Antoni Gaudí', '安东尼·高迪的建筑作品', 'Q212867',
    '桂尔公园是最早列入的三处作品之一。高迪把步道、挡墙和建筑融进山坡，园林也是这项建筑遗产的一部分。'],
  [320, 1984, 'Works of Antoni Gaudí', '安东尼·高迪的建筑作品', 'Q48435',
    '圣家堂列入名录的部分是高迪设计的诞生立面和地下圣堂，范围不含整座教堂。', 2005],
  [759, 1996, 'Dutch Water Defence Lines', '荷兰水防线', 'Q855003',
    '阿姆斯特丹防线最先列入，2021 年扩展后与新荷兰水线合为一项遗产。'],
  [616, 1992, 'Historic Centre of Prague', '布拉格历史中心', 'Q193369 Q204871 Q421678 Q729370',
    '从城堡沿查理大桥跨过伏尔塔瓦河，就到了老城一侧。老城广场与市政厅的天文钟也在这片历史城区。'],
  [1033, 2001, 'Historic Centre of Vienna', '维也纳历史中心', 'Q211818 Q5943 Q46242',
    '圣斯蒂芬大教堂、霍夫堡和美景宫的建筑与园林，分别留下了中世纪和此后宫廷城市发展的痕迹。'],
  [896, 1999, 'Museumsinsel', '柏林博物馆岛', 'Q157298',
    '佩加蒙博物馆是岛上五座博物馆之一。这组馆舍本身也记录了博物馆建筑与展示方式的演变。'],
  [404, 1987, 'Acropolis, Athens', '雅典卫城', 'Q10288 Q242741 Q384813',
    '帕特农神庙、厄瑞克忒翁神庙和胜利女神神庙同处卫城。古典时期的建筑师利用了岩丘原有的高差。'],
  [537, 1990, 'Monasteries of Daphni', '达夫尼等三座拜占庭修道院', 'Q500444',
    '雅典附近的达夫尼修道院与另外两座修道院相距很远，却有相近的穹顶结构与马赛克装饰传统。'],
  [263, 1983, 'Monastery of the Hieronymites', '里斯本的热罗尼莫斯修道院和贝伦塔', 'Q215003 Q272781',
    '修道院和贝伦塔共同列入名录。两座建筑都在塔霍河口附近，见证了葡萄牙远洋航行的历史。'],
  [1152, 2004, 'Þingvellir National Park', '辛格韦德利国家公园', 'Q107370',
    '这里以文化遗产身份入选。公元 930 年起，冰岛人在这里举行露天议会，集会传统延续到 1798 年。'],
  [86, 1979, 'Memphis and its Necropolis', '孟菲斯及其墓地——从吉萨到代赫舒尔的金字塔群', 'Q13217298 Q37200 Q130958 Q192418',
    '这片遗产跨越多个墓地，包括吉萨的胡夫金字塔和狮身人面像，也包括萨卡拉的左塞尔阶梯金字塔。'],
  [87, 1979, 'Ancient Thebes', '底比斯古城及其墓地', 'Q133423 Q101583 Q260386 Q373909 Q835309 Q750209',
    '古城遗址分布在尼罗河两岸。西岸的墓地群包括帝王谷、王后谷和多座祭庙。图坦卡蒙墓在帝王谷内，门农巨像则立在阿蒙霍特普三世祭庙遗址前。'],
  [331, 1985, 'Medina of Marrakesh', '马拉喀什老城', 'Q1137533 Q258348 Q1920259 Q1277747 Q4837210',
    '从老城广场向南走，穿过阿格瑙门便进入昔日的王城街区。城墙外的梅纳拉花园也列在同一项目中，和老城分属两个片区。'],
  [1007, 2004, 'Cape Floral Region', '开普植物保护区', 'Q213360 Q1818952',
    '桌山国家公园是这一系列保护区的一部分。这里的芬博斯灌丛中有许多只在开普地区生长的植物。'],
  [36, 1979, 'Medina of Tunis', '突尼斯老城', 'Q1291779',
    '宰图纳大清真寺位于老城中心。它与周围的宗教学校、市集和其他历史建筑共同构成老城。'],
  [37, 1979, 'Archaeological Site of Carthage', '迦太基考古遗址', 'Q1018648',
    '比尔萨山是迦太基古城的核心区域之一。和山脚下的港口遗址一起看，可以理解城市与海上贸易的联系。'],
  [75, 1979, 'Grand Canyon National Park', '大峡谷国家公园', 'Q118841',
    '科罗拉多河长期下切，显露出层层岩石。峡谷的形态和崖壁上保存的地质记录都是重要看点。'],
  [307, 1984, 'Statue of Liberty', '自由女神像', 'Q9202',
    '雕像在巴黎制作后运往纽约。巴托尔迪设计的铜像外壳与埃菲尔设计的内部支撑共同构成这座纪念物。'],
  [412, 1987, 'Historic Centre of Mexico City', '墨西哥城历史中心与霍奇米尔科', 'Q610961 Q1139081 Q1517884',
    '宪法广场旁的主教座堂、国家宫和稍远的艺术宫都在历史中心。名录还包括城南的霍奇米尔科，那里保留着水道与农耕景观。'],
  [414, 1987, 'Pre-Hispanic City of Teotihuacan', '特奥蒂瓦坎古城', 'Q29238',
    '太阳金字塔是古城建筑群的一部分。把它与月亮金字塔和大道放在一起看，更容易看出古城的几何布局。'],
  [204, 1982, 'Old Havana', '哈瓦那旧城及其工事体系', 'Q15043487 Q1757628 Q1049302',
    '遗产范围从老城广场与街道延伸到港湾入口两侧，既有主教座堂，也包括皇家军事城堡和拉卡瓦尼亚要塞。'],
  [1100, 2012, 'Rio de Janeiro:', '里约热内卢的山海城市景观', 'Q79961 Q506938 Q210722 Q202730 Q224101',
    '从科尔科瓦多山顶的基督像向海面望去，可以辨认糖面包山和沿海街区。名录涉及瓜纳巴拉湾的湾口及部分人工岸线，也包括科帕卡瓦纳湾沿岸的景观，不涵盖整个瓜纳巴拉湾。'],
  [303, 1984, 'Iguazu National Park', '伊瓜苏国家公园（阿根廷）', 'Q474205',
    '这里的名录编号对应阿根廷一侧。瀑布群与周围的亚热带森林共同构成这片自然遗产。'],
  [274, 1983, 'Historic Sanctuary of Machu Picchu', '马丘比丘历史保护区', 'Q676203',
    '印加遗址坐落在安第斯山与亚马孙盆地交会的山地森林中。梯田、建筑和周围山地共同构成这片双重遗产。'],
  [273, 1983, 'City of Cuzco', '库斯科城', 'Q817594',
    '太阳神殿是印加时期库斯科的宗教建筑。后来的教堂和宫殿沿用古城的布局，部分直接建在印加石墙上。'],
  [166, 2007, 'Sydney Opera House', '悉尼歌剧院', 'Q45178',
    '港湾边的壳形屋顶既是建筑造型，也是结构设计的一部分。从不同方向接近，屋顶轮廓和水面的关系会不断变化。'],
  [1131, 2004, 'Royal Exhibition Building', '皇家展览馆和卡尔顿花园', 'Q829338',
    '展览馆和周边花园共同列入名录，保留了墨尔本举办 1880 年和 1888 年两次国际展览的历史。'],
]

const list = 'https://whc.unesco.org/en/list/xml/'
const page = (id) => `https://whc.unesco.org/en/list/${id}/`
const request = { kind: 'text' }
const ids = new Set(reviewed.map(([id]) => id))

// 组成部分以世界遗产中心地图页的地理数据表为准。单一遗产区内的建筑另据管理部门核对。
const maps = {
  86: ['86-002 Pyramid fields from Giza to Dahshur'],
  87: ['087-003 Ancient Thebes Necropolis'],
  91: ['91quater-001 Historic Centre of Rome'],
  121: ['121bis-001 Hanuman Dhoka Durbar Square', '121bis-004 Swayambhu', '121bis-005 Bauddhanath', '121bis-006 Pashupati', '121bis-007 Changunarayan'],
  204: ['204-001 Old Havana', '204-003 Fortaleza San Carlos de la Cabaña'],
  263: ['263bis-001 Monastery of the Hieronymites', '263bis-002 Tower of Belem'],
  273: ['273-001 Main Square and Historic Centre'],
  320: ['320-001 Park Güell', '320-005 Nativity Façade and Crypt of the Basílica de la Sagrada Família'],
  331: ["331-001 Médina et le jardin d'Agdal", '331-002 Jardin de la Menara'],
  356: ['356bis-001 Sultanahmet Urban Archaeological', '356bis-002 Suleymaniye Mosque'],
  412: ['412-001 Historic Centre of Mexico City'],
  439: ['439-001 The Imperial Palace of the Ming and Qing Dynasties in Beijing', '439-002 The Imperial Palace of the Qing Dynasty in Shenyang'],
  537: ['537-002 Monastery of Daphni'],
  616: ['616bis-001 Historic Centre of Prague'],
  668: ['668-001 Angkor', '668-003 Banteay Srei'],
  688: ['688-004 Kiyomizu-dera', '688-005 Enryaku-ji', '688-012 Tenryu-ji', '688-013 Rokuon-ji'],
  1100: ['1100rev-004 Mouth of Guanabara Bay and Manmade Shorelines'],
  1442: ['1442-030 Great Wild Goose Pagoda'],
}
const scopeSources = new Map(Object.entries(maps).map(([id, anchors]) => [Number(id), {
  url: page(id) + 'maps/', org: '联合国教科文组织世界遗产中心', title: '项目地图与组成部分', lang: 'en', anchors,
}]))
scopeSources.set(1714, {
  url: 'https://www.beijing.gov.cn/tsbj/sxym/202408/t20240802_3765724.html',
  org: '北京市人民政府', title: '北京中轴线：在世界遗产中“漫步”', lang: 'zh', updated: '2024-08-02',
  anchors: ['中轴线全长7.8公里，共包含15处遗产构成要素', '天安门广场及建筑群由天安门广场、人民英雄纪念碑、毛主席纪念堂、人民大会堂、中国国家博物馆共同构成'],
})

export async function fetchHeritage() {
  await cachedFetch(list, request)
  for (const id of ids) await cachedFetch(page(id), request)
  for (const { url } of scopeSources.values()) await cachedFetch(url, request)
  return ids.size
}

// 只读名录中结构固定的标量，长篇描述和 HTML 不发布。名录编号、题名、年份与详情页必须一致。
export async function checkedHeritage(candidates) {
  const xml = await readFile(cachePath(list, request), 'utf8')
  const rows = new Map()
  for (const [row] of xml.matchAll(/<row>[\s\S]*?<\/row>/g)) {
    const field = (tag) => row.match(new RegExp(`<${tag}>([^<]+)</${tag}>`))?.[1]
    const id = Number(field('id_number'))
    if (!ids.has(id)) continue
    assert(!rows.has(id) && field('http_url') === page(id).slice(0, -1), `请核对世界遗产编号：${id}`)
    rows.set(id, field)
  }
  const result = new Map()
  const scopes = new Map()
  for (const [id, { anchors, ...ref }] of scopeSources) {
    const file = cachePath(ref.url, request)
    const text = (await readFile(file, 'utf8')).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/&#039;|&apos;/g, "'")
    assert(ids.has(id) && anchors.every((s) => text.includes(s)), `请复核世界遗产范围：${id} ${ref.url}`)
    const accessed = (await stat(file)).mtime.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
    scopes.set(id, { ...ref, accessed })
  }
  for (const [id, year, name, title, qids, note, added] of reviewed) {
    const field = rows.get(id)
    const category = { Cultural: '文化遗产', Natural: '自然遗产', Mixed: '文化与自然双重遗产' }[field?.('category')]
    const path = cachePath(page(id), request)
    const html = await readFile(path, 'utf8')
    const accessed = (await stat(path)).mtime.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
    const site = field?.('site')?.replaceAll('&apos;', "'").replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    assert(category && site?.startsWith(name) && Number(field('date_inscribed')) === year &&
      html.includes(`<title>${name}`) && html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').includes(`Date of Inscription: ${year}`),
      `请复核世界遗产项目：${id} ${name}`)
    if (added) assert.equal(field('secondary_dates'), String(added), `请复核扩展年份：${id}`)
    for (const qid of qids.split(' ')) {
      const entries = result.get(qid) ?? []
      assert(candidates[qid]?.article?.qid === qid && !entries.some((h) => h.id === id), `请核对世界遗产关联：${id} ${qid}`)
      entries.push({ id, title, category, year, added, note, accessed, scope: scopes.get(id) })
      result.set(qid, entries)
    }
  }
  return result
}
