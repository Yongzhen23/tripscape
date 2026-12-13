// 发布已有 QID 的补充层。原始响应留在 .cache；正式包中仅包含核对过的字段、导言节选和版本号。
import path from 'node:path'
import assert from 'node:assert/strict'
import { CACHE_DIR, ROOT, readJSON, writeJSON } from './lib.mjs'
import { areaRoutes, articleDirections, bilingualHistory, historyEditions, introductions, milestoneReviews, milestones, notes, stationRoutes } from './attraction-notes.mjs'
import { followUps, stories } from './attraction-stories.mjs'
import { checkedOfficialHistory, checkedPeriod, checkedYear, matchesRomanceDate, officialHistory, sortedMilestones } from './official-history.mjs'
import { checkedHeritage } from './heritage.mjs'

const dir = path.join(ROOT, 'src/data/generated')
const places = await readJSON(path.join(dir, 'attractions.json'))
const candidates = await readJSON(path.join(CACHE_DIR, 'attraction-sources.json'))
assert(candidates, '请先运行 npm run data:fetch:attractions')

function revision({ title, revision, updated, accessed }) {
  assert(Number.isSafeInteger(revision) && updated && accessed, `来源版本不完整：${title}`)
  return { title, revision, updated, accessed }
}

// 部分原导言后半段有过期的排名、推测或相互矛盾的叙述。只选用核对过的句子。
const excerptEnd = {
  Q6501000: '大致位于现在关中平原的西安和咸阳附近。',
  Q317034: '位于香港尖沙咀柯士甸道西1号。',
  Q57965: '其高度为634公尺',
  Q183536: '以符合航空安全法规。',
  Q752407: '总高度达到165米。',
  Q1059910: '拉玛三世继位后，亦大举扩建及装修此寺。',
  Q889902: '作为加德满都谷地的一部分被列入世界遗产。',
  Q179839: '金角湾在古代也是个重要的商业据点。',
  Q23402: '摄影、建筑等领域。',
  Q6373: '自1759年1月15日起正式对公众开放',
  Q739993: '黑犀牛、豹、狮子等野生动物。',
  Q180615: '在2002年开始成为奥斯卡颁奖典礼的举行地。',
  Q745608: '天堂市和温彻斯特市（Winchester）的未收编城镇内。',
  Q845846: '集酒店、赌场及观光塔一身之复合设施',
  Q713960: '酒店在1993年开幕时是世界上最大的饭店。',
  Q777052: '得名于阿根廷独立日1816年7月9日。',
  Q828336: '使遗址的局部在库斯科毁灭性地震中得以幸存。',
  Q817594: '巨大又紧密相扣的石块建成的印加石墙仍然屹立。',
  Q1470076: '高317.6公尺。',
  Q217527: '是位于意大利威尼斯的主要公共广场。',
  Q133423: '和西谷（猴子谷）。',
  Q654024: '由高棉国王阇耶跋摩七世下令兴建',
  Q19675: '《萨莫色雷斯的胜利女神》等。',
  Q630135: '毗连滨海蓄水池。',
  Q37200: '埃及学家们认为这座金字塔是他的陵墓。',
  Q13217298: '多处墓地及一个工人的村落等。',
  Q130958: '高约20.22米（66.34英尺）。',
  Q201219: '其建筑于1901年落成。',
  Q192418: '位于塞加拉（Saqqara）。',
  Q260386: '王后谷在古埃及时代被称为“Ta-set-neferu”。',
  Q210722: '的形状而得名。',
  Q208811: '为了举行第一届现代奥林匹克运动会而进行重建。',
  Q610961: '2座钟楼内有25口钟。',
  Q223207: '上海市民也常简称其为“东方明珠”。',
  Q130478: '楼高346米',
  Q10288: '是古希腊奉祀雅典娜女神的神庙。',
  Q170495: '昔日举行国家仪式及皇室娱乐的场所',
  Q52517: '由内向外望只能通过桥上的小窗子。',
  Q5943: '是天主教维也纳大主教管区的母教堂',
  Q1547466: '其独特的苏格兰王冠尖顶是爱丁堡天际线的特点之一。',
  Q421232: '南部一处考古遗址。',
  Q829338: '卡尔顿花园的面积大约有26公顷。',
  Q1138670: '祭台位于东端，拉丁十字平面。',
  Q215003: '位于葡萄牙里斯本的贝伦区。',
  Q607810: '令其变成一个五边形而非正方形。',
  Q1554020: '是中国首批禁止出国（境）展览文物之一。',
  Q179046: '后被称作法塔赫布尔西格里。',
  Q18547: '北面为金茂大厦。',
  Q505950: '亦为其夏季在苏格兰的行宫。',
  Q272781: '被联合国教科文组织列为世界文化遗产。',
  Q477157: '得到“东阙”的称号（동궐）。',
  Q482485: '国立古宫博物馆和国立民俗博物馆',
  Q490497: '被称为“宗庙祭礼乐”。',
  Q99309: '此名称至今仍为其正式名称。',
  Q270983: '其名称源自于室町时代著名的足利氏第三代幕府将军足利义满之法名',
  Q233678: '主麻日聚礼。',
  Q80541: '被称为蓝色清真寺的清真寺。',
  Q653433: '上野恩赐公园内',
  Q42182: '展示皇家收藏等相关收藏品。',
  Q2296514: '1897年圣诞节揭幕。',
  Q731126: '后者展出古希腊、罗马的艺术品。',
  Q635559: '笛洋美术馆。',
  Q10285: '基督教圣地等用途。',
  Q43473: '象征环绕须弥山的咸海。',
  Q36034: '绿色名录。',
  Q676203: '且为文化与自然双重遗产。',
  Q5788: '隐藏在阿拉伯谷东侧的一条狭窄的峡谷内。',
  Q118841: '将近20亿年来的地质变迁史一览无余。',
  Q80813: '（Adrian Smith）设计。',
  Q157298: '被联合国教科文组织列入世界遗产。',
  Q177174: '于1997年由冰岛历史学家哈特森创立。',
  Q1633842: '苏格兰的一家博物馆。',
  Q160236: '当时的博物馆位于第五大道681号。',
  Q714828: '以境内所拥有的“千本鸟居”闻名。',
  Q2946: '伊夫林省的省会凡尔赛',
  Q1074318: '涵盖古代文物、近现代文物、图书古籍善本、艺术品等多种门类。',
  Q2709506: '是一座位于新加坡的动物园',
  Q190804: '由碧翠斯女王重新揭幕。',
  Q506938: '其以山顶高30米的里约热内卢基督像而著称。',
  Q649250: '近东及非洲艺术品、东亚艺术品、欧洲历史、加拿大历史、文化等。',
  Q71719: '以纪念他们对娱乐业的贡献。',
  Q835309: '因其中发现巨大数量的财宝而闻名于世。',
  Q20725: '是加拿大安大略省多伦多的一条主要大道',
  Q637389: '酒店于1993年10月15日开幕。',
  Q531909: '形成开普半岛的海港。',
  Q494407: '现今主建筑则于2005年启用。',
  Q13677: '成立于1792年',
  Q1542408: '西萨·佩里设计',
  Q1353869: '现在的墨尔本博物馆竣工于2001年。',
  Q12495: '主体结构为钢筋混凝土',
  Q7969454: '大厦建筑高度达678.9米',
  Q82059: '全国证券交易商协会自动报价系统）的缩写。',
  Q54495: '并于1932年开通。',
  Q91274: '恰在金角湾以北。',
  Q25007: '并提供音乐喷泉表演',
  Q245347: '由设计师埃德温·鲁琴斯设计',
  Q243: '古斯塔夫·埃菲尔。',
  Q371908: '照片和建筑图纸。',
  Q151356: '在1969年10月3日正式开放。',
  Q336246: '间歇泉上升到空气中的形状。',
  Q494577: '将总统办公室迁回青瓦台。',
  Q216865: '1972年完工',
  Q940843: '作为印度次大陆的总堂。',
  Q44440: '北端接通马林县。',
  Q45178: '最终导致乌松辞职。',
  Q191687: '仅次于底比斯的阿蒙神庙。',
  Q1139081: '毗邻阿拉梅达中心公园。',
  Q154563: '采用文艺复兴和巴洛克复兴风格设计。',
  Q95569: '八角形穹顶',
  Q722125: '维多尼亚街及联邦街的交界。',
  Q648338: '共72层楼。',
  Q850593: '因该街原为市区溪流的河道而得此名称。',
  Q855003: '以及战时容易遭洪水的低地组成。',
  Q1291779: '有九个入口。',
  Q202730: '该地得名于玻利维亚的主保圣人科帕卡巴纳圣母。',
  Q1052475: '共72楼',
  Q164055: '每天都会随日出、日落进行升旗、降旗仪式。',
  Q712311: '荷里路德公园的山峰',
  Q41225: '以纪念伊丽莎白二世的钻禧纪念。',
  Q48435: '一般简称为圣家堂（Sagrada Família）、圣家大殿',
  Q605959: '亦是继东京迪士尼乐园后亚洲第二座迪士尼乐园。',
}

