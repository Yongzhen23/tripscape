// 有些地点的创建、试运行、揭幕和正式开放并非同一天。以下记录按机构原文复核，
// 独立于百科 + Wikidata 的日期，不从模糊的“启用时间”推断具体事件。
import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { cachePath, cachedFetch } from './lib.mjs'

const museum = '中国国家博物馆'
const apsara = '吴哥古迹保护与管理机构（APSARA）'
const palaces = '韩国国家遗产厅宫陵遗址本部'
const acropolis = (slug, title, events) => ({
  org: '雅典卫城修复局（YSMA）', lang: 'en', title,
  url: `https://www.ysma.gr/en/monuments/${slug}/`, events,
})
const unesco = (id, title, events) => ({
  org: '联合国教科文组织世界遗产中心', lang: 'en', title,
  url: `https://whc.unesco.org/en/list/${id}/`, events,
})
const santorini = {
  org: '希腊国家旅游局', lang: 'en', title: '圣托里尼破火山口与火山岛的形成',
  url: 'https://www.visitgreece.gr/en/experiences/nature/volcanoes/the-volcanoes-of-santorini',
}
const mexicoCity = (venue, title, events) => ({
  org: '墨西哥城市政府旅游平台', lang: 'es', title,
  url: `https://mexicocity.cdmx.gob.mx/venues/${venue}/`, events,
})
export const officialHistory = {
  Q217527: [{
    org: '圣马可大教堂管理处', lang: 'en', title: '圣马可广场钟楼 · 建造、倒塌与重建',
    url: 'https://www.basilicasanmarco.it/en/visit/campanile/',
    events: [
      ['0912', '广场钟楼的地基完工', 'the foundations were completed in 912'],
      ['1609', '伽利略登上钟楼，向威尼斯总督展示望远镜', 'Campanile hosted Galileo Galilei from 21 to 24 August 1609, while he was busy presenting his telescope to the Doge'],
      ['1902-07-14', '原钟楼倒塌，当时广场已关闭，无人遇难', 'It fell on July 14, 1902, collapsing without claiming any victims, alone, in a deserted square, closed to the public'],
      ['1912-04-25', '按原貌在原址重建的钟楼在圣马可节举行落成典礼', 'It was rebuilt &#8220;as it was and where it was&#8221; and inaugurated on April 25, the feast of St. Mark, 1912'],
      ['1932', '钟楼内部安装电梯', 'In 1932, an elevator was installed inside the shaft'],
    ],
  }],
  Q3157009: [{
    org: '约旦旅游局', lang: 'en', title: '安曼城塞 · 约旦考古博物馆',
    url: 'https://international.visitjordan.com/Wheretogo/Amman',
    events: [
      ['1951', '山顶建起约旦考古博物馆，展出约旦各地出土的文物', 'The Jordan Archeological Museum Situated at the top of the Amman Citadel, the museum was built in 1951 to display the richness of archaeological sites from various artifacts discovered during excavations throughout Jordan'],
    ],
  }],
  Q576856: [{
    org: '《湿地公约》秘书处', lang: 'en', title: '突尼斯湖湿地群 · 国际重要湿地第 2096 号',
    url: 'https://rsis.ramsar.org/ris/2096',
    events: [
      ['2013-01-23', '突尼斯湖湿地群列入国际重要湿地名录，登记面积为 2,243 公顷', 'Complexe Lac de Tunis Country: Tunisia Site number: 2096 Area: 2,243.0 ha Designation date: 23-01-2013'],
    ],
  }],
  Q671602: [{
    org: '美国国家档案馆', lang: 'en', title: '哈瓦那港“缅因号”事件的人员档案',
    url: 'https://www.archives.gov/publications/prologue/1998/spring/spanish-american-war-1.html',
    events: [
      ['1898-02-15', '停泊于哈瓦那港的“缅因号”发生爆炸，船上多人遇难', 'John Matza was a seaman on the USS Maine and one of the 260 servicemen who died in the explosion on February 15, 1898, in Havana Harbor'],
    ],
  }],
  Q828336: [{
    org: '秘鲁文化部库斯科地区文化局', lang: 'es', title: '萨克塞华曼考古公园的蓝盾标志',
    url: 'https://www.culturacusco.gob.pe/noticia/imagen/saqsaywaman-cuenta-con-el-escudo-azul-para-proteger-su-patrimonio-cultural/',
    updated: '2026-11-20',
    events: [
      ['2026-11-20', '库斯科地区文化局公布考古公园已设置蓝盾标志，用于识别需要保护的文化财产', 'Publicado el 20 de noviembre de 2026 La Dirección Desconcentrada de Cultura de Cusco concretó esta medida de protección preventiva y salvaguardia de los bienes culturales El Parque Arqueológico Nacional de Saqsaywaman cuenta con el emblema internacional el Escudo Azul'],
    ],
  }],
  Q127469: [{
    org: '湖上客轮运营方 RealNZ', lang: 'en', title: '瓦卡蒂普湖 · 厄恩斯劳号首航百年纪念',
    url: 'https://www.realnz.com/en/media/media-releases/tss-earnslaw-re-enacts-maiden-passenger-voyage-on-lake-wakatipu-to-mark-centenary/',
    events: [
      ['1912-02-24', '在湖岸重新组装的蒸汽船厄恩斯劳号（TSS Earnslaw）下水', 'reconstructed on the shores of Lake Wakatipu and launched on February 24 1912'],
      ['1912-10-18', '厄恩斯劳号在湖上首次载客航行', 'to Queenstown re-enacting her maiden passenger voyage held on October 18 1912'],
    ],
  }],
  Q180212: [{
    org: '罗马市旅游局', lang: 'en', title: '古罗马广场与帕拉蒂尼山 · 凯旋门和纪念柱',
    url: 'https://www.turismoroma.it/en/places/roman-forum-and-palatine',
    events: [
      ['0203', '广场西端建起塞普蒂米乌斯·塞维鲁凯旋门', 'Arch of Septimius Severus , built in 203 AD. at the western end of the square'],
      ['0608', '广场上竖起纪念东罗马皇帝福卡斯的圆柱', 'The last monument built in the Forum was the Column erected in 608 AD in honour of the Byzantine emperor Phocas'],
    ],
  }],
  Q76925: [unesco(394, '威尼斯及其潟湖 · 景观与文化遗产保护', [
    ['1973', '《威尼斯特别法》将城市与潟湖的景观、历史、考古和艺术遗产一并纳入保护', '1973 Special Law for Venice, which aims to guarantee the protection of the landscape, historical, archaeological and artistic heritage of the city of Venice and its lagoon'],
  ])],
  Q781553: [{
    org: '布宜诺斯艾利斯市旅游局', lang: 'es', title: '马德罗港 · 女人桥的设计与开放',
    url: 'https://turismo.buenosaires.gob.ar/es/otros-establecimientos/puente-de-la-mujer',
    events: [
      ['2001-12', '连接马德罗港 3 号船坞两岸的女人桥正式落成', 'Fue inaugurado oficialmente en diciembre de 2001'],
    ],
  }],
  Q191687: [{
    org: '埃及旅游与文物部', lang: 'en', title: '艾因夏姆斯古城遗址 · 现存的方尖碑',
    url: 'https://egymonuments.gov.eg/en/archaeological-sites/ayn-shams-city/',
    events: [
      ['-1956..-1911', '现存方尖碑属于塞努斯雷特一世在位时期，年代依埃及旅游与文物部的断代', 'The obelisk of Senwosret I dating to the 12th Dynasty (1956-1911 BC) remains standing on the site'],
    ],
  }],
  Q13217298: [{
    org: '埃及旅游与文物部', lang: 'en', title: '吉萨高原 · 第四王朝与三座大金字塔',
    url: 'https://egymonuments.gov.eg/archaeological-sites/giza-plateau/',
    events: [
      ['-2613..-2494', '古埃及第四王朝。吉萨的三座大金字塔分属这一时期的三位法老', 'Each of these spectacular structures served as the final resting place of a king of the 4th Dynasty ( c. 2613–2494 BC)', 'circa'],
    ],
  }],
  Q260386: [{
    org: '盖蒂保护研究所', lang: 'en', title: '王后谷 · 内费尔塔里墓壁画保护项目',
    url: 'https://www.getty.edu/conservation/our_projects/field_projects/nefertari/',
    events: [
      ['1904', '考古学家斯基亚帕雷利打开内费尔塔里墓时，发现壁画已有损坏', 'Nefertari was opened by Ernesto Schiaparelli in 1904, he saw damaged wall paintings'],
      ['1986', '为期六年的壁画保护工作开始，包括状况评估、分析和紧急处理', 'An intensive six-year campaign began in 1986 including condition assessment, analysis, emergency treatment, and conservation'],
      ['1992', '盖蒂举办展览，介绍内费尔塔里墓的壁画保护工作', 'An exhibition in 1992 on the conservation of the wall paintings of the Tomb of Nefertari'],
    ],
  }],
  Q172988: [{
    org: '圣马可大教堂', lang: 'en', title: '圣马可大教堂简史 · 历次重建与祝圣',
    url: 'https://www.basilicasanmarco.it/en/history/essential-chronology/',
    events: [
      ['0832', '第一座圣马可教堂举行祝圣仪式', '832 Consecration of the first church of San Marco'],
      ['1063', '今天所见的教堂开始重建', '1063 Beginning of the reconstruction of the current church'],
      ['1094', '重建后的教堂举行祝圣仪式', '1094 Consecration of the church'],
      ['1807', '威尼斯宗主教的驻地迁至圣马可大教堂', '1807 The Basilica becomes the seat of the Patriarch of Venice'],
    ],
  }],
  Q712311: [{
    org: '苏格兰国立博物馆', lang: 'en', title: '亚瑟王座微型棺木的发现与收藏',
    url: 'https://www.nms.ac.uk/discover-catalogue/arthurs-seat-coffins',
    events: [
      ['1836-06', '几个孩子在山坡东北侧的洞穴中发现 17 具微型棺木', 'June 1836, a group of boys headed out to the slopes of Arthur’s Seat in Edinburgh to hunt for rabbits. What they found there has remained a baffling mystery ever since. In a secluded spot on the north-east side of the hill, the boys discovered a small cave. Concealed inside, hidden behind three pointed slabs of slate, were 17 miniature coffins'],
      ['1901', '收藏者将其中 8 具捐给苏格兰古物学会的博物馆，后来转入苏格兰国立博物馆收藏', 'They reappeared in 1901, when eight were donated to the Museum of the Society of Antiquaries of Scotland, and from there to National Museums Scotland'],
    ],
  }],
  Q20725: [{
    org: '多伦多 Sankofa 广场', lang: 'en', title: '央街复兴计划与央街登打士广场的开放',
    url: 'https://www.sankofasquare.ca/about-us',
    events: [
      ['1996', '央街商户和居民协会与多伦多市政府共同发起央街复兴计划', 'In 1996, the Yonge Street Regeneration Project was initiated by a partnership between the Yonge Street Business and Residents Association and the City of Toronto'],
      ['1998', '市政府为央街与登打士街交叉口的新广场举办设计竞赛', 'In 1998, the City of Toronto launched a competition to design Yonge-Dundas Square'],
      ['2002-11', '广场在正式开放前向公众预展喷泉', 'the public in November 2002 with a sneak preview of one of the Square’s key design elements in motion. Twenty fountains'],
      ['2003', '央街登打士广场正式开放', 'the first opportunity for the public to see the Square come alive before its official opening in 2003'],
    ],
  }],
  Q210722: [{
    org: '里约热内卢市旅游局', lang: 'pt', title: '糖面包山 · 缆车的开通',
    url: 'https://riotur.rio/que_fazer/pao-de-acucar/',
    events: [
      ['1912', '糖面包山缆车开始运营', 'Inaugurado em 1912, o Bondinho do Pão de Açúcar foi o primeiro teleférico'],
    ],
  }],
  Q101583: [unesco(87, '古底比斯及其墓地 · 第二中间期的底比斯', [
    ['-1650..-1550', '埃及第二中间期。其间，第十六、十七王朝以底比斯为统治中心', 'the Second Intermediate Period (c. 1650-1550 BCE), following the invasion of the Hyksos (a western Asian people), and their taking over the north of Egypt, establishing their capital in the eastern Delta city known as Avaris, local Egyptian dynasties (Dynasties 16 and 17) ruled from Thebes', 'circa'],
  ])],
  Q133423: [{
    org: '埃及旅游与文物部', lang: 'en', title: '帝王谷 · 图坦卡蒙墓的发现',
    url: 'https://egymonuments.gov.eg/monuments/tomb-of-tutankhamun/',
    events: [
      ['1922', '霍华德·卡特在帝王谷发现图坦卡蒙墓', 'Its discovery in 1922 by Howard Carter made headlines worldwide'],
    ],
  }],
  Q208811: [{
    org: '帕那辛纳克体育场', lang: 'en', title: '体育场年表 · 近代发掘、复建和奥运赛事',
    url: 'https://www.panathenaicstadium.gr/en/',
    events: [
      ['1869', '德国建筑师齐勒在 1869 至 1870 年间主持首次有组织的大规模发掘', '1869/1870 First organized (substantial) excavation by the German architect, Ernest Ziller'],
      ['1896', '用大理石修复的体育场迎来首届现代奥运会', '1896 Marble renovation of the Stadium by Georgios Averoff 1st Modern Olympic Games'],
      ['2004', '承办雅典奥运会射箭比赛，也是男、女马拉松的终点', '2004 XXVIII Olympic Games / Hosting of the Olympic sport of Archery / Finish of the Men&#8217;s and Women&#8217;s Marathon Race'],
    ],
  }],
  Q40129: [{
    org: '新加坡市区重建局', lang: 'en', title: '滨海湾的开发与灯光节',
    url: 'https://www.ura.gov.sg/place-management/placemaking/marina-bay/',
    events: [
      ['2010', '首届 i Light 灯光节在滨海湾举行', 'i Light Singapore First held in 2010, this annual light festival'],
    ],
  }],
  Q206219: [{
    org: '升龙河内遗产保护中心', lang: 'en', title: '北门见证的升龙城历史',
    url: 'https://hoangthanhthanglong.vn/en/bac-mon-a-witness-to-the-history-of-thang-long/',
    events: [
      ['1805', '嘉隆帝下令改建河内城，北门建在原皇城北门的基础上', 'Emperor Gia Long ordered the construction of the Hanoi Citadel in 1805'],
      ['1882', '河内城遇袭，北门外墙的两处凹痕被认为留自这次战事', 'during the attack on the Hanoi Citadel in 1882'],
    ],
  }],
  Q416646: [{
    org: '阿格拉地区政府', lang: 'en', title: '锡坎德拉的阿克巴陵',
    url: 'https://agra.nic.in/tourist-place/akbars-tomb-sikandra/',
    events: [
      ['1613', '阿克巴之子贾汉吉尔完成陵墓的营建', 'completed by his son Jahangir in 1613'],
    ],
  }],
  Q193369: [{
    org: '布拉格市旅游局', lang: 'en', title: '布拉格城堡的历代扩建、改造和用途',
    url: 'https://www.prague.eu/en/objevujte/prague-castle-prazsky-hrad/',
    events: [
      ['1541', '大火严重损毁城堡内外的建筑，随后展开重建', 'fire in 1541, which greatly damaged the objects within the Castle and around it'],
      ['1755', '玛丽亚·特蕾西亚主持大规模改建，工程延续至 1775 年', 'Maria Theresa in 1755—1775 who carried out an extensive reconstruction of Prague Castle'],
      ['1918', '城堡成为捷克斯洛伐克总统的驻地', 'since 1918 it is the seat of the president'],
      ['1962', '城堡及其考古遗存登记为第 1 号国家文化古迹', 'Since 1962, Prague Castle with its archaeological findings has been registered as the National Cultural Monument No. 1'],
    ],
  }],
  Q432290: [{
    org: '里斯本主教座堂', lang: 'en', title: '主教座堂的兴建、地震与修复',
    url: 'https://www.sedelisboa.pt/history/?lang=en',
    events: [
      ['1147', '里斯本主教座堂开始兴建', 'the construction of the Cathedral of Lisbon began in 1147'],
      ['1649', '增建一间矫饰主义风格的祭衣间', 'in 1649, a new sacristy was added in the Mannerist style'],
      ['1755', '里斯本大地震损毁教堂的部分建筑', 'great Lisbon earthquake , in1755, part of the building was destroyed'],
      ['1910', '教堂被列为葡萄牙国家古迹', 'Classified as a National Monument since 1910'],
      ['1940', '教堂举行重新开放仪式', 'it was reopened with all solemnity in 1940'],
    ],
  }],
  Q2071883: [{
    ...santorini,
    events: [
      ['-1600', '米诺斯大喷发后地面塌陷，海水涌入，形成今天破火山口的主要轮廓', 'Santorini’s caldera was formed following the Minoan eruption around 1600 BC', 'circa'],
    ],
  }],
  Q1547142: [{
    ...santorini,
    events: [
      ['1950', '塑造新卡美尼岛的一系列喷发持续到这一年', 'Nea Kameni , at the caldera’s heart, is the Aegean’s youngest landmass, born from successive eruptions between 1570 and 1950'],
    ],
  }],
  Q945753: [{
    org: '雷克雅未克市政府', lang: 'en', title: '托宁湖及周边湿地的鸟类保护史',
    url: 'https://reykjavik.is/en/hljomskalagardurinn-tjornin-and-vatnsmyri',
    events: [
      ['1919', '托宁湖的鸟类开始受到保护', 'Birds at Tjörnin have been protected since 1919'],
      ['1920', '夏季首次把天鹅引入托宁湖，天鹅曾短暂在此筑巢', 'Swans were first brought to Tjörnin in summer 1920 and nested there briefly'],
      ['1981', '托宁湖和瓦特恩斯米里湿地一同列入自然保护名录', 'Tjörnin and Vatnsmýrin were added to the Nature Conservation Register in 1981'],
    ],
  }],
  Q1429003: [{
    org: '突尼斯遗产保护与文化推广机构', lang: 'en', title: '巴尔杜国家博物馆的馆史与扩建',
    url: 'https://www.patrimoinedetunisie.com.tn/en/museums/the-national-bardo-museum/overview/',
    events: [
      ['1888-05-07', '博物馆正式揭幕，最初名为阿拉维博物馆', 'first formally inaugurated on 7 May 1888 (photo of the dedication) under the designation of the Aloui Museum'],
      ['1956-03', '改名为巴尔杜国家博物馆', 'in March 1956, it was renamed the &quot; the Bardo National Museum'],
      ['2009', '启动翻修和扩建，至 2012 年馆舍面积接近原来的两倍', 'renovation and extension project (2009-2012), the surface area has been almost doubled'],
    ],
  }],
  Q1920259: [{
    org: '马拉喀什地区旅游局', lang: 'fr', title: '梅纳拉花园的蓄水池与果园',
    url: 'https://visitmarrakech.com/fr/lieux/les-jardins-de-la-menara',
    events: [
      ['1579', '萨阿德王朝时期的文献已提到梅纳拉花园', 'Sous les Saadiens, le jardin de la Ménara est signalé par les auteurs en 1579'],
    ],
  }],
  Q258348: [{
    org: '联合国教科文组织非物质文化遗产处', lang: 'en', title: '杰马夫纳广场的文化空间与口头传统',
    url: 'https://ich.unesco.org/en/RL/cultural-space-of-jemaa-el-fna-square-00014',
    events: [
      ['1922', '广场开始作为摩洛哥的艺术遗产受到保护', 'has enjoyed protection as part of Morocco’s artistic heritage since 1922'],
      ['2008', '“杰马夫纳广场的文化空间”列入人类非物质文化遗产代表作名录', 'Inscribed in 2008 ( 3.COM ) on the Representative List of the Intangible Cultural Heritage of Humanity'],
    ],
  }],
  Q610961: [mexicoCity('metropolitan-cathedral', '墨西哥城主教座堂的设计与建造', [
    ['1563', '现主教座堂的规划设计启动，最初由建筑师克劳迪奥·德·阿尔西涅加主持', 'El proyecto de la actual catedral comenzó a desarrollarse en 1563, bajo la dirección inicial del arquitecto Claudio de Arciniega'],
    ['1813', '历经两个多世纪的建造，教堂工程正式完成', 'Las obras avanzaron durante más de dos siglos y concluyeron formalmente en 1813'],
  ])],
  Q1517884: [mexicoCity('national-palace', '墨西哥国家宫的重建与用途变迁', [
    ['1692', '大火损毁宫殿的大部分建筑，此后数十年间陆续重建', 'Un gran incendio destruyó gran parte del complejo en 1692 y el palacio fue reconstruido durante las siguientes décadas'],
    ['1821', '墨西哥独立，宫殿成为行政、立法和司法机关所在地', 'Con la independencia de México en 1821, se convirtió en la sede de los poderes ejecutivo, legislativo y judicial'],
  ])],
  Q1139081: [mexicoCity('bellas-artes', '墨西哥城艺术宫的建造与外观设计', [
    ['1904', '艺术宫开工，外观由建筑师阿达莫·博阿里设计', 'El exterior fue diseñado por Adamo Boari y comenzó su construcción en 1904'],
  ])],
  Q1781364: [{
    org: '古巴旅游部', lang: 'es', title: '哈瓦那文化地图 · 革命博物馆创立日期',
    url: 'https://www.cuba.travel/destinos/lahabana/quehacer/cultura',
    events: [
      ['1959-12-12', '哈瓦那革命博物馆成立', 'Museo de la Revolución Fundación: 12 de diciembre de 1959'],
    ],
  }],
  Q506938: [{
    org: '驼背山登山铁路', lang: 'pt', title: '登山火车与山顶基督像的历史',
    url: 'https://www.tremdocorcovado.rio/institucional/historia',
    events: [
      ['1884', '巴西皇帝佩德罗二世主持登山铁路开通仪式', 'Inaugurado em 1884 pelo Imperador D. Pedro II, o Trem do Corcovado'],
      ['1910', '登山铁路改用电力牵引', 'em 1910, os trens foram substituídos por máquinas elétricas'],
      ['1931-10-12', '驼背山顶的基督像揭幕', 'a inauguração em 12 de outubro de 1931. O Cristo Redentor'],
    ],
  }],
  Q202730: [{
    org: '里约热内卢市旅游局', lang: 'pt', title: '科帕卡瓦纳海滩与体育赛事',
    url: 'https://riotur.rio/que_fazer/copacabana-e-leme/',
    events: [
      ['2007', '科帕卡瓦纳海滩承办里约泛美运动会的部分赛事', 'Suas areias também abrigam grandiosos eventos como os Jogos Pan-Americanos do Rio 2007'],
    ],
  }],
  Q1422715: [{
    org: '新西兰自然保护部', lang: 'en', title: '朗伊托托岛山顶步道 · 历史遗迹与生态恢复',
    url: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/auckland/places/rangitoto-island/tracks/rangitoto-summit-track/',
    events: [
      ['1935', '至 1957 年间，朗伊托托岛是奥克兰海防体系的一部分', 'an important part of Auckland&rsquo;s military defences between 1935 and 1957'],
      ['2011', '自然保护部门宣布岛上有害入侵动物的清除工作完成', 'Rangitoto was declared pest-free in 2011'],
    ],
  }],
  Q806929: [{
    org: '西安半坡博物馆', lang: 'zh', title: '半坡遗址的发现、发掘与建馆沿革',
    url: 'https://www.banpomuseum.com.cn/index.php?m=content&c=index&a=lists&catid=1&kid=13',
    events: [
      ['-4800', '博物馆将半坡聚落最早的年代推定在这一时期', '该聚落的最早年代约为公元前4800年', 'circa'],
      ['1953', '春季发现半坡遗址', '半坡遗址1953年春被发现'],
      ['1954', '中国科学院考古研究所开始发掘，至 1957 年共进行五次大规模发掘', '1954～1957年，中国科学院考古研究所先后进行了5次大规模的发掘'],
      ['1956', '为就地保护和展示聚落遗址，开始筹建博物馆', '为就地保护和展示这处聚落遗址，1956年开始筹建遗址博物馆'],
      ['1958-04-01', '西安半坡博物馆建成开放', '1958年4月1日，西安半坡博物馆正式建成开放'],
    ],
  }],
  Q18547: [{
    org: '上海市人民政府 · 解放日报', lang: 'zh', title: '上海中心大厦 · 上海之巅观光厅正式开放时间',
    url: 'https://www.shanghai.gov.cn/nw4411/20260210/757750e6b47b4f1fb9b728b87615a118.html', updated: '2026-02-10',
    events: [
      ['2017-04', '上海之巅观光厅正式开放', '上海之巅观光厅自2017年4月起正式开放'],
    ],
  }],
  Q223207: [{
    org: '上海市人民政府', lang: 'en', title: '东方明珠广播电视塔 · 景区等级与观光层',
    url: 'https://english.shanghai.gov.cn/en-ScenicSpots/20231205/19a5f5184eca45728fd57a4d4c8efc61.html', updated: '2025-08-13',
    events: [
      ['2007', '东方明珠列入首批国家 5A 级旅游景区', "It was also listed among China's first batch of national 5A-rated tourist attractions in 2007"],
    ],
  }],
  Q17541: [{
    org: '山顶缆车有限公司', lang: 'en', title: '太平山 · 山顶缆车的开通和更新',
    url: 'https://www.thepeak.com.hk/en/heritage/history-of-the-peak-tram',
    events: [
      ['1882', '山顶缆车计划获准，专营公司成立', 'In 1882 approval was granted and the Hong Kong High Level Tramways Company was born'],
      ['1888-05-30', '山顶缆车开始载客，往来中环与山顶', 'With the commencement of service on 30 May 1888, the Peak Tram'],
      ['2022-08', '新一轮升级工程完成，更换缆车车厢等设备', 'Peak Tram upgrade project was completed in August 2022. The project included the replacement of all haulage, control and signalling systems, new tramcars'],
    ],
  }],
  Q1050042: [{
    org: '尼泊尔旅游局', lang: 'en', title: '纳拉扬希蒂王宫 · 现存主殿的设计与落成',
    url: 'https://ntb.gov.np/en/narayanhiti-palace-museum',
    events: [
      ['1963', '建筑师本杰明·波尔克设计现存王宫主殿', 'The main palace was designed by architect Benjamin Polk in 1963 AD'],
      ['1969', '主殿建成', 'The main palace was designed by architect Benjamin Polk in 1963 AD, completed in 1969 AD'],
    ],
  }],
  Q170495: [{
    org: '土耳其国家宫殿管理局', lang: 'en', title: '托普卡帕宫 · 用途变迁',
    url: 'https://www.millisaraylar.gov.tr/Lokasyon/2/Topkapi-Sarayi?culture=en',
    events: [
      ['1924-04-03', '托普卡帕宫改为博物馆', 'On 3 April 1924, shortly after the Republic of Turkey was established on 29 October 1923, Topkapı Palace became a museum'],
    ],
  }],
  Q91274: [{
    org: '土耳其文化与旅游部', lang: 'en', title: '加拉达塔 · 修复工程',
    url: 'https://muze.gov.tr/muze-detay?SectionId=GLT04&DistId=MRK',
    events: [
      ['2020', '加拉达塔再度修缮，移除后加的混凝土构件和咖啡厅', 'in 2020, the Galata Tower underwent further restoration by the General Directorate of Foundations. As part of this restoration, concrete elements that had been added later and the cafeteria were removed'],
    ],
  }],
  Q421678: [{
    org: '布拉格市旅游局', lang: 'en', title: '老城广场 · 名称与纪念物',
    url: 'https://prague.eu/en/objevujte/old-town-square-staromestske-namesti/',
    events: [
      ['1621-06-21', '反抗哈布斯堡王朝的 27 名起义参与者在老城市政厅前被处决', 'on 21 June 1621, when 27 prominent participants of the Czech revolt against the Habsburgs were executed here'],
      ['1895', '广场开始使用沿用至今的名称', 'The current name has been applied since 1895 and has been used till present'],
      ['1915', '扬·胡斯纪念像揭幕，纪念他逝世五百周年', 'The Jan Hus memorial by Ladislav Šaloun was unveiled at the square in 1915 on the occasion of the 500th anniversary'],
      ['2020-06-04', '圣母柱的复制品在原址立起', 'A replica, created by sculptor Petr Váňa, was installed on the original site on June 4, 2020'],
    ],
  }],
  Q211818: [{
    org: '奥地利美景宫美术馆', lang: 'en', title: '美景宫 · 建筑与画廊沿革',
    url: 'https://www.belvedere.at/en/belvedere/history-and-architecture',
    events: [
      ['1712', '下美景宫开始营建', '1712 Construction work begins at the Lower Belvedere'],
      ['1717', '上美景宫开工', '1717 Work begins at the Upper Belvedere'],
      ['1723', '上美景宫落成', '1723 Completion of the Upper Belvedere'],
      ['1752', '玛丽娅·特蕾西亚购入美景宫', '1752 Maria Theresa acquires the Belvedere estates'],
      ['1777', '上美景宫的画廊开幕', '1777 Inauguration of the Picture Gallery at the Upper Belvedere'],
      ['1903', '现代美术馆在下美景宫开馆', '1903 The Modern Gallery opens in the Lower Belvedere as a state museum'],
      ['1955', '《奥地利国家条约》在上美景宫签署', '1955 On May 15, the Austrian State Treaty is signed at the Upper Belvedere'],
    ],
  }],
  Q152252: [{
    org: '柏林旅游局', lang: 'en', title: '波茨坦广场 · 城市交通与街区重建',
    url: 'https://www.visitberlin.de/en/potsdamer-platz',
    events: [
      ['1924', '广场已有交通信号灯指挥公共汽车、电车和马车通行', 'As early as 1924, the first traffic light system on the continent guided omnibuses, trams, carriages and vehicles'],
      ['1991', '波茨坦广场和莱比锡广场的城市设计竞赛选出优胜方案', 'The architects Heinz Hilmer and Christoph Sattler won the " Ideas Competition Potsdamer Platz/Leipziger Platz " in 1991'],
      ['1993', '戴姆勒街区动工', 'In 1993, construction began on the DaimlerChrysler Quartier'],
    ],
  }],
  Q1547466: [{
    org: '圣吉尔斯大教堂', lang: 'en', title: '圣吉尔斯大教堂 · 教堂年表',
    url: 'https://www.stgilescathedral.org.uk/historynew',
    events: [
      ['1124', '据教堂年表，苏格兰国王大卫一世创建教堂', '(King David I) founded St Giles’ in 1124'],
      ['1700', '尖塔内装设教堂用钟', '1700 Bells Installed in the Spire'],
      ['1911', '教堂增设蓟花礼拜堂', '1911 Construction of the Thistle Chapel'],
      ['1985', '安装纪念诗人罗伯特·彭斯的彩窗', '1985 Robert Burns memorial window installed'],
    ],
  }],
  Q10288: [acropolis('parthenon', '帕特农神庙 · 建筑、山花雕刻与修复', [
    ['-0447', '神庙主体开工', 'The construction of the temple lasted from 447 to 438 B.C.'],
    ['-0438', '神庙主体建成，雕刻工作仍在继续', 'The construction of the temple lasted from 447 to 438 B.C., while the pedimental sculpture was completed only a few years later'],
    ['-0432', '屋顶两端三角形山花上的雕刻完成', 'the pedimental sculpture was completed only a few years later, in 432 B.C.'],
    ['1687', '威尼斯军队围攻雅典卫城期间，神庙严重受损', 'The greatest catastrophe in the entire history of the temple occurred in 1687 when it was bombarded during the siege of the Acropolis by the Venetians'],
    ['1896', '巴拉诺斯主持的两轮修复分别在 1896–1902 年和 1923–1933 年进行', 'the restorations carried out by N. Balanos during the years 1896-1902 and 1923-1933'],
  ])],
  Q242741: [acropolis('erechtheion', '厄瑞克忒翁神庙 · 营建与近代修复', [
    ['-0421..-0406', '卫城上的厄瑞克忒翁神庙在这一时期建造', 'The Erechtheion, a temple of the Ionic order built between 421 and 406 B.C.'],
    ['1902', '巴拉诺斯主持大规模修复，工程持续至 1909 年', 'the extensive restoration performed by N. Balanos between the years 1902 and 1909'],
  ])],
  Q384813: [acropolis('temple-of-athena-nike', '胜利女神神庙 · 营建与历次修复', [
    ['-0427..-0424', '卫城上的胜利女神神庙在这一时期建造', 'was constructed during the years between 427 and 424 B.C. on the bastion'],
    ['1835', '拆除后建的工事时，人们发现了神庙的台基和建筑构件', 'When that fortification was torn down in 1835, the krepis and architectural members of the temple were discovered'],
    ['2000', '新一轮修复开始，持续至 2010 年', 'a new restoration had to be undertaken, which was carried out between 2000 and 2010'],
  ])],
  Q421232: [{
    org: '希腊文化遗产管理机构', lang: 'en', title: '阿克罗蒂里遗址 · 考古发掘',
    url: 'https://www.hh.gr/en/destinations/akrotiri-thera/',
    events: [
      ['1967', '大规模考古发掘启动，史前聚落的面貌逐渐显露', 'the prehistoric Aegean, revealed in increments starting in 1967'],
    ],
  }],
  Q500444: [unesco(537, '达夫尼修道院 · 入遗与震后修复', [
    ['1990', '与希腊另外两座修道院一同列入世界遗产名录', 'Daphni and mosaics (in Greek only) Osios Loukas Greece Date of Inscription: 1990'],
    ['1999', '修道院在地震中受损，随后开展修复', 'Concerning the Daphni monastery, although the earthquake of 1999 caused damages to the monument, appropriate measures were taken immediately'],
  ])],
  Q215003: [unesco(263, '贝伦塔 · 建塔与古迹保护', [
    ['1514', '弗朗西斯科·德·阿鲁达在塔霍河畔修建贝伦塔', 'on the banks of the Tagus River, Francisco de Arruda constructed the famous Tower of Belém around 1514', 'circa'],
    ['1907-01-17', '将贝伦塔与热罗尼莫斯修道院列为国家古迹的法令刊登于政府公报', 'The Monastery of the Hieronymites and the Tower of Belém are classified as national monuments by a Decree published in the Government Journal no. 14 of 17 January 1907'],
  ])],
  Q29238: [unesco(414, '特奥蒂瓦坎 · 太阳金字塔的近代修复', [
    ['1905', '太阳金字塔在 1905 至 1910 年的遗址修复工程中被重塑，巴特雷斯在顶部增建了第五层', 'Certain monuments were restored from 1905 to 1910, such as the Pyramid of the Sun, for which its discoverer Leopoldo Batres arbitrarily reconstituted a fifth tier'],
  ])],
  Q607810: [{
    org: '桑科法广场', lang: 'en', title: '桑科法广场 · 设计、开放与更名',
    url: 'https://www.sankofasquare.ca/about-us',
    events: [
      ['1998', '多伦多市发起原央街与登打士街交汇处广场的设计竞赛', 'In 1998, the City of Toronto launched a competition to design Yonge-Dundas Square'],
      ['2002-11', '广场向公众预先开放，展示喷泉等设计', 'Yonge-Dundas Square was opened to the public in November 2002 with a sneak preview of one of the Square’s key design elements in motion. Twenty fountains'],
      ['2003', '广场正式开放', 'before its official opening in 2003'],
      ['2023-12-14', '多伦多市宣布市议会通过更名为“桑科法广场”的动议', 'On December 14, 2023, the City of Toronto announced that Toronto City Council adopted a motion to change the name of Yonge-Dundas Square to Sankofa Square'],
    ],
  }],
  Q769416: [{
    org: '澳大利亚博物馆', lang: 'en', title: '澳大利亚博物馆 · 从建馆到常设展厅开放',
    url: 'https://australian.museum/about/history/',
    events: [
      ['1827', '博物馆创立，最初以收集和展示自然史标本为目的', 'The Australian Museum was established in 1827 with a clear goal: to gather and display "many rare and curious specimens of Natural History."'],
      ['1836', '正式改名为澳大利亚博物馆', "In 1836, it was officially renamed as the 'Australian Museum'"],
      ['1857', '首座常设展厅向公众开放，参观者无需事先申请或受邀', "first permanent gallery at the new location opened to the public in 1857. This was a key milestone in the AM’s history as it was the first time that anyone could visit, without having to apply or be invited"],
    ],
  }],
  Q829338: [unesco(1131, '卡尔顿花园 · 展览场地与皇家展览馆', [
    ['1879', '国际展览会场地的范围确定', 'the international exhibition site defined in 1879'],
    ['1880', '花园与皇家展览馆共同迎来墨尔本国际展览会', 'surrounding Carlton Gardens were designed for the great international exhibitions of 1880 and 1888 in Melbourne'],
    ['1888', '这里再次举办国际展览会', 'the subsequent 1888 Melbourne Centennial International Exhibition'],
    ['2004', '皇家展览馆与卡尔顿花园一同列入世界遗产名录', 'Royal Exhibition Building and Carlton Gardens (UNESCO/NHK) Australia Date of Inscription: 2004'],
  ])],
  Q502371: [{
    org: '杭州市林业水利局', lang: 'zh', title: '水润杭城 · 西湖的治理与开放',
    url: 'https://ls.hangzhou.gov.cn/art/2024/9/10/art_1596533_59027294.html', updated: '2024-09-10',
    events: [
      ['1506', '明代杭州知府杨孟瑛治理西湖，形成与苏堤并行的杨公堤', '明正德元年（1506），杭州知府杨孟瑛治理西湖，并形成了与苏堤并行的杨公堤'],
      ['1986', '引钱塘江水进入西湖，补充湖水', '1986年引钱塘江水通过溪流进入西湖'],
      ['2001', '西湖综合保护工程启动', '2001年启动西湖综合保护工程'],
      ['2002-10-01', '西湖开始向社会免费开放', '2002年10月1日，西湖免费向社会开放'],
    ],
  }],
  Q1195294: [{
    org: '杭州市文化广电旅游局', lang: 'zh', title: '六和塔 · 建塔与外檐重建',
    url: 'https://wgly.hangzhou.gov.cn/art/2023/12/1/art_1229734028_58951313.html',
    events: [
      ['0970', '吴越王派智元禅师建造六和塔', '北宋開寶三年（西元970年），當時杭州為吳越國國都，吳越王為鎮住錢塘江潮水，派僧人智元禪師建造了六和塔'],
      ['1899', '重建砖塔外部的木结构', '清光緒二十五年（1899年），重建塔外木結構'],
    ],
  }],
  Q820842: [{
    org: '西安市地方志办公室', lang: 'zh', title: '清真大寺 · 寺院沿革和文物保护',
    url: 'https://xadfz.xa.gov.cn/xadq/rwxa/1861327952662859777.html', updated: '2024-11-26',
    events: [
      ['0742', '据地方志收录的传统说法，寺院始建于唐天宝元年，现存建筑历经后世重修', '该寺院始建于唐天宝元年（公元742年），历经宋、元、明、清各代的维修保护，成为当前格局'],
      ['1988', '列入第三批全国重点文物保护单位', '1988年又晋升为全国第三批重点文物保护单位'],
      ['2008', '修复地震中受损的建筑', '2008年，对清真大寺地震受损建筑进行保护性修复'],
    ],
  }],
  Q1047061: [{
    org: '陕西省人民政府', lang: 'en', title: '大雁塔 · 初建、用途和遗产保护',
    url: 'https://en.shaanxi.gov.cn/tourism/ms/201705/t20170516_1594551.html', updated: '2021-10-26',
    events: [
      ['0652', '为收藏玄奘从印度带回的佛经，建成最初的五层塔', 'it was completed in AD 652 to house Buddhist sutras brought back from India by the monk Xuan Zang. Initially the pagoda had five floors'],
      ['1961', '大雁塔列入第一批全国重点文物保护单位', '“The First Key Cultural Relics Site under the State Protection” in 1961'],
      ['2014', '作为丝绸之路长安至天山廊道路网的一部分列入世界遗产名录', 'Giant Wild Goose Pagoda, as one site of “The Silk Road: Chang’an-Mount Tianshan Corridors’ Road Network” jointly applied by China, Kazakhstan and Kyrgyzstan, was included into the “World Heritage List” in 2014'],
    ],
  }],
  Q714828: [{
    org: '伏见稻荷大社', lang: 'en', title: '伏见稻荷大社 · 神社沿革与楼门',
    url: 'https://inari.jp/en/history/',
    events: [
      ['0711', '据神社传承，稻荷大神在稻荷山三峰镇座', '711 Inari Okami takes up residence in Mitsugamine, Inariyama'],
      ['1468', '应仁之乱期间，山上山下的社殿遭火灾焚毁', '1468 The shrine edifices both on the mountain and below are destroyed in a fire'],
      ['1499', '社殿重建', '1499 The shrine edifices are rebuilt'],
      ['1589', '丰臣秀吉捐资修建楼门', '1589 The main gate is built with offerings made by regent Toyotomi Hideyoshi'],
    ],
  }],
  Q179046: [unesco(255, '法塔赫布尔西格里 · 莫卧儿王朝的都城', [
    ['1571', '阿克巴时期，莫卧儿新都的主要建筑群开始营建', 'made capital by the Mughal emperor Akbar (r. 1556-1605 CE) and constructed between 1571 and 1573'],
    ['1585', '莫卧儿王朝迁都拉合尔，此后皇帝仍曾短期到访这里', 'Upon moving the capital to Lahore in 1585, Fatehpur Sikri remained as an area for temporary visits by the Mughal emperors'],
  ])],
  Q212065: [{
    org: '爱丁堡城堡', lang: 'en', title: '爱丁堡城堡 · 王室居所与大礼堂',
    url: 'https://www.edinburghcastle.scot/the-castle/history/',
    events: [
      ['1093', '玛格丽特王后在城堡去世，儿子大卫一世后来为她建造礼拜堂', 'Margaret (who was later made a saint) died here in 1093. The chapel built in her honour by her son, King David I'],
      ['1511', '为詹姆斯四世建造的大礼堂落成，用于宴会和国事活动', 'The Great Hall, completed in 1511 for King James IV, hosted grand banquets and state events'],
      ['1566', '苏格兰女王玛丽在城堡王宫生下后来的詹姆斯六世', 'Mary gave birth to James VI in the Royal Palace in 1566'],
    ],
  }],
  Q505950: [{
    org: '英国王室', lang: 'en', title: '霍利鲁德宫 · 从修道院到王室官邸',
    url: 'https://www.royal.uk/royal-residences-the-palace-of-holyroodhouse',
    events: [
      ['1128', '霍利鲁德修道院建立', 'as an Augustinian monastery in 1128'],
      ['1501', '詹姆斯四世开始在修道院旁营建宫殿', 'In 1501 James IV cleared the ground close to the Abbey and built a Palace'],
      ['1528', '詹姆斯五世开始增建塔楼，工程延续到 1532 年', 'His successor James V added a massive Tower between 1528 and 1532'],
    ],
  }],
  Q82425: [{
    org: '柏林旅游局', lang: 'en', title: '勃兰登堡门与四马战车的历史',
    url: 'https://www.visitberlin.de/en/brandenburg-gate',
    events: [
      ['1788', '开始兴建今天的勃兰登堡门，工程历时三年', 'Constructed between 1788 and 1791, the Brandenburg Gate'],
      ['1793', '四马战车雕塑安放在城门顶部', 'In 1793, the gate was crowned by the Quadriga statue'],
      ['1806', '拿破仑下令将四马战车运往巴黎', 'In 1806, when Napoleon’s army took Berlin, the French Emperor had the Quadriga transported to Paris'],
      ['1814', '四马战车运回柏林', 'In 1814, after Napoleon’s forced abdication, the Quadriga was returned to Berlin'],
      ['1989-12-22', '柏林墙开放后，勃兰登堡门正式恢复通行', 'the Brandenburg Gate’s official opening on 22 December 1989'],
    ],
  }],
  Q272781: [{
    org: '葡萄牙博物馆与古迹管理机构', lang: 'en', title: '热罗尼莫斯修道院 · 建筑师和保护历程',
    url: 'https://www.museusemonumentos.pt/en/museus-e-monumentos/mosteiro-dos-jeronimos-e-capela-de-sao-jeronimo',
    events: [
      ['1517', '建筑师若昂·德·卡斯蒂略开始主持工程', 'João de Castilho, from Biscaye, who directed the works from 1517'],
      ['1907', '修道院被列为葡萄牙国家古迹', 'was classified National Monument in 1907'],
      ['1983', '与贝伦塔一同列入世界遗产名录', 'inscribed on the UNESCO World Heritage List in 1983'],
    ],
  }],
  Q191739: [{
    org: '佛罗伦萨旅游机构', lang: 'en', title: '圣母百花圣殿 · 祝圣与建筑沿革',
    url: 'https://www.destinationflorence.com/en/points-interest/cathedral-santa-maria-del-fiore',
    events: [
      ['1436', '圣母百花圣殿举行祝圣仪式', 'at the time of its consecretation in 1436'],
    ],
  }],
  Q835309: [{
    org: '埃及旅游与文物部', lang: 'en', title: '图坦卡蒙墓 · 陵墓的发现',
    url: 'https://egymonuments.gov.eg/monuments/tomb-of-tutankhamun/',
    events: [
      ['1922', '霍华德·卡特带领的团队发现图坦卡蒙墓', 'Its discovery in 1922 by Howard Carter made headlines worldwide'],
    ],
  }],
  Q160409: [{
    org: '中央公园保护协会', lang: 'en', title: '纽约中央公园 · 建园与景观保护',
    url: 'https://www.centralparknyc.org/park-history',
    events: [
      ['1858', '中央公园设计竞赛结束，公园开始成形', 'The Park that we know and love today was designed during a competition run by the Commissioners of Central Park from 1857 to 1858'],
      ['1963', '中央公园成为美国国家历史地标', 'Central Park is a National Historic Landmark (1963)'],
      ['1974', '纽约市将中央公园列为受保护的景观', 'a Scenic Landscape of the City of New York (1974)'],
    ],
  }],
  Q4111: [{
    org: '九寨沟管理局', lang: 'zh', title: '九寨沟国家级自然保护区成立四十周年 · 保护区沿革',
    url: 'https://www.jiuzhai.com/news/scenic-news/6578-2018-12-14-11-11-41', updated: '2018-12-18',
    events: [
      ['1978-12-15', '国务院批准建立南坪县自然保护区，保护九寨沟一带的自然环境', '1978年12月15日，国务院256号文件，批准建立南坪县自然保护区'],
      ['1982', '九寨沟列入首批国家重点风景名胜区', '1982年，九寨沟被国务院划为首批国家重点风景名胜区'],
      ['1984', '九寨沟正式向游客开放', '1984年，九寨沟旅游正式对外开放'],
      ['2005', '九寨沟世界遗产管理局成立', '2005年，成立九寨沟世界遗产管理局'],
    ],
  }],
  Q36034: [unesco(547, '黄山 · 山名、寺院与遗产保护', [
    ['0747', '唐代奉敕改名为黄山', 'The mountain was named Huangshan (Yellow Mountain) by imperial order in the year 747'],
    ['1606', '普门和尚来到黄山，建法海禅院', 'In 1606, the monk Pumen came to Huangshan and built the Fahai Meditation Temple'],
    ['1990', '黄山列入世界遗产名录', 'China Date of Inscription: 1990 Minor boundary modification inscribed year: 2012'],
  ])],
  Q10285: [{
    org: '罗马市旅游局', lang: 'en', title: '弗拉维圆形竞技场（罗马斗兽场）· 建筑与历史',
    url: 'https://www.turismoroma.it/en/places/flavian-amphitheatre-colosseum',
    events: [
      ['0080', '提图斯在位期间，斗兽场主体工程完工', 'ended in 80 A.D. under the empire of Titus'],
    ],
  }],
  Q5788: [{
    org: '《国家地理》', lang: 'en', title: '约旦佩特拉 · 遗址考古与城市历史',
    url: 'https://www.nationalgeographic.com/history/article/lost-city-petra', updated: '2024-12-17',
    events: [
      ['0106', '罗马帝国兼并纳巴泰王国', 'the Romans annexed the kingdom around A.D. 106', 'circa'],
      ['0363', '地震毁坏了佩特拉的许多建筑', 'An earthquake in A.D. 363 leveled many of the city’s buildings'],
      ['1812', '瑞士旅行家伯克哈特在贝都因向导带领下到访，佩特拉重新受到西方关注', '1812 when the Swiss adventurer Johann Burckhardt pretended to be a Muslim pilgrim looking for the tomb of the prophet Aaron and convinced a Bedouin guide to bring him to the city , which many Westerners had come to believe was a myth. Since then, Petra’s fame has grown'],
      ['1985', '佩特拉古城遗址列入世界遗产名录', 'UNESCO inscribed the city’s ruins as a World Heritage site in 1985'],
    ],
  }],
  Q213360: [{
    org: '开普敦旅游局', lang: 'en', title: '开普敦历史 · 首班桌山缆车',
    url: 'https://www.capetown.travel/facts-about-cape-town/',
    events: [
      ['1929-10-04', '历经两年施工，首班载客缆车抵达桌山山顶', 'On 4 October 1929, after two years of difficult and dangerous work, the first Cable Car chugged its way to the top'],
    ],
  }],
  Q212610: [{
    org: '慕田峪长城景区', lang: 'zh', title: '慕田峪长城 · 历史沿革',
    url: 'https://www.mutianyugreatwall.com/enHistory',
    events: [
      ['1404', '明代在慕田峪长城设关', '1404年 慕田峪长城建关'],
      ['1983', '经国务院批准，慕田峪长城启动修复', '1983年 经国务院批准 启动修复慕田峪长城'],
      ['2014', '景区综合服务区投入运营', '2014年 作为APEC峰会配套改造工程 慕田峪长城综合服务区投入运营'],
    ],
  }],
  Q910180: [{
    org: '秦始皇帝陵博物院', lang: 'zh', title: '秦始皇帝陵博物院概况 · 历史沿革',
    url: 'https://www.bmy.com.cn/about.html',
    events: [
      ['1961-03-04', '秦始皇帝陵列入第一批全国重点文物保护单位', '1961年03月04日，秦始皇帝陵被国务院公布为第一批全国重点文物保护单位'],
      ['1974-03', '秦兵马俑坑被发现', '1974年03月，秦兵马俑坑被发现'],
      ['1975-08', '国务院决定在俑坑遗址上建博物馆', '1975年08月，国务院决定在秦兵马俑坑遗址上建立博物馆'],
      ['1979-10-01', '秦始皇兵马俑博物馆建成开放', '1979年10月01日，秦始皇兵马俑博物馆建成开放'],
      ['1989-09-27', '三号坑遗址展厅正式对外开放', '1989年09月27日，秦兵马俑三号坑遗址展厅正式对外开放'],
    ],
  }],
  Q125445: [unesco(881, '天坛 · 天地坛与圜丘坛的沿革', [
    ['1420', '明永乐十八年，天地坛与紫禁城一同落成', 'the original Altar of Heaven and Earth was completed together with the Forbidden City in 1420'],
    ['1530', '明嘉靖九年决定分祭天地，在主殿以南建圜丘坛祭天', 'Jiajing (1530) the decision was taken to offer separate sacrifices to heaven and earth, and so the Circular Mound Altar was built to the south of the main hall'],
    ['1534', '原来的天地坛改称天坛', 'was thereby renamed the Temple of Heaven in the thirteenth year of the reign of Emperor Jiajing (1534)'],
  ])],
  Q4132: [unesco(880, '颐和园 · 清漪园的营建与重建', [
    ['1750', '乾隆年间开始营建清漪园，即颐和园的前身', 'between 1750 and 1764 as the Garden of Clear Ripples'],
    ['1860', '园内大量建筑毁于战火', 'largely destroyed in the war of 1860'],
    ['1924', '颐和园成为公共公园', 'it was restored and has been a public park since 1924'],
  ]), {
    org: '北京市公园管理中心', lang: 'zh', title: '颐和园 · 赐名、更名和对外售票',
    url: 'https://gygl.beijing.gov.cn/mlgy/mlgy_lsmy/201911/t20191129_732237.html',
    events: [
      ['1751', '乾隆皇帝赐新园名“清漪园”', '1751年），皇帝赐新园名为“清漪园”'],
      ['1764', '清漪园工程全部完成', '1764年），清漪园工程全部完成'],
      ['1888', '光绪皇帝下谕，将清漪园改名为颐和园', '1888年），光绪皇帝发布上谕改清漪园为颐和园'],
      ['1914', '颐和园开始对外售票开放', '1914年颐和园开始对外售票开放'],
    ],
  }],
  Q2859566: [{
    org: '天龙寺', lang: 'en', title: '岚山天龙寺 · 建寺与重建',
    url: 'https://www.tenryuji.com/en/about/index.html',
    events: [
      ['1339', '足利尊氏为纪念后醍醐天皇，在岚山创建天龙寺', 'Tenryu-ji was established in 1339 by the shogun Ashikaga Takauji (1305-1358) in memory of Emperor Go-Daigo'],
      ['1345', '天龙寺正式举行落庆法会', 'the temple was officially consecrated in 1345'],
      ['1864', '战火波及天龙寺，寺院再次受损', 'suffered further damage in the great fire of 1864, the result of the fighting'],
    ],
  }],
  Q270983: [{
    org: '相国寺 · 金阁寺', lang: 'en', title: '鹿苑寺沿革 · 足利义满的北山殿',
    url: 'https://www.shokoku-ji.jp/en/kinkakuji/about/',
    events: [
      ['1397', '足利义满在今天的鹿苑寺所在地开始营建北山殿', 'Yoshimitsu began the construction of his new residence, the Kitayama palace, in 1397'],
      ['1408', '足利义满在北山殿举行仪式，迎接后小松天皇到访', 'In 1408, Yoshimitsu held a magnificent ceremony for the imperial visit of Emperor Gokomatsu'],
    ],
  }],
  Q221716: [{
    org: '清水寺', lang: 'en', title: '音羽山清水寺 · 建寺与清水舞台',
    url: 'https://www.kiyomizudera.or.jp/en/learn/',
    events: [
      ['0778', '据寺方记载，清水寺在音羽山创建', 'Otowa-san Kiyomizu-dera Temple was founded in 778'],
      ['1633', '重建今天可见的清水舞台及寺内大部分建筑', 'Most of the present buildings were reconstructed in 1633'],
    ],
  }],
  Q482485: [{
    org: palaces, lang: 'en', title: '景福宫沿革',
    url: 'https://royal.khs.go.kr/ENG/contents/E101010000.do',
    events: [
      ['1395', '朝鲜太祖时建成景福宫', '1395 (the 4th year of King Taejo) Established Gyeongbokgung Palace'],
      ['1592', '景福宫在战争中被毁，此后长期荒废', '1592 (the 25th year of King Seonjo) Gyeongbokgung Palace destroyed due to the Japanese invasion'],
      ['1865', '高宗时期启动景福宫重建工程', '1865 (the 2nd year of King Gojong) Commenced the restoration project'],
      ['1867', '高宗时期的景福宫重建工程完成', '1867 (the 4th year of King Gojong) Completed the restoration project'],
    ],
  }],
  Q477157: [{
    org: palaces, lang: 'en', title: '昌德宫和后苑沿革',
    url: 'https://royal.khs.go.kr/ENG/contents/E102010000.do',
    events: [
      ['1405', '昌德宫建成，作为景福宫之外的离宫', '1405 (the 5th year of King Taejong) Changdeokgung Palace was established as a secondary palace to Gyeongbokgung Palace'],
      ['1406', '昌德宫后苑开始形成', '1406 (the 6th year of King Taejong) The Secret Garden was created'],
      ['1592', '昌德宫在战争中被毁', '1592 (the 25th year of King Seonjo) Changdeokgung Palace was destroyed due to the Japanese invasion'],
      ['1610', '昌德宫先于其他宫殿重建', '1610 (the 2nd year of King Gwanghaegun) Changdeokgung Palace was rebuilt before any other palaces'],
      ['1847', '乐善斋建筑群建成', '1847 (the 13th year of King Heonjong) Nakseonjae Complex was built'],
    ],
  }],
  Q490497: [{
    org: palaces, lang: 'en', title: '宗庙正殿与永宁殿沿革',
    url: 'https://royal.khs.go.kr/ENG/contents/E105010000.do',
    events: [
      ['1395', '宗庙建成，正殿最初为七间', '1395 (the 4th year of King Taejo) Established Jongmyo Shrine; Built 7 Bay for the Main Hall'],
      ['1421', '世宗时期增建八间永宁殿', '1421 (the 3rd year of King Sejong) Built 8 Bay for Yeongnyeongjeon Hall'],
      ['1608', '宗庙重建，此时正殿为十一间，永宁殿为十间', '1608 (ascension of King Gwanghaegun) Rebuilt Jongmyo Shrine (11 Bay for the Main Hall; 10 Bay for Yeongnyeongjeon Hall)'],
    ],
  }],
  Q43473: [{
    org: apsara, lang: 'en', title: '吴哥窟 · 中央圣所的考古发现与遗产保护',
    url: 'https://apsaraauthority.gov.kh/2021/06/14/angkor-wat/',
    events: [
      ['1908', '考古人员打开中央圣所南侧入口，发现雕像和基座的残片', 'In 1908 archaeologists opened the southern entranceway. In the place of any original Vishnu statue, they found multiple statue and pedestal fragments'],
      ['1992-12', '吴哥窟与其他吴哥古迹一同列入世界遗产名录', 'Since December 1992, Angkor Wat and other Angkorian monuments have been classed as UNESCO'],
    ],
  }],
  Q592846: [{
    org: apsara, lang: 'en', title: '塔布隆寺 · 建寺与造像',
    url: 'https://apsaraauthority.gov.kh/2021/08/12/ta-prohm/',
    events: [
      ['1186', '阇耶跋摩七世在寺中为多尊造像举行奉献仪式', 'In 1186 AD, Jayavarman VII consecrated several statues here'],
    ],
  }],
  Q790118: [{
    org: apsara, lang: 'en', title: '巴普昂寺 · 拆解与修复',
    url: 'https://apsaraauthority.gov.kh/2021/08/04/baphuon/',
    events: [
      ['1970', '内战爆发，已经拆解的寺庙修复工程中断', 'the project was abandoned when civil war broke out in 1970'],
      ['2011', '巴普昂寺修复工程完成', 'The works of restoration started in 1995 and ended in 2011'],
    ],
  }],
  Q189648: [unesco(232, '胡马雍陵 · 园陵修建和水系修复', [
    ['1570', '胡马雍陵建成', "Humayun's Tomb, Delhi This tomb, built in 1570"],
    ['1997', '园陵保护项目启动，第一阶段着手恢复花园里的流水', 'since 1997 with the enclosed gardens restored with flowing water in the first phase'],
    ['2007', '保护工程延伸至陵墓和附属建筑', 'conservation works on the tomb and other attached structures being undertaken since 2007'],
  ])],
  Q12512: [{
    org: '圣彼得大教堂', lang: 'en', title: '新圣彼得大教堂的奠基与建筑师',
    url: 'https://www.basilicasanpietro.va/en/san-pietro/the-basilica',
    events: [
      ['1506-04-18', '教皇尤利乌斯二世为新圣彼得大教堂奠基', 'On 18 April 1506, the Saturday after Easter, Pope Julius II (1503-1513) laid the first stone of the new Saint Peter’s Basilica'],
    ],
  }, unesco(286, '梵蒂冈城 · 新圣彼得大教堂的建成', [
    ['1626', '新圣彼得大教堂落成', 'the building of the new basilica, completed in 1626'],
  ])],
  Q99309: [{
    org: '罗马市旅游局', lang: 'en', title: '万神庙的历史与用途变迁',
    url: 'https://www.turismoroma.it/en/places/pantheon',
    events: [
      ['0609', '东罗马皇帝将万神庙赠予教皇博义四世，此后改作教堂', 'in 609 AD it was donated by the Byzantine emperor Phocas to Pope Boniface IV'],
      ['1870', '万神庙成为纪念意大利国王的礼拜堂', 'In 1870 the Pantheon was turned into a memorial chapel for the kings of Italy'],
    ],
  }],
  Q5933: [{
    org: '威斯敏斯特教堂', lang: 'en', title: '威斯敏斯特教堂 · 早期教堂与哥特式重建',
    url: 'https://www.westminster-abbey.org/history/history-of-westminster-abbey/',
    events: [
      ['1065-12-28', '忏悔者爱德华主持兴建的教堂举行祝圣仪式', 'the new church was consecrated on 28th December 1065'],
      ['1066', '征服者威廉于圣诞节在此加冕', 'the coronation of William the Conqueror on Christmas day 1066'],
      ['1269-10-13', '亨利三世时期重建的教堂举行祝圣仪式，当时中殿尚未完工', 'This church was consecrated on 13th October 1269. Unfortunately the king died before the nave could be completed'],
    ],
  }],
  Q729370: [{
    org: '布拉格市旅游局', lang: 'en', title: '老城市政厅与天文钟的历史及修复',
    url: 'https://prague.eu/en/objevujte/old-town-hall-with-astronomical-clock-staromestska-radnice-s-orlojem/',
    events: [
      ['1410', '老城市政厅塔楼南侧的天文钟开始成形', 'clock on the Southern side of the town hall’s tower. It was built in 1410'],
      ['2005', '9 月至 11 月修复天文钟，包括机械装置、天文盘和日历盘', 'The astronomical clock was repaired and restored in the period between September and November 2005'],
    ],
  }],
  Q107370: [unesco(1152, '辛格韦德利 · 露天议会的历史', [
    ['0930', '冰岛议会在辛格韦德利建立', 'from its foundation in 930 AD until the 18th century'],
    ['1798', '冰岛议会最后一次在此举行年度集会', 'which was held there annually from around 930 AD to 1798'],
  ])],
  Q118841: [{
    org: '美国国家公园管理局', lang: 'en', title: '大峡谷国家公园 · 保护与建园年表',
    url: 'https://www.nps.gov/grca/learn/management/statistics.htm', updated: '2026-07-28',
    events: [
      ['1893', '大峡谷一带被划为森林保护区', '1893: Designated a "forest reserve" by President Benjamin Harrison'],
      ['1908', '西奥多·罗斯福总统设立大峡谷国家纪念地', '1908: Established as Grand Canyon National Monument by President Theodore Roosevelt'],
      ['1919-02-26', '美国国会通过法案，设立大峡谷国家公园', '1919: Designated Grand Canyon National Park by an act of Congress on February 26'],
      ['1975-01-03', '美国国会通过大峡谷国家公园扩建法案', '1975: Grand Canyon National Park Enlargement Act enacted by Congress on January 3'],
    ],
  }],
  Q474205: [{
    org: '阿根廷国家公园管理局', lang: 'es', title: '伊瓜苏国家公园 · 建园与自然遗产',
    url: 'https://www.argentina.gob.ar/parquesnacionales/nea/parque-nacional-iguazu',
    events: [
      ['1934', '阿根廷设立伊瓜苏国家公园', 'El Parque Nacional fue creado en 1934'],
      ['1984', '阿根廷一侧的国家公园列入世界遗产名录', 'declarado Sitio de Patrimonio Mundial por la UNESCO en 1984'],
    ],
  }],
  Q676203: [unesco(274, '马丘比丘历史保护区 · 考古遗址与保护机构', [
    ['1911', '马丘比丘遗址开始广为外界所知', 'It was not until 1911 that the archaeological complex was made known to the outside world'],
    ['1999', '马丘比丘历史保护区管理机构成立，负责推进保护区总体规划', 'Historic Sanctuary of Machu Picchu (UGM) was established in 1999 to lead the strategies contained in the Master Plans'],
  ])],
  Q164055: [{
    org: '北京市文物局', lang: 'zh', title: '“北京中轴线”申遗成功',
    url: 'https://wwj.beijing.gov.cn/bjww/wwjzzcslm/1729986/1730010/543377848/index.html',
    events: [
      ['2024-07-27', '北京中轴线列入《世界遗产名录》，天安门广场及建筑群是其中一处构成要素', '当地时间2024年7月27日11时15分，在印度新德里召开的联合国教科文组织第46届世界遗产大会通过决议，将“北京中轴线——中国理想都城秩序的杰作”列入《世界遗产名录》'],
    ],
  }],
  Q790099: [{
    org: apsara, lang: 'en', title: '女王宫 · 奉献仪式与寺院沿革',
    url: 'https://apsaraauthority.gov.kh/2021/08/04/banteay-srei/',
    events: [
      ['0967-04-22', '女王宫举行奉献仪式', 'Banteay Srei was dedicated on 22 April 967'],
    ],
  }],
  Q80290: [unesco(439, '明清故宫 · 北京紫禁城的营建', [
    ['1406', '明成祖朱棣下令营建北京紫禁城', 'the Forbidden City was constructed between 1406 and 1420 by the Ming emperor Zhu Di'],
    ['1420', '北京紫禁城落成', 'the Forbidden City was constructed between 1406 and 1420 by the Ming emperor Zhu Di'],
  ]), {
    org: '故宫博物院', lang: 'zh', title: '院史编年 · 栏目简介中的建院日期',
    url: 'https://www.dpm.org.cn/about/about_chron.html',
    events: [
      ['1925-10-10', '故宫博物院在紫禁城成立', '故宫博物院成立于1925年10月10日'],
    ],
  }],
  Q1074318: [
    {
      org: museum, lang: 'zh', title: '中国国家博物馆改扩建工程竣工 · 馆史与工程沿革',
      url: 'https://www.chnmuseum.cn/portals/0/web/zt/fuxing/news_atc_99.html', updated: '2011-03-01',
      events: [
        ['1912-07-09', '国博前身国立历史博物馆筹备处成立', '1912年7月9日成立的“国立历史博物馆筹备处”'],
        ['2007-03-17', '国家博物馆改扩建工程动工', '2007年3月17日，国家博物馆改扩建工程正式动工'],
      ],
    },
    {
      org: museum, lang: 'zh', title: '百年国博 · 国博建筑设计展揭幕（千龙网）',
      url: 'https://www.chnmuseum.cn/portals/0/web/zt/100n/news_content-51.html?id=14', updated: '2012-05-21',
      events: [
        ['2011-03-01', '改扩建后的新馆开始试运行', '2011年3月1日新馆开馆试运行'],
      ],
    },
    {
      org: museum, lang: 'zh', title: '新国博基本陈列免费开放（北京晚报）',
      url: 'https://www.chnmuseum.cn/portals/0/web/zt/fuxing/news_atc_104.html', updated: '2011-03-01',
      events: [
        ['2011-03-17', '新馆的《复兴之路》基本陈列开始接待散客', '《复兴之路》基本陈列今起至16日只接待团体观众参观，17日起接待零散观众'],
      ],
    },
    {
      org: museum, lang: 'zh', title: '中国国家博物馆新馆正式开馆',
      url: 'https://www.chnmuseum.cn/zx/gbxw/201203/t20120301_1421.shtml', updated: '2012-03-01',
      events: [
        ['2012-03-01', '新馆举行正式开馆仪式', '2012年3月1日，中国国家博物馆举行新馆正式开馆仪式'],
      ],
    },
  ],
  Q2946: [{
    org: '凡尔赛宫', lang: 'en', title: '凡尔赛宫历史大事记',
    url: 'https://en.chateauversailles.fr/discover/history/key-dates',
    events: [
      ['1682-05-06', '凡尔赛成为法国政府所在地', 'On 6 May 1682, Versailles became the headquarters of the government'],
      ['1783-09-19', '蒙戈尔费兄弟在凡尔赛进行热气球飞行试验', '19 September 1783 The first hot air balloon flight'],
      ['1789-10-06', '路易十六离开凡尔赛返回巴黎', '6 October 1789 Departure of the King'],
      ['1837-06-10', '路易－菲利普为宫内的历史画廊揭幕', '10 June 1837 Inauguration of the historic galleries'],
      ['1919-06-28', '《凡尔赛条约》在凡尔赛宫签署', '28 June 1919 The Treaty of Versailles'],
    ],
  }],
  Q95569: [{
    org: '维也纳艺术史博物馆', lang: 'en', title: '艺术史博物馆的建筑与开馆史',
    url: 'https://www.khm.at/en/exhibitions/the-kunsthistorisches-museum-gesamtkunstwerk',
    events: [
      ['1891-10-17', '历经二十年建设，艺术史博物馆开馆', 'After twenty years of construction, the Kunsthistorisches Hofmuseum was opened on 17 October 1891'],
    ],
  }],
  Q9202: [{
    org: '美国国家公园管理局', lang: 'en', title: '自由女神像的建造、运送和揭幕',
    url: 'https://www.nps.gov/stli/learn/historyculture/places_creating_statue.htm', updated: '2025-03-25',
    events: [
      ['1884-07-04', '雕像在巴黎交给美国驻法公使', 'presented to Levi P Morton, the U.S. minister to France, on July 4, 1884 in Paris'],
      ['1885-06-17', '拆分装船的雕像运抵纽约港', 'The Statue arrived in New York Harbor on June 17, 1885'],
      ['1886-10-28', '自由女神像正式揭幕', 'On October 28, 1886, the statue of "Liberty Enlightening the World" was officially unveiled'],
    ],
  }],
  Q44440: [{
    org: '金门大桥管理机构', lang: 'en', title: '金门大桥大事记 · 开工、落成典礼与通行日期',
    url: 'https://www.goldengate.org/bridge/history-research/moments-events/key-dates/',
    events: [
      ['1933-01-05', '金门大桥正式开工', 'January 5, 1933: Official start of Golden Gate Bridge construction'],
      ['1937-04-27', '在主跨中点举行“最后一颗铆钉”落成典礼', 'April 27, 1937: The Last Rivet Ceremony'],
      ['1937-05-27', '大桥先向行人开放', 'May 27, 1937: Golden Gate Bridge opens to pedestrian traffic'],
      ['1937-05-28', '中午十二时起允许机动车通行', 'May 28, 1937: Golden Gate Bridge opens to vehicular traffic at twelve'],
    ],
  }],
}