// 仅截取完整句子。删去冗长的多语别名和易过期的票务/营业信息，后者单独从 visits.ts 注入。
function extract(text, lang, qid) {
  const end = excerptEnd[qid]
  if (end) {
    assert(lang === 'zh' && text.includes(end), `请复核导言节选：${qid}`)
    text = text.slice(0, text.indexOf(end) + end.length) + (end.endsWith('。') ? '' : '。')
  }
  const cleaned = text
    .replace(/[\u200b\u200c\ufeff]/g, '')
    .replace(/[\u202a-\u202e]/g, '')
    .replace(/\[\d+\]/g, '')
    .replace(/ \(捷克语：Václavské náměstí）/g, '')
    .replace(/（Akṣara-dhāma [^)]+\)/g, '')
    .replace(/（[^（）\n]{28,}）/g, '')
    .replace(/义大利/g, '意大利')
    .replace('加泰罗尼亚广场（加泰隆尼亚语：Plaça de Catalunya）是加泰罗尼亚城市巴塞罗那市中心旧城区的一个大型广场', '加泰罗尼亚广场（Plaça de Catalunya）位于巴塞罗那市中心')
    .replace('加泰隆尼亚广场站', '加泰罗尼亚广场站')
    .replace('伊帕内马是位于巴西里约热内卢南部的一个地区，以优美的海滩而闻名于世', '伊帕内玛位于巴西里约热内卢南部，以海滩闻名')
    .replace('桌湾位于南非面向大西洋海岸的海湾，在非洲大陆南端处，形成开普半岛的海港', '桌湾位于南非的大西洋沿岸，是开普半岛的天然海港')
    .replace('长安是世界历史上举足轻重的著名都城，也是今西安市的古称', '长安是中国古代都城，也是今天西安的古称')
    .replace('其地点由于历史原因有过多次迁徙，但大致位于现在关中平原的西安和咸阳附近', '历代城址有所变化，大致在关中平原的西安和咸阳一带')
    .replace('楼高108层（顶层称之118楼），总高度海拔484米', '高484米，顶层标为118楼')
    .replace('其高度为634公尺', '塔高634米')
    .replace('建于1958年。高332.9公尺（1,092 英尺）', '建于1958年，高约333米')
    .replace('该塔结构以巴黎艾菲尔铁塔为范本而建造', '塔身结构借鉴了巴黎埃菲尔铁塔的设计')
    .replace('42层楼高的新加坡摩天轮的轮体直径达150米，安置在3层的休闲购物中心楼上', '转轮直径150米，设在三层购物中心上方')
    .replace('帕彻独彭皇家大寺院为皇家佛寺。拉玛一世基于原先波他榄寺的基础进行改建，并在往生之后成为其主庙，部分的骨灰也安放于此。拉玛三世继位后，亦大举扩建及装修此寺。', '拉玛一世在旧寺的基础上改建，部分骨灰也安放于此。拉玛三世继位后，寺院再次扩建。')
    .replace('46公尺长的卧佛像（泰语：พระพุทธไสยาส）', '长46米的卧佛像')
    .replace('金角湾是土耳其城市伊斯坦布尔的一个天然峡湾，一个从马尔马拉海伸入欧洲大陆的细长水域，是伊斯坦布尔的主要城市水道和博斯普鲁斯海峡的主要入口。金角湾是伊斯坦布尔老城的北部边界，其南部即为萨拉基里奥角。', '金角湾是伊斯坦布尔的一处天然港湾，连接博斯普鲁斯海峡，构成老城北部的边界。')
    .replace('金角湾是伊斯坦堡的天然屏障，将城市的历史中心区域与其他部分分隔开来，形成了一个角形的避风港，对君士坦丁堡的防卫有着很大的作用。', '')
    .replace('坐落在塞纳河左岸沿线、俯瞰着爱德华-格利桑步道', '坐落在塞纳河左岸，俯瞰爱德华·格利桑步道')
    .replace('博物馆原先是由维克多·拉卢于1898年至1900年所建造的奥赛车站', '馆舍原是维克多·拉卢于1898年至1900年间建造的奥赛车站')
    .replace('，如今是为首尔、甚至全韩的象征之一，被视为“国门”', '')
    .replaceAll('奈洛比', '内罗毕').replaceAll('肯亚', '肯尼亚')
    .replace('内罗毕国家公园，是肯尼亚的一个国家公园，位于首都内罗毕以南8公里。', '内罗毕国家公园位于肯尼亚首都内罗毕以南。')
    .replace('非洲水牛，狒狒，黑犀牛', '非洲水牛、狒狒、黑犀牛')
    .replace('美国加州好莱坞好莱坞大道，是好莱坞高地中心的其中一栋建筑物', '美国加州洛杉矶的好莱坞大道')
    .replace('在2002年开始成为奥斯卡颁奖典礼的举行地', '从2002年起承办奥斯卡颁奖典礼')
    .replace('赌城大道并不在拉斯维加斯的城市范围内，而是位于拉斯维加斯市界线以南、天堂市和温彻斯特市（Winchester）的未收编城镇内。', '这段路位于拉斯维加斯市界以南，经过天堂镇和温彻斯特一带。')
    .replace('，全名云霄酒店、赌场及天空之盖', '')
    .replace('是位于美国内华达州拉斯维加斯大道上集酒店、赌场及观光塔一身之复合设施', '位于美国内华达州的拉斯维加斯大道上，设有酒店、赌场和观光塔')
    .replace('美高梅大酒店是世界上客房数量第二多的饭店，也是全美国最大的度假村设施。酒店在1993年开幕时是世界上最大的饭店。', '酒店于1993年开业。')
    .replace('酒店于1991年动工，同年动工的还有金银岛酒店和现在美高梅金殿酒店。', '')
    .replace('萨克塞瓦曼，是一座印加的石墙建筑，离秘鲁古城库斯科约2公里，海拔为3701米。和其他印加石头建筑一样，如何建成依旧是谜。很多石头中间连一张纸都难以插入。这种精确度，以及石灰石块的圆角、石块连接形状的多样性以及墙体向内倾斜，使遗址的局部在库斯科毁灭性地震中得以幸存。', '萨克塞华曼是一处印加遗址，距秘鲁古城库斯科约2公里。石灰岩块的边角磨圆，接缝形状各异，石墙略向内倾。')
    .replace('太阳神殿（克丘亚语Coricancha）是库斯科和整个印加帝国最受尊敬的寺庙，供奉太阳神印地。', '太阳神殿（Coricancha）位于库斯科，供奉印加太阳神因蒂。')
    .replace(/其墙壁和地板曾经覆盖纯金[^\n]+/, '')
    .replace('西班牙殖民者拆毁寺庙，在其遗址上利用其基础建立圣多明我修道院。大地震严重破坏了教堂，但巨大又紧密相扣的石块建成的印加石墙仍然屹立。', '西班牙殖民者在神殿的地基上建起圣多明各修道院。地震损坏了教堂，紧密咬合的印加石墙仍然留存。')
    .replace('高317.6公尺', '高约318米')
    .replace('帝王谷或被称为国王之门谷是位于埃及的一个山谷，埋葬古埃及新王国时期18到20王朝的法老和贵族而闻名。', '帝王谷又称国王之门谷，是古埃及新王国时期第十八至第二十王朝法老和贵族的墓地。')
    .replace('干河由两个山谷组成', '这里分为两个山谷')
    .replace('是位于柬埔寨吴哥古迹唯一一座大乘佛教寺院，也是高棉帝国最后一座国家寺院。巴戎寺建于1219年，由', '是柬埔寨吴哥古迹中的一座佛教寺院，由')
    .replace('于2012年落成，占地105公顷，全土兴建于填海土地上', '占地105公顷，建在填海形成的土地上')
    .replaceAll('罗浮宫', '卢浮宫')
    .replace('，同时也是世界上最著名的博物馆之一', '')
    .replace('孟菲斯及其墓地金字塔', '吉萨金字塔群')
    .replace('位于塞加拉（Saqqara）', '位于萨卡拉（Saqqara）')
    .replace('自公元前1350年建成时，便为古希腊人、古罗马人、旅行者和埃及学家所熟知。', '古希腊人和古罗马人都曾到访这里。')
    .replace('，为美洲最大和最古老的主教座堂', '')
    .replace('。位于墨西哥城市中心的宪法广场北侧，从前的阿兹特克神庙上面，始建于1573年，西班牙征服特诺奇提特兰不久，1813年完成，西班牙巴洛克风格建筑。', '，位于宪法广场北侧。教堂于1573年开始施工，1813年完工。')
    .replace(/\(希腊语：Παναθηναϊκό Στάδιο[^)]+\)/, '')
    .replace('，亦是世界上唯一一座全部利用大理石兴建的大型体育场', '')
    .replace('，直到1896年为了举行第一届现代奥林匹克运动会而进行重建', '。为举办1896年首届现代奥运会，体育场进行了重建')
    .replace('该幢大楼有79层，楼高346米', '大楼有79层，高346米')
    .replace('，是一座位于中华人民共和国上海市浦东陆家嘴的未来主义式广播电视塔', '位于上海市浦东新区陆家嘴')
    .replace('是位处土耳其伊斯坦堡的一座皇宫，自1465年至1853年一直都是鄂图曼帝国苏丹在城内的官邸及主要居所。托卡比皇宫是昔日举行国家仪式及皇室娱乐的场所', '又译托普卡帕宫，位于土耳其伊斯坦布尔，曾是奥斯曼帝国苏丹的居所，也是举行国家仪式的场所')
    .replace('在运河水道上有几条桥，而此条叹息桥是密封式拱桥建筑，由内向外望只能通过桥上的小窗子。', '桥廊封闭，只能透过桥上的小窗向外看。')
    .replace('它被誉为巴黎最美丽的街道。', '')
    .replace('这座建筑约修建于个西元前420年', '这座建筑修建于公元前5世纪')
    .replace('花园始建于1839年。2004年，卡尔顿花园被联合国教科文组织列入世界遗产名录。', '2004年，卡尔顿花园与皇家展览馆一起列入世界遗产名录。')
    .replace('曾经有一个多世纪的时间，波茨坦广场是欧洲最繁忙的交通枢纽和商业中心。', '波茨坦广场曾是繁忙的交通枢纽和商业中心。')
    .replace('是一个位于加拿大多伦多市中心的公用广场', '是加拿大多伦多市中心的一座公共广场')
    .replace('夹登打士街', '与登打士街')
    .replace('令其变成一个五边形而非正方形', '使广场呈五边形')
    .replace('是天主教墨尔本总教区的主教座堂。哥特复兴式风格。', '是天主教墨尔本总教区的主教座堂，采用哥特复兴式风格。')
    .replace('，是中国大陆首批国家重点风景名胜区和中国十大风景名胜之一。中国主要的观赏性淡水湖泊之一。', '，是一座淡水湖。')
    .replace('，为中华人民共和国上海市已落成的综合物业发展计划，属于一座超高层地标式摩天大楼', '是陆家嘴的一座超高层建筑')
    .replace('该建筑位于浦东新区陆家嘴金融贸易区', '大厦位于浦东新区陆家嘴金融贸易区')
    .replace('这个城市于1569年由莫卧儿皇帝阿克巴建立，1571年被立为莫卧儿帝国的首都，至1582年被荒废。', '这里于1571年成为莫卧儿帝国的首都。')
    .replace('，前身为荷里路德修道院', '，毗邻荷里路德修道院遗址')
    .replace('是英国君主主要居停之一，亦为其夏季在苏格兰的行宫。', '是英国君主在苏格兰的官邸。')
    .replace('哲罗姆派修道院，如从葡萄牙语音译为热罗尼莫斯修道院是位于葡萄牙里斯本贝伦区的华丽宏伟的修道院，可以说是在里斯本最为突出的古迹，在曼努埃尔式建筑中最为成功的一例。', '热罗尼莫斯修道院位于葡萄牙里斯本贝伦区，是曼努埃尔式建筑的代表之一。')
    .replace('1983年与附近的贝伦塔搭档被联合国教科文组织列为世界文化遗产。', '1983年，修道院与附近的贝伦塔一起列入世界遗产名录。')
    .replace('，官方名称为国王陛下的王宫和伦敦塔堡垒是一座位于英格兰中伦敦泰晤士河北岸的城堡与堡垒', '是位于英国伦敦泰晤士河北岸的一座城堡')
    .replace('为整体建筑命名的白塔由征服者威廉于1078年兴建，最初象征新任诺曼人统治阶级对伦敦市民所施加的权力与压迫。', '城堡得名于征服者威廉兴建的白塔。')
    .replace('布拉格城堡是世界上最大的古堡，占地七万平方米', '城堡占地约七万平方米')
    .replace('阿卜杜勒·穆敏在1158年重建了全新的清真寺，其宣礼塔在1195年前后完工，屹立至今。', '约在1158年，清真寺重建。')
    .replace('并采用了精通罗马古建筑的工匠菲利波·布鲁内莱斯基的圆顶（穹顶）建造，1436年最终完工', '穹顶由菲利波·布鲁内莱斯基设计，于1436年完工')
    .replace('天坛始建于明成祖永乐十八年（公元1420年），原名“天地坛”，明嘉靖九年（公元1530年）在北京北郊另建祭祀地神的地坛，并改名为“天坛”。', '')
    .replace('，是故宫面积的四倍，是现存中国古代规模最大、伦理等级最高的祭祀建筑群', '')
    .replace('，是一座最早完成于1397年（应永四年）的日本佛寺，位于京都府京都市北区', '，位于京都府京都市北区')
    .replace('由朝鲜王朝（1392年–1897年）一众国王所建', '建于朝鲜王朝时期')
    .replace('位处景福宫东侧，作为其之外的离宫建筑，因此昌德宫与昌庆宫一并得到“东阙”的称号（동궐）。', '昌德宫位于景福宫东侧，与昌庆宫合称“东阙”（동궐）。')
    .replace('，作为过去朝鲜王室的居所而使用，在现代的景福宫旁还设有', '。宫旁设有')
    .replace('作为世界最古老的皇家儒教祠庙，宗庙于', '宗庙于')
    .replace('1928年成为国家公园。', '')
    .replace('2004年起成为世界文化遗产，也是冰岛三大国家公园中唯一一个被联合国教科文组织认证为世界遗产的国家公园。', '2004年列入世界遗产名录。')
    .replace('，四季前来朝拜的香客或来访的观光客络驿不绝', '')
    .replace('蒙兀儿帝国创始人巴卑尔', '莫卧儿帝国创始人巴布尔')
    .replace('位于印度德里老德里中心繁忙的义卖市场街（Chawri Bazar Road），是印度最大的清真寺', '位于印度老德里的查乌里市场路（Chawri Bazar Road）一带')
    .replace('是土耳其的国家清真寺，也是土耳其最大城市及鄂图曼帝国首都伊斯坦堡的清真寺古迹。苏丹艾哈迈德清真寺是其中一个因室内砖块所用的颜色而被称为蓝色清真寺的清真寺。', '是伊斯坦布尔的奥斯曼时期古迹。因室内瓷砖的颜色，也被称为蓝色清真寺。')
    .replace('。是英国君主位于伦敦的主要寝宫及办公处。', '。')
    .replace('中国万里长城的其中著名一段', '中国长城的一段')
    .replace('主体部份', '主体部分')
    .replace('，是亚洲第二座及全球第五座神奇王国风格的迪士尼乐园，亦是继东京迪士尼乐园后亚洲第二座迪士尼乐园', '，是继东京迪士尼乐园之后在亚洲开幕的第二座迪士尼乐园')
    .replace('是一座位于英国伦敦西敏宫北端钟楼与其内部的报时时钟，', '位于英国伦敦威斯敏斯特宫北端。')
    .replace('建于1666年－1697年', '始建于1666年')
    .replace('堡内并保存著当年囚禁犯人之牢房', '堡内还保存着当年的牢房')
    .replace('每年都会有大量中外游客慕名攀登。', '')
    .replace('，建于公元72年-82年间，现仅存遗迹位于现今意大利罗马市的中心', '，遗址位于意大利罗马市中心')
    .replace('罗马竞技场是卵形的圆形剧场，也是目前最大的圆形剧场，使用材料包括', '建筑用材包括')
    .replace('他的第二任妻子——已故皇后姬蔓·芭奴', '已故皇后姬蔓·芭奴')
    .replace('，由沙贾汗总监，', '，由沙贾汗监督，')
    .replace('泰姬陵，是位于', '泰姬陵是位于')
    .replace('马丘比丘，又译麻丘比丘，是一座建于前哥伦布时期（15世纪）的印加帝国城市遗迹，位于秘鲁南部的秘鲁东部山脉', '马丘比丘是一座建于15世纪的印加古城，位于秘鲁南部的东科迪勒拉山脉')
    .replace('，面积550km2', '')
    .replace('1983年，马丘比丘古神庙', '1983年，马丘比丘')
    .replace('沙岩山', '砂岩山')
    .replace('吴哥窟，是小吴哥城内的主要神庙建筑群', '吴哥窟是小吴哥城内的主要神庙建筑群')
    .replace('普朗塔顶部矗立著按五点梅花式排列的五座宝塔', '五座塔按梅花形排列')
    .replace('黄山1982年入选第一批国家重点风景名胜区；1986年黄山被评选为中国十大风景名胜之一，且是中国十大风景名胜中唯一的山岳风景区；', '黄山1982年入选第一批国家重点风景名胜区；')
    .replace('万寿山万寿山 (北京)', '万寿山')
    .replace('系列中的中五幅', '系列中的五幅')
    .replace('修建于个西元前', '修建于公元前')
    .replace('神庙 是', '神庙是')
    .replace(/大笨钟/g, '大本钟')
    .replace(/纽西兰/g, '新西兰')
    .replace('，也是最有用的大桥', '')
    .replace('，王宫也将被改做历史博物馆', '')
    .replace('于1130年主持修建', '在12世纪主持修建')
    .replace('(也是世界最大的湿婆庙)', '')
    .replace('，现任馆长为褚晓波', '')
    .replace('，顶高约138米', '')
    .replace('，高71.5米。', '。')
    .replace('，现时为香港第5高楼，世界第64高楼，次于环球贸易广场、国际金融中心二期、中环广场和中银大厦', '')
    .replace(/(位于|亦称|。|，)\1/g, '$1')
    .replace('上海博物馆位于上海市黄浦区人民大道201号，是上海最大的一所综合性古代艺术博物馆。', '上海博物馆是一所综合性古代艺术博物馆，人民广场馆位于上海市黄浦区人民大道201号。')
    .replace(/，坐标 [^。]+?″[WE]，/g, '，')
    .replace(/精确定位：[^。]+。/g, '')
    .replace(/2005年6月\s*2005年9月/g, '2005年9月')
    .replace(/，开放时间为早上5点至午夜12点，并且除国家胡姬花园外全园免费/g, '')
    .replace('新加坡植物园，是新加坡的植物园，占地74公顷。', '')
    .replace(/ +([。，])/g, '$1')
    .replace('，是世界上单体建筑面积最大的博物馆，是中华文物收藏量最丰富的博物馆之一。', '。')
    .replace('中国国家博物馆现有藏品数量140万余件，涵盖', '馆藏涵盖')
    .replace('总建筑面积近20万平方米，藏品数量140余万件，展厅数量48个。', '')
    .replace('，也是近畿地方初诣参拜者最多的社寺（2010年日本国内第4位）', '')
    .replace('，也是现存最古老的且最知名的动物园', '')
    .replace('是越南第二高摩天大楼，位于河内', '是位于越南河内的摩天大楼')
    .replace('该遗迹群是东南亚最受欢迎的旅游景点之一。', '')
    .replace('计画。目前，花园和别墅建筑群向公众开放，每年吸引约90万名游客参观。', '计划。')
    .replace('它是墨西哥参观人数最多的博物馆。', '')
    .replace('，也是澳洲规模最大、参观人数最多，也最古老的美术馆', '')
    .replace('，是世界上最大的、参观人数最多的艺术博物馆之一。主建筑物面积约有8公顷，展出面积有20多公顷。馆藏超过二百万件艺术品，整个博物馆被划分为十七个馆部。', '，设有十七个馆部。')
    .replace('，是纽约市第六大的公园。截至2016年，中央公园每年接待4200万游客，是美国造访人数最多的城市公园。', '。')
    .replace('在中央公园的设计竞赛中获胜。同年，公园开工建设。', '在中央公园的设计竞赛中获胜。')
    .replace('以纪念于因撰写《安妮日记》而知名，第二次世界大战纳粹大屠杀中最著名的受害者之一的荷兰犹太人安妮·弗兰克而成立', '为纪念《安妮日记》的作者安妮·弗兰克而成立')
    .replace('一颗安妮所处年代的栗树', '一棵安妮生活年代的栗树')
    .replace('这座占地74,000平方米位于', '博物馆位于')
    .replace('博物馆拥有的超过六百万件藏品和40个展馆一定程度上为其赢得了国际声誉。', '')
    .replace('公园每年吸引大概800万人次游览，包括本地居民和外地游客。', '')
    .replace('；每年有大概250万人次使用此路径', '')
    .replaceAll('史丹利公园', '斯坦利公园')
    .replace('是条沿著美国好莱坞好莱坞大道与藤街伸展的人行道，上面有超过2690颗镶有名人姓名的星形奖章', '沿洛杉矶好莱坞大道与藤街延伸，人行道上嵌有刻着名人姓名的星章')
    .replace(/，其高度为186米（610英尺）/g, '')
    .replace('建于1604年至1613年间', '于1613年建成')
    .replace('大厦截至2023年前曾为', '大厦曾为')
    .replace('，并于2011年10月对外开放', '')
    .replace('，死囚通过此桥之时，常是行刑前的一刻，因感叹即将结束的人生而得名', '')
    .replace('全球第13高、全港最高及唯一超过100层的香港建筑物，', '大楼')
    .replace('，目前亦为世界第三高的人工构造物，仅次于哈里发塔及默迪卡118', '')
    .replace('；目前亦为世界第三高的人工构造物，仅次于哈里发塔及默迪卡118', '')
    .replace('，现为世界上第五高的自立式建筑物', '')
    .replace('，是加拿大最高、北美第31高、及世界第204高的摩天大楼', '')
    .replace('，是世界上第二高的教育建筑（次于莫斯科国立大学主楼），也是东京第17高的建筑', '')
    .replace('，为香港第三高楼及湾仔区最高的大厦，高度仅次于环球贸易广场及国际金融中心二期，也是世界第51高楼', '')
    .replace('，是加利福尼亚州的第三高楼，也是整个北美地区在芝加哥以西第三高的摩天大楼', '')
    .replace('，名列全球最高摩天大楼之中（2005年资料中排名第二十二位）', '')
    .replace('，当前为世界第三高楼、中国第一高楼及拥有全球最高室内观景台（分别位于118及119楼、垂直高度546及552米）', '')
    .replace('迪拜的56层酒店', '迪拜的酒店')
    .replace('该酒店有40个豪华标间，和对面54层的阿联酋办公大楼同为阿联酋大厦的一部份', '它和对面的阿联酋办公大楼同为阿联酋大厦的一部分')
    .replaceAll('杜拜', '迪拜')
    .replace('总高度海拔484米', '高484米')
    .replace('，现时该大厦为香港第四高的建筑物，在全球排名则位居第56位（截至2020年4月）', '')
    .replace('，规模是世界第13大博物馆；1972年开馆，', '，')
    .replace('，至2020年仍然保持第七名', '')
    .replace('，也是冰岛第六高的建筑结构', '')
    .replace('，是加拿大最大与北美第三大市立公园', '')
    .replace('，是加拿大第四大、西部最大的美术馆', '')
    .replace('，为北美洲第八大艺术博物馆', '')
    .replace('，是北美洲第5大博物馆和加拿大最大的世界文化和自然历史博物馆，每年吸引近100万参观者，成为加拿大参观人数最多的博物馆', '，收藏艺术、世界文化和自然历史藏品')
    .replace('，为全球收藏最多阴茎的性博物馆', '')
    .replace('，也是美国第一座城市公园', '')
    .replace('新建一座大型公园1853年', '新建一座大型公园。1853年')
    .replace('戒指路旁', '环城大道旁')
    .replace('维多尼亚街', '维多利亚街')
    .replace('墨西哥最重要的文化中心 ，', '墨西哥的文化中心之一，')
    .replace('阿拉梅达中心公园', '阿拉梅达中央公园')
    .replace('富丽堂皇的大楼内，有一个圆满的八角形穹顶', '大楼内，中央有一座八角形穹顶')
    .replaceAll('布兰登堡门', '勃兰登堡门')
    .replace('，以纪念普鲁士在七年战争取得的胜利', '')
    .replace('标志著', '标志着')
    .replace('以见证了', '以见证')
    .replace('Julius_Carl_Raschdorff', 'Julius Carl Raschdorff')
    .replace('瓜那巴拉湾', '瓜纳巴拉湾')
    .replace('是一座位于巴西里约热内卢市瓜纳巴拉湾中一座海拔1299英呎的山峰，为里约热内卢的重要地标，经常被拿来和里约热内卢基督像并列。塔糖山之所以名为塔糖山，据说是早期先民们依它外型酷似一块塔糖的形状而得名。', '位于巴西里约热内卢的瓜纳巴拉湾入口，因外形酷似传统的锥形糖块而得名。')
    .replaceAll('塔糖山', '糖面包山')
    .replace('是一个以全主题设计的大型度假村酒店', '是一座大型主题度假酒店')
    .replace('合共有4407间房间，分别位于', '客房分别位于')
    .replace('；是威尼斯最著名的桥梁之一', '')
    .replace('KV62是古埃及法老图坦卡蒙位于帝王谷的坟墓', 'KV62 是古埃及法老图坦卡蒙位于帝王谷的陵墓')
    .replaceAll('圣地牙哥', '圣地亚哥')
    .replace('于2003年2月10日由', '于2003年由')
    .replace('估计每年有130万访客，是美国访客最多的博物馆之一；后者', '后者')
    .replace('，为当前世界第一高楼与人工构造物', '')
    .replace('哈利法塔的建设于2004年9月21日开始动工，并于2007年初开始安装玻璃帷幕，金属外墙于同年6月施装，最后于2010年1月4日正式完工启用，总共用了5年的时间建成。', '哈利法塔于2004年动工，2007年初开始安装玻璃幕墙，2010年1月4日正式启用。')
    .replace('2008年8月28日落成启用', '2008年8月28日正式启用')
    .replace('，造价达15亿美元', '')
    .replace('自2009年封顶以来一直是世界上最高的建筑，打破了多项高度记录。', '')
    .replace('，是现在世界上第二大的证券交易所，仅次于纽约证券交易所', '')
    .replace('，由美高梅酒店集团持有及营运', '')
    .replace('科木湖渡假村，以其优雅和舒适的环境为卖点', '科莫湖畔')
    .replace('百乐宫酒店其中一项最著名的特色项目为酒店门前的人工湖，人工湖面积达', '酒店门前的人工湖面积达')
    .replace('，饲养有超过320种来自澳大利亚和世界各地的动物', '')
    .replace('是一座43米高的大型凯旋门', '是一座大型纪念拱门')
    .replace('印度门建于1921年，高42米。', '')
    .replace('，为南韩现代历史的最高权力象征', '')
    .replace('它拥有世界上最大最重要的版画室，有大约65,000幅图画', '馆内有大约65,000幅素描')
    .replace('以及较现代的的图形作品，照片和建筑图纸', '以及现代图形作品、照片和建筑图纸')
    .replace('它由波希米亚国王雷尔一世始建于1357年', '大桥于1357年在查理四世主持下动工')
    .replace('Karlův most ）', 'Karlův most）')
    .replace('座落于老城广场的老城市政厅的南面墙上，是一个热门的旅游景点', '位于老城广场的老城市政厅南墙上')
    .replace('它是世界上仍在运作的天文钟中最古老的，也是世界上第三古老的天文钟。', '')
    .replace('也称为塔霍河大桥。是一座位在葡萄牙并横跨塔霍河的', '也称为塔霍河大桥，是葡萄牙一座横跨塔霍河的')
    .replace('，在公路/铁路桥梁排名中，位列欧洲第一，世界第三', '')
    .replace('，连悉尼商业中心区与北岸', '，连接悉尼商业中心区与北岸')
    .replace('，是上海第三高的摩天大楼、中国大陆第10高楼（截至2015年）', '')
    .replace('，是日本第二高的结构物，仅次于东京晴空塔', '')
    .replace('是美国旧金山第二高的摩天大楼（仅次于2018年完工的Salesforce塔），为后现代主义建筑，旧金山金融区地标摩天大楼', '位于美国旧金山金融区')
    .replace('，是德国最高建筑物，同时也是欧洲第四高的建筑物', '')
    .replace('现今，每年有超过100万人次的游客会到访柏林电视塔，属于德国十大最受欢迎的景点。', '')
    .replace('在1969年10月3日正式开放。', '1969年10月3日举行落成典礼。')
    .replace('在1965年至1969年之间由德意志民主共和国的德国邮政在历史性的柏林中心（中间区域部分）建成了这座具有国际风格的电视塔。', '这座国际风格的电视塔由东德邮政部门于1965年至1969年间建造。')
    .replace(' beneath which 3,000 Muslims may offer prayer', '')
    .replace('，也被视为全球第一座扭曲摩天大楼', '')
    .replace('2000年完工时，阿联酋办公大楼成为迪拜第一高楼，直到2008年被阿勒玛斯大楼超越。', '')
    .replace('约建造于1163年到1250年间，', '')
    .replace('第四区西堤岛', '第四区西岱岛')
    .replace('1807起它成为', '1807年起它成为')
    .replace('其为巴黎代表性的历史古迹、观光名胜与宗教场所更是法国最广为人知的象征之一，每年约有1,200万人次参观，使其成为巴黎最多人造访的观光景点。', '')
    .replace('其77米高的宣礼塔', '其宣礼塔连同塔顶装饰约高77米，塔身')
    .replaceAll('雪梨', '悉尼')
    .replace('澳洲新南威尔斯州', '澳大利亚新南威尔士州')
    .replace('但则是由', '由')
    .replace('新南威尔士州政府在总理约瑟夫·卡希尔的领导授权下，歌剧院于1958年开始施工，乌松负责施工。', '新南威尔士州政府授权乌松主持施工。')
    .replace('一座高33层的塔楼', '一座塔楼')
    .replace('巴塞罗那的蒙特塞拉特山，间歇泉上升到空气中的形状', '蒙特塞拉特山和间歇泉喷发的形状')
    .replace('教堂则是以以冰岛', '教堂以冰岛')
    .replace('建筑物其独特的弧形尖顶和侧翼而闻名', '教堂以独特的弧形尖顶和侧翼闻名')
    .replace('该教堂高73米（244英尺），是冰岛最大的教堂。', '')
    .replace("（Arthur's Seat） 是", "（Arthur's Seat）是")
    .replace('，并被广泛地认为是世界上最好的港湾之一，更因悉尼歌剧院及悉尼港湾大桥皆坐落于此而闻名于世', '，悉尼歌剧院和悉尼海港大桥都位于港内')
    .replaceAll('科帕卡巴纳', '科帕卡瓦纳')
    .replace('，面积7.84平方公里，人口16万', '')
    .replace('，这是全世界最著名的海滩之一', '')
    .replace('古斯塔夫·埃菲尔建造', '内部金属骨架由古斯塔夫·埃菲尔建造')
    .replace('美国独立宣言签署日期', '美国独立宣言通过日期')
    .replace('联合国教科文组织世界遗产阿姆斯特丹的防线是一个阿姆斯特丹周围135公里长的要塞环', '阿姆斯特丹的防线环绕城市，全长约135公里')
    .replace(/\n+/g, '\n')
  const sentences = cleaned.split(lang === 'zh' ? /(?<=[。！？])|\n/ : /(?<=\.)\s+(?=[A-Z])/)
  let result = ''
  for (const raw of sentences) {
    const s = raw.trim()
    if (!s || /^[。！？]+$/.test(s) || /门票|入场费|票价|免费|收费|开放时间|\d+[：:]\d\d|美元|港币|港元|[0-9]元|布劳尔分馆|每天清晨都会进行|目前最大业主/.test(s)) continue
    if (lang === 'en' && /free of charge|tourists are allowed|men must have|admission|tickets?/i.test(s)) continue
    // 语种间有冲突的建造年代、建筑尺寸和历史用途不作为参观依据。
    if (/^吴哥窟建成于14世纪|^尽管吴哥窟|^作为一座圣城，吴哥窟|^12世纪的吴哥王朝国王|^与玛雅文明相比|^考古学家认为，马丘比丘/.test(s)) continue
    if (/^在许多非权威版本|^1979年邓小平游览黄山|^并被世人誉为|^域跨东经103°46|^明朝旅行家、地理学家徐霞客|^徐霞客评黄山|^到1976年，马丘比丘/.test(s)) continue
    if (/优陀耶迭多跋摩二世|高328\.6米|修建这条道路的目的|每小时一班的金角湾渡轮|目前全馆关闭|在建中的大士港/.test(s)) continue
    if (/该湖现已消失|金门公园每年的游客人数|电讯大厦是世界上第四高|新加坡港一度为|“亚洲最佳海港”|截至2023年，双峰塔/.test(s)) continue
    if (/成为世界第三高的酒店|屋顶上有直升机机场的最高大楼|全球第二快、秒速|可以抵挡芮氏规模8\.3/.test(s)) continue
    if (/双峰塔仍然是目前|东京证券交易所的规模在世界|修复护理大桥的期程|截至2023年，其为纽约市|这座城堡是美洲第三大|本塔是澳大利亚第二高/.test(s)) continue
    if (lang === 'zh' && result && !/[。！？]$/.test(s)) continue
    if (result && result.length + s.length > (lang === 'zh' ? 480 : 700)) break
    result += (lang === 'en' && result ? ' ' : '') + s
  }
  assert(result && !/\{\{|\[\[|<\w+>|�/.test(result), `请检查导言：${qid}`)
  return result
}

// 有些高楼同时列了屋顶、观景台和塔尖高度。只按复核时指定的测量口径选值。
function metres(rows, measure, qid) {
  const criterion = { architectural: 'Q24192182', tip: 'Q26970842' }[measure]
  const selected = criterion
    ? rows?.filter((row) => row.qualifiers.P1013?.some((q) => q.datavalue?.value.id === criterion))
    : rows
  assert(selected?.length === 1, `高度或海拔有歧义，请重新核对：${qid}`)
  const { value } = selected[0]
  const feet = measure === 'feet'
  assert(value.unit.endsWith(feet ? '/Q3710' : '/Q11573'), `高度或海拔单位变更：${qid}`)
  const amount = Number(value.amount)
  assert(Number.isFinite(amount))
  return feet ? Math.round(amount * 0.3048) : amount
}

// Wikidata 的年精度值有时以 01-01 占位，不能把它当成元旦。
function checkClaims(qid, record, rows) {
  const { lang = 'en', claims: count = 1, yearOnly = false, property = 'P1619', precision = yearOnly ? 9 : 11, calendar = 'Q1985727' } = milestoneReviews[qid] ?? {}
  // 逐条登记的儒略历声明只比较原始纪年，不拿旧历日期当作公历日。
  assert(calendar === 'Q1985727' || (calendar === 'Q1985786' && yearOnly && precision === 9 && rows.every(([date]) => /^\d{4}$/.test(date))), `请复核历法：${qid}`)
  const claims = record.wd.claims[property]
  assert.equal(claims?.length, count, `请复核历史声明数量：${qid}`)
  for (const [date] of rows.slice(0, count)) {
    const claim = claims.find(({ value }) => yearOnly
      ? value.time.startsWith(`+${date.slice(0, 4)}-`)
      : value.time === `+${date}T00:00:00Z`)
    const day = claim?.value
    assert(day?.precision === precision && day.before === 0 && day.after === 0 && day.timezone === 0 &&
      day.calendarmodel.endsWith(`/${calendar}`), `请复核历史节点：${qid} ${date}`)
    // 巴黎圣母院的重开典礼、大本钟的铸造日期各有限定条件。变更时须重新核对。
    const qualifiers = Object.entries(claim.qualifiers).flatMap(([key, values]) =>
      values.map((q) => [key, q.datavalue?.value?.id]))
    const expected = qid === 'Q2981' ? [['P5102', 'Q16571590']] :
      qid === 'Q41225' && date === '1858-04-10' ? [['P3831', 'Q496098']] : []
    assert.deepEqual(qualifiers, expected, `请复核历史节点的限定条件：${qid}`)
  }
  return lang
}

function checkArticle(qid, record, lang, rows) {
  const article = record.article?.lang === lang ? record.article : record.historyArticle
  const lead = record[lang]
  const [reviewLang, title] = historyEditions[qid] ?? []
  const matched = lead ? article?.title === lead.title && article.revision === lead.revision :
    lang === reviewLang && article?.title === title
  assert(article?.lang === lang && article.qid === qid && matched, `请复核历史节点的百科版本：${qid} ${lang}`)
  return sortedMilestones(qid, rows.map(([date, event, anchor, qualifier]) => {
    assert(event && anchor && article.text.includes(anchor), `请复核历史节点原文：${qid} ${date}`)
    if (date.includes('..') || date.includes('|')) return checkedPeriod(qid, date, event, anchor, qualifier)
    if (/^-?\d{4}$/.test(date) || qualifier) return checkedYear(qid, date, event, anchor, qualifier)
    if (lang === 'es' || lang === 'pt') {
      const monthOnly = date.length === 7
      const d = new Date(`${monthOnly ? date + '-01' : date}T00:00:00Z`)
      assert(d.getUTCFullYear() > 0 && d.toISOString().startsWith(date) && matchesRomanceDate(lang, d, anchor, monthOnly), `请复核历史节点日期：${qid} ${date}`)
      return { date, event }
    }
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(date)) {
      const [y, m] = date.split('-').map(Number)
      const month = new Date(`${date}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      assert(y && (lang === 'zh' ? new RegExp(`(?<!\\d)${y}年0?${m}月`).test(anchor) : anchor.includes(month)), `请复核历史月份：${qid} ${date}`)
      return { date, event }
    }
    const d = new Date(`${date}T00:00:00Z`)
    assert(d.getUTCFullYear() > 0 && d.toISOString().slice(0, 10) === date, `历史节点日期无效：${qid} ${date}`)
    const [year, month, day] = date.split('-').map(Number)
    // “1889年3月结束，3月31日”和“May 23 of the same year”需在同一段引文里找回年份。
    const matched = lang === 'zh'
      ? new RegExp(`${year}年(?:${month}月[^。年]*，)?${month}月${day}日`).test(anchor)
      : ['en-GB', 'en-US'].some((locale) => anchor.includes(d.toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' }))) ||
        new RegExp(`, ${year},[^.\\d]*${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })} of the same year`).test(anchor)
    assert(matched, `请复核历史节点日期：${qid} ${date}`)
    return { date, event }
  }))
}

function checkedMilestones(qid, record) {
  const rows = bilingualHistory[qid]
  if (!rows) return checkArticle(qid, record, checkClaims(qid, record, milestones[qid]), milestones[qid])
  const lang = historyEditions[qid]?.[0] ?? 'zh'
  const evidence = (index) => rows.map(([date, event, other, en, qualifier]) => [date, event, index === 'en' ? en : other, qualifier])
  const en = checkArticle(qid, record, 'en', evidence('en'))
  const other = checkArticle(qid, record, lang, evidence(lang))
  assert.deepEqual(other, en, `历史节点的双语日期不一致：${qid}`)
  return en
}

const published = {}
const heritage = await checkedHeritage(candidates)
const transfers = new Map()
for (const [stationId, title, stops] of stationRoutes) {
  for (const [qid, [anchor, text]] of Object.entries(stops)) {
    assert(!transfers.has(qid) && candidates[qid], `车站路线景点重复或无匹配：${qid}`)
    const station = candidates[qid].station
    assert(station?.title === title && station.stationId === stationId && station.anchor === anchor, `请复核车站路线：${qid} ${title}`)
    transfers.set(qid, text)
  }
}
let expanded = 0
for (const place of places) {
  const { qid } = place
  const record = candidates[qid]
  const note = notes[qid]
  assert(record && note?.highlight, `缺少候选资料或人工核对记录：${qid}`)
  const lang = record.zh ? 'zh' : 'en'
  const lead = record[lang]
  const text = extract(lead.text, lang, qid)
  assert(introductions[qid]?.trim(), `请补充中文概况：${qid}`)
  if (text.length > (place.summary?.text.length ?? 0)) expanded++
  const detail = {
    name: note.name, highlight: note.highlight, directions: note.directions,
    introduction: introductions[qid],
    heritage: heritage.get(qid),
    wiki: { ...revision(lead), lang, text },
  }
  // 同一条目只登记一次，解读和导言必须来自同一修订版，不能只凭同名匹配。
  if (stories[qid]) {
    const [anchor, title, body, storyLang = 'en'] = stories[qid]
    const article = record.article
    const source = record[storyLang]
    assert(article?.qid === qid && article.lang === storyLang && article.title === source?.title && article.revision === source.revision,
      `请复核景点解读的条目与修订号：${qid}`)
    assert(anchor && article.text.includes(anchor) && title && body, `请复核景点解读的正文依据：${qid} ${title}`)
    const paragraphs = [body]
    if (followUps[qid]) {
      const [excerpt, paragraph] = followUps[qid]
      assert(excerpt && article.text.includes(excerpt) && paragraph, `请复核景点解读的延伸段落：${qid} ${title}`)
      paragraphs.push(paragraph)
    }
    detail.story = { title, body: paragraphs.join('\n'), lang: storyLang }
  }
  if (detail.introduction) assert(record.en || record.article?.lang === 'zh', `缺少中文整理所用百科原文：${qid}`)
  if (lang === 'zh' && record.en && (detail.story || detail.introduction || text.length < 220 || !note.guide)) {
    detail.en = revision(detail.story?.lang === 'en' ? record.article : record.en)
  }
  if (note.guide) {
    const [language, article, name] = note.guide
    const matches = record.guides.filter((g) => g.lang === language && g.title === article && (g.name ?? '') === name)
    assert.equal(matches.length, 1, `请复核维基导游中的同名项：${qid} ${article} ${name}`)
    const guide = matches[0]
    detail.guide = { ...revision(guide), lang: language }
    if (articleDirections[qid]) {
      assert(!name && guide.directions, `请复核导游专页的交通章节：${qid}`)
      detail.directions = articleDirections[qid]
    }
    if (note.address === 'guide') detail.address = guide.address
  }
  if (areaRoutes[qid]) {
    const [title, anchor, directions] = areaRoutes[qid]
    const source = record.routeSource
    assert(source?.title === title && source.anchor === anchor && source.lang === 'en', `请复核街区路线：${qid} ${title}`)
    assert(!detail.directions && (!detail.guide || detail.guide.revision === source.revision), `街区与景点资料冲突：${qid}`)
    detail.guide = { ...revision(source), lang: source.lang }
    detail.directions = directions
  }
  if (articleDirections[qid] || detail.directions) assert(detail.guide, `缺少到达方式来源：${qid}`)
  if (transfers.has(qid)) {
    detail.station = revision(record.station)
    detail.directions = transfers.get(qid) + (detail.directions ?? '')
  }
  const claims = record.wd.claims
  if (note.address === 'wd') {
    const selected = claims.P6375?.filter(({ value }) => !note.addressLang || value.language === note.addressLang)
    assert.equal(selected?.length, 1, `请确认地址语种或同址声明：${qid}`)
    detail.address = selected[0].value.text
  }
  if (note.address) assert(detail.address?.trim() && !/[<>{}[\]|]/.test(detail.address), `地址变更：${qid}`)
  if (note.height) detail.height = metres(claims.P2048, note.height, qid)
  if (note.elevation) detail.elevation = metres(claims.P2044, note.elevation, qid)
  if (milestones[qid] || bilingualHistory[qid]) {
    detail.milestones = checkedMilestones(qid, record)
    if (bilingualHistory[qid]) {
      assert(!milestones[qid] && (detail.en || lang === 'en') && record.article.lang === 'en', `请确认双语历史节点来源：${qid}`)
      detail.milestoneLang = 'both'
      if (historyEditions[qid]) detail.milestoneArticle = { ...revision(record.historyArticle), lang: record.historyArticle.lang }
    } else {
      detail.milestoneLang = milestoneReviews[qid]?.lang ?? 'en'
      detail.milestoneProperty = milestoneReviews[qid]?.property ?? 'P1619'
      if (milestoneReviews[qid]?.yearOnly) detail.milestoneYearOnly = true
    }
  }
  if (officialHistory[qid]) {
    assert(!detail.milestones, `请确认历史节点以哪个来源为准：${qid}`)
    Object.assign(detail, await checkedOfficialHistory(qid, record.article))
  }
  if (note.height || note.elevation || note.address === 'wd' || detail.milestoneProperty) {
    detail.wd = { ...revision(record.wd), address: note.address === 'wd' || undefined }
  }
  published[qid] = detail
}
assert.equal(Object.keys(published).length, places.length, '景点 QID 重复')
assert.equal(Object.values(published).filter((d) => d.story).length, Object.keys(stories).length, '景点解读有未关联的 QID')
for (const qid of Object.keys(followUps)) assert(published[qid]?.story, `解读延伸段落未关联：${qid}`)
assert.equal(Object.values(published).filter((d) => d.milestones).length, Object.keys(milestones).length + Object.keys(bilingualHistory).length + Object.keys(officialHistory).length, '历史节点有未关联的 QID')
await writeJSON(path.join(dir, 'attraction-details.json'), published)
console.log(`发布 ${places.length} 处中文看点，${expanded} 处导言加长。`)
for (const field of ['introduction', 'story', 'milestones', 'heritage', 'directions', 'address', 'guide', 'station', 'height', 'elevation']) {
  console.log(field, Object.values(published).filter((item) => item[field]).length)
}