const request = { kind: 'text' }
export async function fetchOfficialHistory() {
  const pages = new Set(Object.values(officialHistory).flat().map(({ url }) => url))
  for (const url of pages) await cachedFetch(url, request)
  return pages.size
}

// 负号只表示史学上的公元前纪年，不转成有 0 年的天文纪年。检验英文区间时，B.C. 常只标在末尾。
export function checkedYear(qid, date, event, anchor, qualifier) {
  const year = Math.abs(Number(date))
  const before = new RegExp(`公元前${year}年|\\b${year}(?:\\s*(?:to|and|[-–—])\\s*\\d+)?\\s*(?:B\\.C\\.|BCE?\\b)`, 'i').test(anchor)
  assert(/^-?\d{4}$/.test(date) && year && new RegExp(`(?<!\\d)${year}(?!\\d)`).test(anchor) &&
    before === date.startsWith('-'), `请复核历史年份和纪元：${qid} ${date}`)
  const circa = new RegExp(`\\b(?:around|about|c\\.|cap al)\\s*(?:A\\.D\\. )?${year}\\b|约为公元前${year}年`, 'i').test(anchor)
  assert.equal(qualifier, circa ? 'circa' : undefined, `请复核约数：${qid} ${date}`)
  return circa ? { date, event, circa } : { date, event }
}

// 区间两端必须指向同一段时期；有争议的两个约数不能按区间处理。
export function checkedPeriod(qid, period, event, anchor, qualifier) {
  const [date, other] = period.split(/\.\.|\|/)
  const alternative = period.includes('|')
  const bc = date.startsWith('-')
  const separator = alternative ? 'or|o' : 'to|and|y|[-–—]'
  const era = bc ? '\\s*(?:B\\.C\\.|BCE?\\b)' : '\\b'
  assert(/^-?\d{4}(?:\.\.|\|)-?\d{4}$/.test(period) && bc === other.startsWith('-') && +date < +other &&
    new RegExp(`\\b${Math.abs(+date)}\\s*(?:${separator})\\s*${Math.abs(+other)}${era}`, 'i').test(anchor),
  `请复核历史区间或备选年份：${qid} ${period}`)
  const start = checkedYear(qid, date, event, anchor, qualifier)
  return alternative ? { ...start, alternativeDate: other } : { ...start, endDate: other }
}

export function matchesRomanceDate(lang, d, anchor, monthOnly) {
  const format = monthOnly ? { year: 'numeric', month: 'long' } : { dateStyle: 'long' }
  const local = d.toLocaleDateString(lang, { ...format, timeZone: 'UTC' }).replace(/^1º /, '1 ')
  return new RegExp(`\\b${local}\\b`, 'i').test(anchor)
}

// 机构年表有的只到年或月。校验所写精度，不给没有月日的事件补上元旦。
function hasDate(date, anchor, text, { updated, lang }, article) {
  const [year, month, day] = date.split('-').map(Number)
  if (!year) return false
  if (!/^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(date)) return false
  const d = new Date(`${date.length === 7 ? date + '-01' : date}T00:00:00Z`)
  if (!Number.isFinite(d.getTime()) || !d.toISOString().startsWith(date)) return false
  const monthName = d.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })
  const chinese = `(?<!\\d)${year}年0?${month}月`
  if (date.length === 7) {
    if (lang === 'es' || lang === 'pt') return matchesRomanceDate(lang, d, anchor, true)
    return new RegExp(`${chinese}|\\b${monthName} ${year}\\b`).test(anchor)
  }
  if (new RegExp(`${chinese}0?${day}日`).test(anchor)) return true
  // 《湿地公约》名录使用日-月-年；只在指定日期栏识别这种数字顺序。
  if (anchor.endsWith(`Designation date: ${date.split('-').reverse().join('-')}`)) return true
  const normalized = anchor.replace(/(\d)(?:th|st|nd|rd)\b/g, '$1')
    .replace(', the feast of St. Mark,', ',')
    .replace(/(\b[A-Z][a-z]+ \d{1,2}) (\d{4})\b/g, '$1, $2')
  if (lang === 'pt' || lang === 'es') return matchesRomanceDate(lang, d, normalized, false)
  const printed = ['en-GB', 'en-US'].map((locale) => d.toLocaleDateString(locale, { dateStyle: 'long', timeZone: 'UTC' }))
  if (printed.some((part) => new RegExp(`\\b${part}\\b`).test(normalized))) return true
  // 美国国家公园管理局的年表以“1919: … on February 26”记日。
  if (anchor.startsWith(`${year}: `) && anchor.endsWith(` on ${monthName} ${day}`)) return true
  // 报道中的“17日起”须同时有当月的报道日期和同一事件的全文日期。
  return updated?.slice(0, 7) === date.slice(0, 7) && text.includes(updated) &&
    new RegExp(`(?<!\\d)${day}日起`).test(anchor) && (article.text.includes(`${year}年${month}月${day}日`) || printed.some((part) => article.text.includes(part)))
}

export function sortedMilestones(qid, milestones) {
  assert(milestones.length && new Set(milestones.map((e) => e.date)).size === milestones.length, `历史节点为空或日期重复：${qid}`)
  const year = (date) => Number(date.match(/^-?\d{4}/)[0])
  return milestones.sort((a, b) => year(a.date) - year(b.date) || a.date.localeCompare(b.date))
}

// 发布阶段只读缓存。原网页及原文锚点不进入网站数据包。
export async function checkedOfficialHistory(qid, article) {
  const milestones = []
  const milestoneRefs = []
  for (const { events, ...ref } of officialHistory[qid]) {
    const path = cachePath(ref.url, request)
    const html = await readFile(path, 'utf8')
    // 故宫院史的静态栏目简介包含完整建院日期，年表本身由脚本加载。
    const description = html.match(/<meta name="ColumnDescription"\s+content="([^"]+)"/i)?.[1] ?? ''
    const body = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
    const text = `${description} ${body}`.replace(/\s+/g, ' ')
    const { mtime } = await stat(path)
    const accessed = mtime.toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
    milestoneRefs.push({ ...ref, accessed })
    for (const [date, event, anchor, qualifier] of events) {
      assert(event && text.includes(anchor), `请复核机构原文：${qid} ${date} ${ref.url}`)
      // 史料只给出朝代或在位区间时保留两个端点，不将其首年当作开工日期。
      if (date.includes('..') || date.includes('|')) {
        milestones.push(checkedPeriod(qid, date, event, anchor, qualifier))
        continue
      }
      if (/^-?\d{4}$/.test(date)) {
        milestones.push(checkedYear(qid, date, event, anchor, qualifier))
        continue
      }
      assert(!qualifier && hasDate(date, anchor, text, ref, article),
        `请复核机构原文：${qid} ${date} ${ref.url}`)
      milestones.push({ date, event })
    }
  }
  return { milestones: sortedMilestones(qid, milestones), milestoneRefs }
}
