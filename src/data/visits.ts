// 场馆官网 / 管理部门公告的人工核对记录。票价保留当地币种、适用对象和范围。
// 每批次单独记录查阅日。限期政策写明适用期，过期后不再进页面和问答。
import type { Visit } from './types'

// 到期按场馆当地日期判断。限期字段覆盖常规值，到期后回到常规值或隐藏。
type Period = Partial<Omit<Visit, 'checked' | 'address'>> & { from?: string; until: string; timeZone: string }
// 仅用于明确设有寄存柜的场所；柜台代存或“没有寄存柜”等说明不计入。
const withLockers = (text: string, options?: Pick<NonNullable<Visit['luggage']>, 'free' | 'suitcase'>): Visit['luggage'] =>
  ({ storage: true, lockers: true, text, ...options })
type RecordOfVisit = Visit & { temporary?: Period | Period[] }
const checked = '2026-12-13'
const beijingParks: Visit['refs'][number] = ['北京市园林绿化局', '北京市公园名录（2026 年度）· 园址（PDF，第 1 页）', 'https://yllhj.beijing.gov.cn/zwgk/2024nzcwj/2024nqtwj/202610/P020261020575226021358.pdf']
const southRimAccess = '去南缘可从亚利桑那州威廉姆斯（Williams）沿 64 号公路向北行驶约 60 英里，也可在镇上搭乘大峡谷铁路列车。请确认导航目的地为 South Rim。'
const eiffelHours = '开放时间随日期变化。天气恶劣或客流量大时，塔顶可能限制进入。'
const britishMuseumHours = '每日 10:00–17:00，周五通常延长至 20:30。闭馆前 15 分钟停止入场。12 月 24–26 日闭馆。'
const eiffelFares = '2027 年 1 月 11 日起，二层楼梯票 15.20 欧元，二层电梯票 24.10 欧元，全程电梯登顶票 37.70 欧元。'
  + '以上为 25 岁起的成人价。12–24 岁、4–11 岁分档优惠，未满 4 岁免费，也需领票。'
const sydneyFares = '2027 年 4 月 1 日起，英语建筑导览预订价与当日价分别为：成人 52、57 澳元，5–15 岁儿童 32、37 澳元，优惠票 42、47 澳元。'
const sydneyDiscount = '未满 5 岁免费，15 岁及以下须有人陪同。年满 16 岁的全日制学生可购优惠票。演出票另计。'
const vanGoghWinter = '2027 年 1 月 1 日 11:00–18:00，1 月 2–10 日及 2 月 13–28 日 09:00–18:00，1 月 11 日至 2 月 12 日 09:00–17:00。周五延至 21:00，元旦及 2 月 26 日除外。'
const jiuzhaiBooking = '最早可提前 14 天通过“九寨沟旅游官方平台”微信小程序实名预约，按预约时段入园。免票、优惠票也须预约。'
const huangshanFee = '门票不含景区交通、索道和地轨。由监护人陪同的 6 周岁及以下或身高不超过 1.2 米的儿童凭有效证件免门票。超过 6 周岁至 18 周岁的未成年人、全日制本科及以下学生、60–64 周岁游客可凭相应证件原件享半价。65 周岁起凭有效身份证原件免门票。全票价格请按出行日期查询。'
const agoHours = '周二、周四 10:30–17:00，周三、周五 10:30–21:00，周末 10:30–17:30，通常周一闭馆。'
const gardensHours = '户外花园通常每日 05:00 至次日 02:00 开放，滨海东花园全天开放。花穹、云雾林与空中走道分别安排开放和维护日期。'
const belvedereHours = '上美景宫每日 09:00–18:00，下美景宫每日 10:00–18:00。美景宫 21 周二至周日 11:00–18:00，周四延长至 21:00，周一逢节假日开放。'
const shanghaiEastEntry = '东馆散客免预约，带有效身份证件原件从地下一层东门入馆。未满 12 周岁须有成人全程陪同。探索宫和数字馆需在“上海博物馆参观预约”小程序里选东馆的“专项预约”。20 人及以上团体须提前 7 天电话预约。'
const shanghaiEastFees = '东馆基本陈列免费，收费特展另购票。常设展重点展品可用“上海博物馆”微信公众号免费听语音导览，也可免押金租导览机，中文每套 20 元、外文 40 元。中英文人工讲解每人每次 150 元起。'
const kiyomizuHours = '通常 06:00–18:00，7–8 月延长至 18:30。春、夏、秋的夜间特别参拜仅在寺方公布的日期举行，21:00 停止受理。御朱印约 08:00 起受理。'
const tokyoMuseumHours = '通常 09:30–17:00，周五、周六及次日为法定假日的周日延长至 20:00。闭馆前 30 分钟停止入馆。周一闭馆，逢节假日改为次日闭馆。'
const machuBooking = '在秘鲁文化部 Tu Boleto 平台实名选择日期、线路和时段。看全景可选 1 号线，经典游选 2 号线，登华纳比丘山选 3-A。部分支线仅旺季开放。门票不能改期或更换持票人，入场时请带购票所用的有效证件原件。'
const machuCounter = '按现行现场售票办法，山下热水镇（Machupicchu Pueblo）文化中心每天 06:00–22:00 按排队顺序出售次日入场票，须本人购买，售完即止。每天最多 1,000 张，计入每日总名额，可在 Tu Boleto 查余票。'
const machuCapacity = '2027 年 1 月 1–3 日、3 月 25–28 日、6 月 19 日至 11 月 2 日、12 月 29–31 日的每日总上限为 5,600 人，其余日期为 4,500 人。各线路另有名额限制。'
const machuFares = '遗址通用票价（普通外国游客）：经典线路 2-A、2-B 成人 152 秘鲁索尔，符合条件的高校学生 77 索尔，3–17 岁 70 索尔，未满 3 岁免费。年龄按参观当天计算，未成年人须由成人陪同。登山线路 1-A、3-A 成人 200 索尔，高校学生 125 索尔。境外高校本科阶段或同等层次的学生，请带有本人信息、照片和有效期的学生证原件。'
const machuPromo = machuFares + '秘鲁公民、在秘鲁居住的外国人及安第斯共同体成员国公民另享优惠：经典线路成人 64 索尔，以上两条登山线路成人 112 索尔。'
const cuscoTariff: Visit['refs'][number] = ['库斯科旅游通票管理机构', '外国游客通票 · 线路、票价与有效期', 'https://cosituc.gob.pe/tarifario-2/']
const gettyNotice: Visit['refs'][number] = ['盖蒂中心', '展厅施工、2027 年闭馆改造与计划重开时间', 'https://www.getty.edu/about/building-gettys-future/']
const gettyCenter: Visit['refs'][number] = ['盖蒂中心', '参观预约与交通', 'https://www.getty.edu/visit/center/']
const gettyBags: Visit['refs'][number] = ['盖蒂中心', '中心馆区 · 行李尺寸与寄存地点', 'https://www.getty.edu/visit/center/faqs']
const gettyAccess: Visit['refs'][number] = ['盖蒂博物馆', '中心和别墅馆区 · 无障碍通行与免费轮椅借用点', 'https://www.getty.edu/accessibility']
const villaWheelchairs = '盖蒂别墅可在入口亭或中庭寄存处免费借用轮椅，先到先得。'
const gettyGroups: Visit['refs'][number] = ['盖蒂中心', '中心馆区 · 15 人起的团体预约和 2027 年暂停安排', 'https://www.getty.edu/visit/center/group-visits/']
const villaGroups = '盖蒂别墅接待 15 人及以上的预约团体，团体预约成功后无需再领个人票。'
const gettyBagRule = '小包和背包进入展厅后须放在身前或身侧。超过 11 × 17 × 8 英寸的包袋须寄存，背负式婴儿背架也须寄存。'
const gettyClosure = '盖蒂中心从 2027 年 3 月 15 日起闭馆改造，计划于 2028 年春季重新开放。盖蒂别墅不受影响。'
const villaHours = '盖蒂别墅 10:00–17:00，周二闭馆。'
const villaAccess = '去盖蒂别墅可乘 134 路公交到 Pacific Coast Highway 与 Coastline Drive 路口。别墅只接受乘公交抵达的游客步行入场。'
const gettyHolidays = '元旦、美国独立日、感恩节和圣诞节闭馆，圣诞前夜和 12 月 31 日提前闭馆。'
// 两个条目共用中心的闭馆计划。重开日期未定，不能自动恢复原来的参观和预约时间。
function gettySchedule(includeVilla: boolean): Period[] {
  const timeZone = 'America/Los_Angeles'
  return [
    {
      until: '2027-03-14', timeZone,
      ...(!includeVilla && { refs: [
        gettyCenter, gettyNotice, gettyBags, gettyAccess, gettyGroups,
        ['盖蒂中心', '公交站点、车辆入口和停车', 'https://www.getty.edu/visit/center/parking-and-transportation/'],
      ] }),
      hours: '盖蒂中心周二至周五及周日 10:00–18:30，周六 10:00–21:00，周一闭馆。北馆、南馆和东馆广场层展厅正在整修，暂停开放。'
        + (includeVilla ? villaHours + '两馆均在' : '') + gettyHolidays + gettyClosure,
      fee: includeVilla ? '盖蒂中心和盖蒂别墅均免入馆费。' : '参观免费，停车另收费。',
      access: '去盖蒂中心可乘洛杉矶 Metro 761 路公交到 Getty Center Drive 与 Sepulveda Boulevard 路口。' + (includeVilla ? villaAccess : ''),
      mobility: { wheelchair: 'free', text: '盖蒂中心可在停车楼上方的电车下站或博物馆入口大厅的寄存处免费借用轮椅，先到先得。使用轮椅请从电车两端的车厢上车。' + (includeVilla ? villaWheelchairs : '') },
      luggage: { storage: true, text: gettyBagRule + '盖蒂中心的寄存处在博物馆入口大厅。' + (includeVilla ? '盖蒂别墅的寄存处在中庭。' : '') },
      booking: (includeVilla ? '两个馆区均需分时预约，预约时请选好馆区。' : '需提前预约免费分时入场券，注意选择 Getty Center 馆区。')
        + '盖蒂中心 15 人及以上可通过团体表单预约，2027 年全年不接受团体预约，3 月 15 日起闭馆改造。' + (includeVilla ? villaGroups : ''),
    },
    {
      from: '2027-03-15', until: '2027-12-31', timeZone,
      ...(!includeVilla && { closed: true as const }),
      hours: gettyClosure + (includeVilla ? villaHours + gettyHolidays : ''),
      access: includeVilla ? villaAccess : '盖蒂中心闭馆改造期间暂停接待访客。盖蒂别墅位于另一处馆区。',
    },
  ]
}
const stanleyHours = '公园通常每日 06:00–22:00 开放，洗手间从黎明开放至黄昏。'
const corcovadoBooking = '按日期和上山班次购票，至少提前 40 分钟到售票处办理乘车手续，出示购票所用银行卡和持卡人身份证件。'
const torontoMuseumHours = '通常周二至周日 10:00–17:30，每月第三个周二延长至 20:30。周一通常闭馆，节假日请查当月日历。'
const skytreeHours = '观景台散客在关闭前 1 小时停止入场。开闭时间按日期变化，团体另有时段。'
const belemPrices: Visit['refs'][number] = ['热罗尼莫斯修道院与贝伦塔管理处', '两处古迹各自的票价、半价与免费条件', 'https://mosteirojeronimos.torrebelem.gov.pt/pt/visitar']
const belemRules: Visit['refs'][number] = ['热罗尼莫斯修道院与贝伦塔管理处', '分时入场、售票地点、行李和儿童陪同规定', 'https://mosteirojeronimos.torrebelem.gov.pt/en/regulamento-interno']
const belemLuggage = { text: '行李箱、拉杆包、大背包和其他大件物品都不能带入。' }
const tseHours = '自助参观时段为工作日 09:00–16:30，16:00 最后入场。周末、公共假日和年末年初休息。活动日可能临时调整。'
const bridgeTowerHours = '查理大桥老城一端的桥塔每日开放，1–3 月及 10–11 月 10:00–18:00，4–5 月 10:00–19:00，6–9 月 09:00–20:30，12 月 10:00–19:30。仅指登塔时段。'
const pragueCastleHours = '城堡区域通常 06:00–22:00，旧皇宫、黄金巷等历史建筑 09:00–17:00。圣维特大教堂周日中午才对游客开放，礼拜和节日可能调整。大教堂南塔 10:00 起开放，4–10 月 18:00 关闭，11 月至次年 3 月 17:00 关闭，提前半小时停止入场。'
const shanghaiFares: Visit['refs'][number] = ['上海市人民政府', '上海旅游日 · 各观景台的常规票价与活动价', 'https://english.shanghai.gov.cn/en-FestivalsCelebrations/20260515/ee03e0a7bc6e4d87acc0a1cbe5d8ca49.html', '2026-05-15']
const shanghaiTicketing: Visit['refs'][number] = ['上海市人民政府', '文旅场所实名购票与实名预约名单', 'https://www.shanghai.gov.cn/nw4411/20240611/7d585934fa1e44f39a358ee54bfdfe76.html', '2024-06-11']
const shanghaiEntry = (venue: string) => `上海市 2024 年 6 月公布的名单将${venue}列为实名购票场所。是否还需选择入场时段，请核对所购票种的最新要求。`
const shanghaiLuggage: Visit['refs'][number] = ['上海市人民政府', '上海文旅场所行李寄存服务名单', 'https://japanese.shanghai.gov.cn/ja-EditorsPick-travelinshanghai/20260710/dfcc4b83e9ef4046935bb0c187388c5e.html', '2026-07-10']
const marrakechWalk: Visit['refs'][number] = ['马拉喀什地区旅游局', '步行路线 · 从杰马夫纳广场经巴迪王宫到梅纳拉花园', 'https://visitmarrakech.com/fr/road-trips/decouvrez-litineraire-de-leau-a-marrakech-de-la-place-jamaa-elfna-jusquaux-jardins-menara']
const seoulGuide: Visit['refs'][number] = ['首尔特别市政府', '首尔旅游指南 · 王宫开放日与参观票（PDF）', 'https://english.seoul.go.kr/wp-content/uploads/2025/01/2025-Tourist-guidebookENG.pdf']
const hanbok: Visit['refs'][number] = ['韩国国家遗产厅宫陵遗址本部', '韩服免费入场指南', 'https://royal.khs.go.kr/CHN/contents/H701000000.do']
const nepalFees: Visit['refs'][number] = ['尼泊尔旅游局', '加德满都谷地 · 按游客类别列出的古迹票价', 'https://ntb.gov.np/en/plan-your-trip/before-you-come/heritage-site-entry-fees']
const hanoiVisit: Visit['refs'][number] = ['越南国家电视台 · 越南国家对外信息平台', '胡志明纪念堂恢复开放、冬季时段与相邻参观区', 'https://www.vietnam.vn/en/lang-bac-mo-cua-tro-lai', '2026-11-03']
const agraFees: Visit['refs'][number] = ['北方邦旅游局', '阿格拉各古迹普通、周五及参观泰姬陵后票价', 'https://www.tajmahal.gov.in/ticketing.aspx']
const delhiFee = '常规单馆票：不适用南亚区域合作联盟或环孟加拉湾多领域经济技术合作倡议成员国优惠的外国游客，网上购票 550 印度卢比，现场现金购票 600 印度卢比。未满 15 岁免费。'
const delhiPass: Period = {
  from: '2026-12-04', until: '2027-03-21', timeZone: 'Asia/Kolkata',
  fee: '2026 年 12 月 4 日至 2027 年 3 月 21 日，德里红堡、胡马雍陵等 11 处古迹停售单馆票，共用印度双年展通票。1 日票 100 印度卢比、3 日票 200 印度卢比、7 日票 400 印度卢比，全季普通票 3,000 印度卢比。',
  booking: '双年展期间须持 India Biennale Pass 入场，可在双年展官网、授权售票点或场馆售票处购买。按现行公告，2027 年 3 月 22 日起恢复单馆售票。',
}
const delhiPassNotice: Visit['refs'][number] = ['印度考古局', '德里 11 处古迹暂停单独售票和双年展通票安排（PDF）', 'https://asi.nic.in/admin/whatsnew/download/1172', '2026-12-02']
const jordanHours: Visit['refs'][number] = ['约旦通票官网', '各遗址冬夏季、春季和斋月开放时段', 'https://www.jordanpass.jo/Contents/Opening_Hours.aspx']
const royalCalendar: Visit['refs'][number] = ['王室收藏信托', '白金汉宫与霍利鲁德宫 · 分季开放时间、最后入场及闭馆日（PDF）', 'https://media.rct.uk/sites/default/files/2026-12/08-12-2026%20Opening%20times%20and%20closure%20list.pdf', '2026-12-08']
const stGilesHours = '周一至周三、周五 10:00–18:00，周四 10:00 开放，结束时间请查当日安排。周六 09:00–17:00，首小时为安静时段。周日 13:00–17:00。闭馆前 1 小时停止入场。'
const uffiziAccess: Visit['refs'][number] = ['乌菲兹美术馆群', '乌菲兹与彼提宫 · 无障碍入口、免费轮椅、婴儿车、哺乳室与换尿片设施', 'https://www.uffizi.it/en/notices/uffizi-galleries-accessibility-information']
const uffiziLoan = '免费借轮椅和助行器，无需预约或押金，数量有限。须留下有效证件，参观后在原处归还。常规大小的婴儿车可以推入馆内，衣帽间不代存。'
const vaticanAudio = '普通语音导览机和 Musei Vaticani Official 手机语音导览各 8 欧元，均有中文。手机导览须扫描门票激活。家庭语音导览租金 5 欧元，含插图地图，有英语等七种语言，不含中文。'
const buckinghamSummer = '2027 年夏季国事厅标准票，提前购票和当天购买分别为：成人 35、39 英镑，18–24 岁 23、26 英镑，5–17 岁及残障人士 17.50、19.50 英镑。未满 5 岁及无障碍陪同人员免费。'
const holyroodFees = '2027 年标准票提前购买和当日购买分别为：成人 23、27 英镑，5–17 岁及残障人士 11.50、13.50 英镑。未满 5 岁及无障碍陪同人员免费。'
const templeHours = '岚山的天龙寺通常 08:30–17:00，16:50 停止入场。法堂《云龙图》通常仅周末、节假日及特别展期开放，09:00–16:30，16:20 停止入场。法事期间可能暂停参观。'
const saganoHours = '观光小火车按运营日历发车。当日票窗口通常在嵯峨站 08:35、岚山站 08:50、龟冈站 09:10 左右开售。'
const tunisGuide: Visit['refs'][number] = ['突尼斯国家旅游局', '突尼斯市区步行指南 · 老城、新城和湖畔街区', 'https://www.discovertunisia.com/en/discover/around-tunis']
const bangkokPalace: RecordOfVisit = {
  checked,
  address: '大皇宫：Na Phra Lan Road, Phranakorn, Bangkok 10200',
  hours: '曼谷大皇宫通常每天 08:30–15:30 开放。玉佛寺位于宫内，礼仪活动时可能调整开放范围。',
  fee: '外国游客 500 泰铢，含大皇宫、玉佛寺和诗丽吉王后纺织博物馆。泰国公民免费。',
  access: '乘 BTS 到 Saphan Taksin 站，从 2 号口去桥下的 Sathorn 码头，换乘橙旗快船到 Tha Chang（N9）码头。',
  booking: '可在大皇宫入口购票，也可从王室事务局官网提前购票。玉佛寺包含在同一张票内。',
  refs: [
    ['泰国王室事务局', '参观大皇宫和玉佛寺', 'https://www.royalgrandpalace.th/en/visit/practical-information'],
    ['泰国王室事务局', '大皇宫地址与地图', 'https://www.royalgrandpalace.th/en/contact'],
  ],
}
const bangkokTemples: Visit['refs'][number] = ['泰国国家旅游局', '曼谷五座寺院 · 位置和参观着装', 'https://www.tourismthailand.org/Articles/top-5-must-visit-temples-in-bangkok-once-in-a-lifetime', '2021-08-31']
const templeDress = '入寺请穿有袖上衣，避免穿短裤、短裙、紧身或透视服装。'
const dogesGuide: Visit['refs'][number] = ['威尼斯市立博物馆基金会', '总督宫 · 时段、联票、入口、行李寄存与水上巴士', 'https://palazzoducale.visitmuve.it/en/visitor-information/']
const dogesHours = '总督宫 4–10 月 09:00–19:00，11 月至次年 3 月 09:00–18:00。闭馆前 1 小时停止入场，提前 30 分钟开始清场。'
const dogesVisit = {
  checked,
  luggage: { storage: true, free: 'storage', suitcase: false, text: '参观总督宫不能带行李箱、拉杆包或长宽高合计超过 1 米的大包，须提前另找地方寄存。中型包、背包和雨伞须在馆内免费寄存。' },
  hours: dogesHours,
  temporary: {
    until: '2027-01-02', timeZone: 'Europe/Rome',
    hours: dogesHours + '2026 年 12 月 25 日、2027 年 1 月 1 日改为 10:00 开馆；12 月 26 日、1 月 2 日延长至 21:00，20:00 最后入场。',
  },
  address: '总督宫公众入口：Porta del Frumento, Piazzetta San Marco, Venezia',
  access: '从罗马广场或圣卢西亚火车站出发，可乘 1 号水上巴士至 Vallaresso 或 San Zaccaria 站，也可乘 2 号线至 Giardinetti 站。',
  fee: '圣马可广场博物馆联票标准价 35 欧元，至少提前 30 天网购为 30 欧元。6–14 岁、15–25 岁学生和超过 65 岁的游客可购 15 欧元优惠票；0–5 岁免费。包括总督宫、科雷尔博物馆、国家考古博物馆和马尔恰纳图书馆历史厅室。',
  refs: [dogesGuide],
} satisfies RecordOfVisit
const angkorPass = {
  checked,
  fee: '吴哥遗址通票：1 日票 37 美元；3 日票 62 美元，7 天内使用；7 日票 72 美元，30 天内使用。各遗址的开放时段不同。',
  booking: '在 Angkor Enterprise 选择 Angkor Temples Park 通票。行程跨多天时，注意区分可游览天数和有效期。',
  refs: [['Angkor Enterprise', '遗址通票与有效期', 'https://www.angkorenterprise.gov.kh/en/available-tickets']],
} satisfies Visit
function angkorSite(name: string, page: string, hours = '07:30–17:30。', rules = '', duration?: string): Visit {
  return {
    ...angkorPass, hours, duration, booking: angkorPass.booking + rules,
    refs: [
      ...angkorPass.refs,
      ['吴哥古迹保护与管理机构（APSARA）', `${name} · 参观时段${duration ? '、游览时长' : ''}和游览提示`, `https://apsaraauthority.gov.kh/2021/${page}/`],
    ],
  }
}
const egyptDiscount = '未满 6 岁免费。学生票须持有效证件且年龄不超过 24 岁。'
const egyptBooking = '可在 EgyMonuments 官网、Experience Egypt 应用或现场购票。请选准日期，付款后不可取消或退款，参观期间请保留门票。'
const egyptFAQ: Visit['refs'][number] = ['埃及旅游与文物部', 'EgyMonuments · 购票渠道与退改规则', 'https://egymonuments.com/fAQ']
const luxorGuide: Visit['refs'][number] = ['埃及旅游局', '卢克索旅行指南 · 两岸交通与门农巨像（PDF，第 8、24 页）', 'https://www.experienceegypt.eg/files/Luxor-Eng.pdf']
const havanaCity: Visit['refs'][number] = ['古巴旅游部', '哈瓦那旧城 · 广场和城堡位置', 'https://www.cuba.travel/destinos/lahabana/quehacer/ciudad']
const havanaMuseums: Visit['refs'][number] = ['古巴旅游部', '哈瓦那文化地图 · 博物馆地址', 'https://www.cuba.travel/destinos/lahabana/quehacer/cultura']
const santoriniSailing: Visit['refs'][number] = ['希腊国家旅游局', '圣托里尼火山口巡游 · 出发港与登岛路线', 'https://www.visitgreece.gr/en/routes/santorini-sunset-overlooking-the-caldera']
const westBankHours = '每天 06:00 开放。夏季 17:00 最后入场，冬季及斋月 16:00 最后入场。'
const gizaPlateau: RecordOfVisit = {
  checked,
  hours: '吉萨高原遗址区通常 07:00–17:00 开放，16:00 最后入场。斋月 08:00 开放，15:30 最后入场。单座金字塔内部的开放安排另查。',
  fee: '吉萨高原遗址区入园票：外国游客成人 700 埃及镑、学生 350 埃及镑。' + egyptDiscount + '进入胡夫、卡夫拉或孟卡拉金字塔内部需另购票。',
  booking: egyptBooking,
  refs: [
    ['埃及旅游与文物部', '吉萨高原 · 开放时间与入园票范围', 'https://egymonuments.gov.eg/archaeological-sites/giza-plateau/'],
    ['埃及旅游与文物部', '吉萨高原 · 最后入场时间、斋月与优惠条件', 'https://egymonuments.com/en/locations/details/Pyramids'],
    egyptFAQ,
  ],
}
const colosseumBags: Visit['luggage'] = { storage: false, text: '斗兽场考古公园内没有衣帽间或行李寄存处，随身行李不得超过 30 × 40 × 15 厘米。伞面宽度超过 1 米的雨伞不能带入，园内禁止使用自拍杆。' }
const colosseumRefs: Visit['refs'] = [
  ['斗兽场考古公园', '开放日历与预约规则', 'https://colosseo.it/en/opening-times-and-tickets/'],
  ['斗兽场考古公园', '普通联票适用范围与停留时长', 'https://colosseo.it/en/tickets/colosseum-roman-forum-palatine/'],
  ['斗兽场考古公园', '斗兽场、古罗马广场与帕拉蒂尼山 · 无障碍路线、电梯和轮椅借用点', 'https://colosseo.it/en/visit/the-park-for-all-services/'],
  ['斗兽场考古公园', '游客规则 · 证件、分票种到场时间、迟到和行李限制（PDF，第 7 条及参观守则）', 'https://colosseo.it/sito/wp-content/uploads/2026/10/Regolamento-Visitatori-Parco-archeologico-del-Colosseo-approvato-dal-CDA-aggiornato-al-8-ottobre-2026.pdf', '2026-10-08'],
]
const acropolis: RecordOfVisit = {
  checked,
  luggage: { text: '雅典卫城遗址区不允许携带大件行李。' },
  mobility: { text: '卫城北侧设有无障碍电梯，距遗址出口约 300 米。行动不便的游客，以及独自带两名或以上婴儿的家长可乘电梯到厄瑞克忒翁神庙北侧的平台，再往山门或两座神庙之间的步道走。坐轮椅游览南北坡时，管理方建议有人陪同。' },
  hours: '雅典卫城通常 08:00 开放，4–8 月 20:00 关闭，9 月上、下半月分别在 19:30、19:00 关闭，10 月上、下半月分别在 18:30、18:00 关闭，11 月至次年 3 月 17:00 关闭。闭园前 20 分钟停止入场，节假日另查。',
  fee: '雅典卫城遗址区全价票 30 欧元，优惠票 15 欧元。帕特农神庙、厄瑞克忒翁神庙和胜利女神神庙同属此遗址区，无需按神庙分别购票。',
  booking: '购票时需选日期和入场时段，限当次入园。使用优惠票或免费票需出示相应证件。',
  access: '地铁 2 号线 Acropolis 站下车，步行约 12 分钟到卫城。也可乘 230 路公交到 Acropolis 站。',
  refs: [
    ['希腊文化遗产管理机构', '雅典卫城 · 遗址范围、交通、开放时间、票价与无障碍电梯', 'https://www.hh.gr/en/destinations/acropolis-of-athens/'],
    ['希腊文化遗产官方票务平台', '雅典卫城 · 分时票使用条件与行李限制', 'https://tickets.hh.gr/en/venues/acropolis-of-athens-tickets'],
  ],
}
// 限于整个遗址区的资料。询问通票时不套用其中一座寺庙的开放时间。
export const areaVisits: Record<'angkor' | 'acropolis', Visit> = { angkor: angkorPass, acropolis }
type AreaTopics = Record<'fee' | 'hours' | 'booking' | 'luggage' | 'mobility' | 'transport' | 'duration', boolean>
export function areaGuide(area: keyof typeof areaVisits, topics?: AreaTopics) {
  const title = area === 'angkor' ? '吴哥考古公园' : '雅典卫城'
  const { checked, fee, hours, booking, luggage, mobility, access, duration, refs } = areaVisits[area]
  const fields: [keyof AreaTopics, string | undefined, string][] = [
    ['fee', fee, '票价'], ['hours', hours, '统一的开放时间'], ['duration', duration, '统一的游览时长'],
    ['booking', booking, '预约规定'], ['luggage', luggage?.text, '行李携带或寄存规定'], ['mobility', mobility?.text, '无障碍与亲子信息'], ['transport', access, '到达路线'],
  ]
  const focused = topics && fields.some(([key]) => topics[key])
  const lines = fields.flatMap(([key, line, label]) => {
    if (!focused) return line ? [line] : []
    if (!topics[key]) return []
    if (key === 'hours' && area === 'angkor') return ['吴哥各遗址开放时间不同，请分别查看各处的参观指南。']
    return [line ?? `本站尚未收录${title}的${label}。`]
  })
  const ordered = topics?.luggage ? [...refs].sort((a, b) => Number(b[1].includes('行李')) - Number(a[1].includes('行李'))) : refs
  return { title, lines, checked, refs: ordered }
}
const corcovadoTrain: RecordOfVisit = {
  checked,
  address: '驼背山小火车上车站：Rua Cosme Velho, 513, Rio de Janeiro - RJ',
  access: '在地铁 Largo do Machado 站下车，换乘开往 Cosme Velho 的 583 或 422 路公交。在 São Judas Tadeu 教堂对面下车，转乘小火车上山。',
  hours: '驼背山小火车通常每日 08:00–18:00 运营，约每 20 分钟一班。加班车和天气引起的调整请查当天时刻表。',
  fee: '小火车票含往返车程和山顶基督像入场。成人 139 巴西雷亚尔，7–11 岁儿童凭证 112 雷亚尔，6 岁及以下儿童凭证坐在监护人腿上可免费乘车。长者票和学生票仅限符合条件的巴西公民，学生须出示 CIE 学生证。',
  booking: corcovadoBooking,
  temporary: {
    from: '2026-08-03', until: '2027-05-31', timeZone: 'America/Sao_Paulo',
    booking: corcovadoBooking + '山顶扶梯更换工程预计持续至 2027 年 5 月底。乘电梯到二层后还要走 80 级石阶。',
    mobility: { text: '扶梯施工期间，行动不便者可在二层游客中心申请爬楼设备。雨天或地面湿滑时停用。' },
  },
  refs: [
    ['驼背山铁路', '小火车时刻、票价、优惠资格和乘车手续', 'https://www.tremdocorcovado.rio/institucional/informacoes-uteis', '2026-11-16'],
    ['驼背山铁路', '出发站地址、地铁和公交换乘', 'https://www.tremdocorcovado.rio/institucional/como-chegar', '2026-07-10'],
    ['驼背山铁路', '扶梯施工期间的参观路线和无障碍协助', 'https://www.tremdocorcovado.rio/reformas'],
  ],
}

const visits: Record<string, RecordOfVisit> = {
  Q212610: {
    checked,
    address: '北京市怀柔区渤海镇慕田峪村',
    hours: '3 月 16 日至 11 月 15 日，工作日 07:30–18:00，周末至 18:30；其余日期 08:00–17:30。闭园前 1 小时停止售票、半小时停止检票。',
    duration: '景区一日游指南中的长线徒步需 4 小时以上：从北检票口登上 10 号敌台，先走到 20 号，再沿城墙走到 1 号，折回 6 号后从南登城步道下山。想少走路，可乘缆车到 14 号敌台，走到 16 号再原路返回。',
    booking: '最早可提前 30 天实名预约，每个证件每天限购 1 张。凭预订证件原件入园，外籍游客可用护照。未检票的门票可在预约日 24:00 前通过购票平台申请退款或改签。预订缆车走北检票口，预订索道或滑道走滑道检票口，票不通用。',
    luggage: { storage: true, free: 'storage', text: '综合服务区的游客服务中心提供免费包裹寄存。超长、超宽、超高或超重且可能损坏车厢的物品不能带上缆车。' },
    access: '从东直门交通枢纽乘 916 快车到怀柔北大街站，换乘 H23、H3 或 H71 路到慕田峪景区站。自驾可导航至慕田峪长城 P1 停车场。景区内有摆渡车接驳，北检票口可乘封闭式缆车上山。',
    mobility: { wheelchair: 'free', stroller: 'free', text: '游客服务中心可免费借轮椅和婴儿车。停车场到缆车入口有无障碍坡道。' },
    fee: '普通门票 40 元，优惠票 20 元。18 周岁及以下中国籍未成年人（含港澳台）在成人陪同下可免门票，须预约并携带有效证件。摆渡车、缆车另收费，往返参考价分别为 15 元、140 元。身高不超过 1.2 米的儿童可免费乘摆渡车和缆车。',
    refs: [
      ['慕田峪长城景区', '开放与检票时间', 'https://en.mutianyugreatwall.com/article/4DnYNPtz09s', '2023-07-21'],
      ['慕田峪长城景区', '游客须知 · 实名预约、改签、检票口、儿童免票与缆车携带限制', 'https://www.mutianyugreatwall.com/cnInformation'],
      ['慕田峪长城景区', '游客服务中心 · 包裹寄存、婴儿车与轮椅', 'https://en.mutianyugreatwall.com/article/4DnhqEdbIOy', '2026-06-18'],
      ['北京市人民政府', '慕田峪长城 · 景区地址与公交换乘', 'https://english.beijing.gov.cn/travellinginbeijing/attractions/202603/t20260325_4566115.html'],
      ['北京市人民政府', '慕田峪长城 · 门票', 'https://www.beijing.gov.cn/renwen/rwzyd/gdwh/mtycc/202108/t20210805_2457343.html'],
      ['北京市人民政府', '慕田峪长城赏红路线', 'https://www.beijing.gov.cn/fuwu/bmfw/bmzt/jqshj/qxdt/202610/t20261022_4914354.html', '2026-10-22'],
      ['慕田峪长城景区', '一日游攻略 · 徒步时长、摆渡车与缆车票价、护照预约（PDF）', 'https://en.mutianyugreatwall.com/pdf/one-day'],
    ],
  },
  Q10285: {
    checked,
    mobility: { wheelchair: 'available', changing: true, text: '按无障碍标识可游览第一层大部分区域，乘专用电梯可到第二层。第一层接待和安保办公室备有 3 辆轮椅可借。场内设有换尿片台。' },
    temporary: {
      from: '2026-10-25', until: '2027-02-28', timeZone: 'Europe/Rome',
      hours: '2026 年 10 月 25 日至 2027 年 2 月 28 日，斗兽场 08:30–16:30，15:30 最后入场。12 月 25 日、1 月 1 日关闭。古罗马广场与帕拉蒂尼山 09:00 开放。',
    },
    booking: '斗兽场须分时预约，提前 30 天开售。入场请同时出示门票和身份证件。普通联票和 Full Experience Arena 票请提前 15 分钟到达，最迟不得超过票面时间 15 分钟。地下区与竞技场联票须提前 30 分钟到，Only Arena 票和顶层票须提前 15 分钟到，后三种均不接受迟到。',
    luggage: colosseumBags,
    duration: '普通联票在斗兽场内限时 75 分钟，古罗马广场和帕拉蒂尼山的游览时间另算。',
    address: 'Piazza del Colosseo, Roma',
    access: '也可乘 3 路有轨电车，或 51、75、81、85、87、118 路公交车到达。普通联票的斗兽场入口靠近君士坦丁凯旋门。',
    fee: '斗兽场、古罗马广场与帕拉蒂尼山普通联票全价 18 欧元。竞技场地板、地下区等特殊路线另选票种。',
    refs: [...colosseumRefs, ['斗兽场考古公园', '斗兽场 · 地址、公交、换尿片台与场内设施', 'https://colosseo.it/en/area/the-colosseum/']],
  },
  Q9141: {
    checked,
    luggage: { storage: true, text: '日间可带水瓶，不能带食品、充电器或三脚架。园方建议避免携带大包。满月夜游须先在柜台寄存行李，不能携带手机、摄像机或备用电池。' },
    mobility: { wheelchair: 'available', text: '行动不便的游客可在泰姬陵内的印度考古局（ASI）办公室借用轮椅。东门和西门停车场有电动接驳车前往入口。' },
    hours: '周五不对普通游客开放。其余正常开放日从日出前 30 分钟至日落前 30 分钟。夜游只在满月当晚和前后各两晚安排，逢周五及斋月暂停，场次以夜游票为准。',
    duration: '满月夜游每场限 30 分钟，每批最多 50 人。这项时限只适用于夜游。',
    access: '东门和西门设售票处，南门只出不进。售票窗口从日出前 1 小时开放至日落前 45 分钟。东门停车场在 Shilpgram，西门在 Amrood ka Teela。从停车场到入口的电瓶车费已含在外籍游客门票内。',
    booking: '可通过印度考古局线上购票，进入主陵室须另选该项目，主陵室内禁止拍照。夜游单独购票，须携带身份证件，提前 30 分钟到东门附近的 Shilpgram 报到安检。',
    fee: '日间普通外籍游客 1,100 印度卢比；南亚区域合作联盟及环孟加拉湾多领域经济技术合作倡议成员国游客 540 卢比；印度本国及 OCI 持卡人 50 卢比。未满 15 岁免日间门票。进入主陵室另加 200 卢比。满月夜游成人票另计，外籍游客 750 卢比、印度游客 510 卢比。',
    refs: [
      ['泰姬陵官方网站', '日间参观时间、入口与票价', 'https://www.tajmahal.gov.in/visiting-hours.aspx'],
      ['泰姬陵官方网站', '满月夜游 · 开放日期、时长、票价与报到地点', 'https://www.tajmahal.gov.in/night-view.aspx'],
      ['印度考古局阿格拉分局', '夜游批次、入场规定、行李与收费', 'https://asiagracircle.in/visitor-information.html'],
      ['北方邦旅游局', '参观须知 · 轮椅、停车与电瓶车、行李限制和主陵室拍照规定', 'https://www.tajmahal.gov.in/dos-and-donts.aspx'],
    ],
  },
  Q676203: {
    checked,
    luggage: { text: '背包、手提包等不得超过 40 × 35 × 20 厘米。不能带食品、雨伞、遮阳伞、三脚架或自拍杆进入遗址。' },
    mobility: { text: '遗址内禁止使用婴儿车。带孩子参观时，未成年人须由成人陪同。' },
    fee: machuFares,
    hours: '遗址正门 06:00–15:00 每小时一档，按票面时段入场。自 2027 年 1 月 1 日起，1-A 马丘比丘山、3-A 华纳比丘山、3-C 大洞窟（仅旺季）须在 10:00 前通过各自的检查点，最迟 12:00 从山顶或洞窟折返。1-A 须在 14:00 前回到检查点。',
    duration: '经典线路 2-A、2-B 的官方路线图均标明最多停留 2 小时 30 分钟。自 2027 年 1 月 1 日起，1-A 马丘比丘山全程最多 6.5 小时，3-A 华纳比丘山最多 5.5 小时，均含遗址参观。',
    booking: machuBooking + machuCounter,
    temporary: [
      { from: '2026-01-01', until: '2026-12-08', timeZone: 'America/Lima', fee: machuPromo },
      {
        from: '2026-12-09', until: '2026-12-31', timeZone: 'America/Lima',
        booking: machuBooking + machuCounter + '2027 年遗址门票分批开售，均在秘鲁当地中午 12 点放票。2026 年 12 月 15、16、17 日分别开售次年 1、2、3 月票；18、19 日分别开售 4 月上、下半月票；21、22 日分别开售 5 月上、下半月票；23、24 日分别开售 6、7 月票；25 日开售 8–12 月票。2027 年 1 月 1 日起改为滚动预订，最早提前 365 天。' + machuCapacity,
      },
      {
        from: '2027-01-01', until: '2027-12-31', timeZone: 'America/Lima',
        booking: '实行滚动售票，最早可提前 365 天购票。' + machuCapacity + machuBooking + machuCounter,
      },
      {
        from: '2026-12-09', until: '2027-12-31', timeZone: 'America/Lima',
        fee: machuPromo + '上述优惠适用于 2026 和 2027 年。自 2027 年 1 月 1 日起，Tu Boleto 同时收取自然保护区入场费：外国成人另加 11 索尔，秘鲁籍成人另加 5 索尔。',
      },
    ],
    refs: [
      ['秘鲁文化部', '马丘比丘官方购票说明', 'https://www.machupicchu.gob.pe/online-tickets/?lang=en'],
      ['库斯科文化局', '热水镇现场购票 · 每日名额、次日入场与余票查询', 'https://www.machupicchu.gob.pe/compra-boletos-presencial/'],
      ['秘鲁文化部', '文化中心现场购票时间、流程与排队顺序', 'https://www.gob.pe/institucion/cultura/campa%C3%B1as/115193-nuevo-protocolo-para-compra-de-boletos-en-centro-cultural-machupicchu-pueblo'],
      ['库斯科文化局', '热水镇现场售票计入每日总名额的说明', 'https://www.culturacusco.gob.pe/noticia/imagen/comunicado-37/', '2025-07-10'],
      ['库斯科文化局', '遗址内行李尺寸、婴儿车和摄影器材限制', 'https://www.machupicchu.gob.pe/normas-de-conducta/'],
      ['秘鲁文化部', '2027 年门票分批开售日期与滚动预订规则', 'https://www.gob.pe/institucion/cultura/noticias/1485799-desde-el-15-de-diciembre-se-inicia-la-venta-de-boletos-de-ingreso-a-machupicchu-y-camino-inka-para-el-2027-segun-cronograma', '2026-12-09'],
      ['秘鲁文化部', '2027 年起滚动购票与分季每日人数上限 · 第 431-2026 号决议（PDF）', 'https://cdn.www.gob.pe/uploads/document/file/11084005/8904762-rm-431-2026-mc.pdf', '2026-12-03'],
      ['秘鲁文化部', '2027 年旺季具体日期与每日限额 · 第 408-2026 号决议（PDF）', 'https://cdn.www.gob.pe/uploads/document/file/10889121/8777990-rm-408-2026-mc.pdf', '2026-10-31'],
      ['秘鲁文化部', '外国游客通用票价 · 经典线路 2-A、2-B 与登山线路 1-A、3-A、学生证件及儿童陪同（第 451-2024 号决议附件一，PDF 第 10–13 页）', 'https://cdn.www.gob.pe/uploads/document/file/7433837/6333080-resolucion-ministerial-000451-2024-mc-anexo-tusne-2025.pdf?v=1735480838', '2024-12-27'],
      ['秘鲁文化部', '统一价目表生效日期及 2026 年修订范围（第 111-2026 号决议，PDF）', 'https://transparencia.cultura.gob.pe/sites/default/files/transparencia/2026/04/resoluciones-ministeriales/rm-111-2026-mc.pdf', '2026-04-16'],
      ['秘鲁文化部', '2027 年起合并收取的自然保护区入场费', 'https://www.gob.pe/institucion/cultura/noticias/1484150-ministerio-de-cultura-y-sernanp-unifican-el-pago-por-ingreso-a-machupicchu-para-mejorar-la-experiencia-y-los-servicios-al-visitante', '2026-12-03'],
      ['秘鲁文化部', '2027 年限定人群优惠及各线路价目表（PDF）', 'https://cdn.www.gob.pe/uploads/document/file/11113762/8926125-resolucion-ministerial-n-000434-2026-mc.pdf', '2026-12-07'],
      ['秘鲁文化部', '2026 年限定人群优惠及各线路价目表（PDF）', 'https://transparencia.cultura.gob.pe/sites/default/files/transparencia/2025/10/resoluciones-ministeriales/resolucionministerial-000284-2025-mcyanexo.pdf', '2025-10-30'],
      ['秘鲁文化部', '三条游览线路与分支示意图', 'https://www.machupicchu.gob.pe/circuits-and-routes/?lang=en'],
      ['秘鲁文化部', '遗址正门入场时段与登山检查点说明（PDF）', 'https://www.machupicchu.gob.pe/wp-content/uploads/2024/05/HORARIOS-DE-INGRESO.pdf'],
      ['秘鲁文化部', '2027 年起登山检查点、折返时间及游览时长 · 第 407-2026 号决议（PDF）', 'https://cdn.www.gob.pe/uploads/document/file/10889165/8778022-rm-407-2026-mc.pdf?v=1793627804', '2026-10-31'],
      ['秘鲁文化部', '经典线路 2-A · 路线图与最长停留时间（PDF）', 'https://www.machupicchu.gob.pe/wp-content/uploads/2024/06/C2-R2A.pdf'],
      ['秘鲁文化部', '经典线路 2-B · 下层梯田路线与最长停留时间（PDF）', 'https://www.machupicchu.gob.pe/wp-content/uploads/2024/06/6-C2-R2B.pdf'],
      ['秘鲁文化部', '实名购票、入场与改签规定 · 第 334-2026 号决议（PDF）', 'https://transparencia.cultura.gob.pe/sites/default/files/transparencia/2026/09/resoluciones-ministeriales/rm-334-2026-mc.pdf'],
    ],
  },
  Q45178: {
    checked,
    luggage: { storage: true, suitcase: false, text: '参加建筑导览时，超过 A4 纸大小的包须先寄存。寄存空间有限，不接收行李箱和大包。' },
    address: 'Bennelong Point, Sydney NSW 2000',
    hours: '英语建筑导览通常每日有场次，具体出发时间按预订日历选择。观看演出请看演出票上的开场时间。',
    duration: '英语建筑导览约 60 分钟，从导游在游客中心接团时算起。全程步行最多约 2.5 公里，上下约 300 级台阶。',
    booking: '建议提前预订英语建筑导览。迟到超过 5 分钟即失去参观资格，不能退款。可参观的剧场随演出安排调整。',
    mobility: { text: '普通建筑导览不使用电梯。使用轮椅或助行器可在官网申请英语无台阶导览（Stair-Free Tour），途中使用电梯或扶梯。请提前 15 分钟到场。' },
    access: '参加导览请提前 15 分钟到下层广场（Lower Concourse）的 Welcome Centre 集合。',
    fee: sydneyFares + sydneyDiscount,
    temporary: [
      { until: '2026-12-31', timeZone: 'Australia/Sydney', hours: '英语建筑导览通常每日有场次，2026 年 12 月 25 日、31 日暂停。请在预订日历上选择出发时间。' },
      { until: '2027-03-31', timeZone: 'Australia/Sydney', fee: '截至 2027 年 3 月 31 日，英语建筑导览预订价与当日价分别为：成人 50、55 澳元，5–15 岁儿童 30、35 澳元，优惠票 40、45 澳元。' + sydneyFares + sydneyDiscount },
    ],
    refs: [
      ['悉尼歌剧院', '建筑导览 · 时长、集合点、行李与票价', 'https://www.sydneyoperahouse.com/tours/sydney-opera-house-tour'],
      ['悉尼歌剧院', '英语无台阶导览 · 轮椅与助行器、预约及到场时间', 'https://www.sydneyoperahouse.com/tours/mobility-access-tour'],
    ],
  },
  Q80290: {
    checked,
    luggage: {
      storage: true, free: 'storage', suitcase: true,
      text: '行李箱、20 寸及以上行李可免费寄存和托运。在端门广场西侧观众服务中心寄存，凭证到神武门外广场东侧或东华门外广场北侧领取。4–10 月寄存 08:30–16:00、领取 09:30–17:10；11 月至次年 3 月寄存 08:30–15:30、领取 09:30–16:40。贵重物品、易碎品和食品等不能寄存。',
    },
    address: '北京市东城区景山前街 4 号（游客从午门入院）',
    hours: '4–10 月 08:30–17:00，16:00 停止入院；11 月至次年 3 月 08:30–16:30，15:30 停止入院。珍宝馆和钟表馆分别在旺季 16:10、淡季 15:40 停止入馆。周一闭馆，法定节假日除外。',
    duration: '故宫提供 2 小时、半日和一日三种游览方案。时间有限可沿中轴线看外朝三大殿、内廷后三宫和御花园；有半天或一天，可选东西两侧的院落与专馆。',
    booking: '通过“故宫博物院”微信小程序实名预约，参观前 7 天 20:00 开售，不售当日票。持预约证件原件由午门检票，上午场最晚 12:00、下午场最早 11:00。免票也须预约。未满 14 周岁须有成年人陪同，每名成年人最多带 3 人。未使用的门票在参观前一天 24:00 前可原渠道退票，逾期退票计爽约。180 天内累计爽约 3 次，第三次起 60 天内不能预约门票和展览。',
    access: '只预约故宫的游客可沿东、西筒子河，经阙左门或阙右门去午门。午门是唯一入口，自南向北参观，从神武门或东华门离开。故宫没有专用停车场。',
    mobility: { wheelchair: 'free', stroller: 'free', nursing: 'room', text: '观众服务中心人工综合服务台提供免费轮椅和童车。院内多台阶和陡坡，可先在官网导览地图上查看无障碍通道和母婴室位置。' },
    fee: '大门票旺季（4–10 月）60 元，淡季（11 月至次年 3 月）40 元。18 周岁以上、本科及以下学历学生（不含成人教育）凭证 20 元；60 周岁及以上凭有效身份证原件半价。珍宝馆、钟表馆另计，各 10 元，上述学生及长者各 5 元。未满 18 周岁的中国公民（含港澳台居民）及取得永久居留权的未满 18 周岁外国人免票。',
    refs: [
      ['故宫博物院', '导览 · 开放、游览时长、推荐路线、交通、母婴室与无障碍地图', 'https://www.dpm.org.cn/Visit.html'],
      ['故宫博物院', '门票价格 · 大门票、钟表馆和珍宝馆的优惠条件', 'https://www.dpm.org.cn/singles_detail/257830.html'],
      ['故宫博物院', '参观须知 · 开售时间、预约证件、分时检票、儿童陪同、退票、爽约与行李寄存', 'https://www.dpm.org.cn/singles_detail/259831.html'],
      ['故宫博物院', '实名预约须知', 'https://bookingticket.dpm.org.cn/'],
      ['故宫博物院', '中轴线和东西两侧院落 · 手语讲解路线', 'https://www.dpm.org.cn/gesture.html'],
      ['故宫博物院', '青少网站 · 观众服务中心的免费轮椅与童车', 'https://young.dpm.org.cn/node/123'],
      ['故宫博物院', '联系地址', 'https://www.dpm.org.cn/singles_detail/252829.html'],
    ],
  },
  Q910180: {
    checked,
    luggage: { storage: true, free: 'storage', text: '兵马俑博物馆的寄存处在售票厅东侧 LED 电视墙后。行李通过安检后可免费寄存，手机、电脑、证件等贵重物品以及饮品、熟食等不收。' },
    address: '秦始皇帝陵：陕西省西安市临潼区秦陵北路（与兵马俑博物馆分区参观）',
    hours: '08:30 开始检票。3 月 16 日至 11 月 15 日 17:00 停止检票、18:30 闭馆；其余日期 16:30 停止检票、18:00 闭馆。节假日另看公告。',
    booking: '所有观众均须线上实名分时预约，包括享受免票政策的观众。可通过官网或“秦始皇帝陵博物院”微信公众号预约。携带有效证件原件，按预约时段提前半小时候检。',
    duration: '兵马俑博物馆和丽山园各需约 1.5 小时，两个区域之间还要留出换乘时间。',
    access: '兵马俑博物馆与丽山园之间有免费摆渡车。门票当日有效，请留好凭证以便多次检票。',
    mobility: { wheelchair: 'available', stroller: 'available', nursing: 'room', text: '兵马俑博物馆北广场检票口西侧的游客服务中心可借轮椅和婴儿车。园内设有多处无障碍通道，博物院的参观指南还列有母婴室服务。' },
    fee: '普通成人票 120 元。符合条件的中国全日制本科及以下学历学生持有效学生证可购买 60 元半价票。',
    refs: [
      ['秦始皇帝陵博物院', '票务须知、检票时间、行李寄存、轮椅与婴儿车', 'https://www.bmy.com.cn/jingtai/bmyweb/ticketing.html'],
      ['秦始皇帝陵博物院', '开放时间、预约、帝陵地址、参观时长、母婴室与两区摆渡车', 'https://www.bmy.com.cn/guide.html'],
    ],
  },
  Q4111: {
    checked,
    access: '车站到景区约 93 公里，车程约 2 小时，返程请预留换乘时间。从九黄机场到沟口约 88 公里，车程约 1.5 小时。从成都坐大巴，新南门客运站有直达沟口的班车；茶店子客运站另有经停漳扎镇、终点为九寨沟县城的班车，购票时要确认下车地点。',
    mobility: { wheelchair: 'available', text: '需要租借轮椅或婴儿车，可到沟口游客服务中心咨询。工作人员可协助租借轮椅、指引无障碍通道。' },
    duration: '一日游可用观光车串联三条沟，上午看日则沟的五花海、镜海，中午在诺日朗换乘，下午去长海、五彩池，沿树正沟出景区。若分两天，可把日则沟单独留一天。请按当日开放的栈道调整路线。',
    booking: jiuzhaiBooking,
    temporary: {
      from: '2026-11-16', until: '2027-03-31', timeZone: 'Asia/Shanghai',
      hours: '2026 年 11 月 16 日至 2027 年 3 月 31 日按淡季运营：08:30–14:00 入园，18:00 闭园。部分景点和栈道轮休。',
      fee: '2026 年 11 月 16 日至 2027 年 3 月 31 日，门票 80 元，观光车票另计 80 元；保险 10 元，自愿购买。',
      booking: jiuzhaiBooking + '本季每天限 2.3 万人。售罄后如有退票，景区周边 40 公里内的游客可在小程序查看是否开放候补。按登记顺序分配，收到成功短信再去检票，未成功则原路退款。沟内禁止住宿。',
    },
    refs: [
      ['九寨沟管理局', '淡季旅游接待通告 · 入园时段、门票与观光车票价', 'https://www.jiuzhai.com/news/notice/11554-2026-11-10-00-53-01', '2026-11-10'],
      ['九寨沟管理局', '官方微信公众号购票流程', 'https://www.jiuzhai.com/intelligent-service/faq/10580-2025-07-31-01-57-7'],
      ['九寨沟管理局', '淡季游览提示 · 实名预约、候补范围与入园', 'https://www.jiuzhai.com/news/notice/11585-2026-11-19-10-30-16', '2026-11-19'],
      ['九寨沟管理局', '游览时长 · 一日、二日路线与观光车换乘', 'https://www.jiuzhai.com/intelligent-service/way-of-play'],
      ['九寨沟管理局', '如何到达 · 黄龙九寨站、九黄机场接驳车程及成都大巴停靠点', 'https://www.jiuzhai.com/intelligent-service/arrival-mode'],
      ['九寨沟管理局', '游客服务中心 · 轮椅与婴儿车租用咨询', 'https://www.jiuzhai.com/news/scenic-news/10045-2024-11-05-08-40-16', '2024-11-05'],
      ['九寨沟管理局', '景区服务 · 轮椅租借与无障碍通道指引', 'https://www.jiuzhai.com/news/scenic-news/11113-2026-05-14-02-01-18', '2026-05-14'],
    ],
  },
  Q36034: {
    checked,
    duration: '从南大门出发，一日游可乘玉屏索道上山，经过迎客松、鳌鱼峰、光明顶和始信峰，乘云谷索道下山。两日游可从云谷上山，第一天游北海、西海，在山顶住一晚，第二天经飞来石、光明顶去迎客松。出发前请核对步道和索道开放情况。',
    hours: '3 月 5 日至 11 月 30 日，周一至周五 07:00–17:10，周末及小长假 06:30–17:40。12 月 1 日至次年 3 月 4 日 08:00–16:40。徒步登山检票口 15:00 后只出不进。黄金周、极端天气及客流高峰另看公告。',
    booking: '在“黄山旅游官方平台”实名预约，按选定的进山方向和时段入园。管委会建议平日至少提前 1 天、法定节假日至少提前 3 天预约。需要二次进山，须在门票指定日期首次检票，再通过小程序预约三日内的“黄山门票—免票”。',
    luggage: { text: '乘玉屏索道时，每张成人票可免费携带 5 公斤行李，体积不超过 0.03 立方米。该规定只适用于玉屏索道。' },
    access: '从南大门往慈光阁徒步登山，需在桃花峰转乘免费摆渡车。12 月 1 日至次年 3 月 4 日，景区换乘车上行 07:40–16:00、下行 08:10–17:10。云谷、玉屏、太平索道常规运营时间与景区开放时间一致。西海大峡谷开放期间，可从排云亭北入口进入，经过一环、二环下到谷底，再乘观光缆车回天海。峡谷和缆车可能因季节或天气关闭，出发前请查当天公告。',
    fee: huangshanFee,
    temporary: {
      from: '2026-12-01', until: '2026-12-31', timeZone: 'Asia/Shanghai',
      fee: '2026 年 12 月 1–31 日，安徽省户籍居民或持安徽省有效居住证的游客可免门票，须至少提前一天在黄山旅游官方平台实名分时预约。' + huangshanFee,
    },
    refs: [
      ['黄山风景区管委会', '景区、登山检票口、换乘车和索道时段及预约要求', 'https://hsgwh.huangshan.gov.cn/xwzx/tzgg/9320577.html', '2026-03-04'],
      ['黄山风景区管委会', '南大门换乘站与步行登山口接驳', 'https://hsgwh.huangshan.gov.cn/lyfw/lyfw/jqhc/9197913.html', '2025-06-24'],
      ['黄山市文化和旅游局', '景区门票包含项目与半价、免票条件', 'https://www.huangshan.gov.cn/site/tpl/4636?type=scenic&id=00743', '2025-01-01'],
      ['黄山市人民政府', '2026 年 12 月安徽居民免门票范围与预约时限', 'https://www.huangshan.gov.cn/zxzx/zwyw/8425189.html', '2026-12-02'],
      ['黄山风景区管委会', '游览时长 · 一日、二日推荐路线与上下山索道', 'https://www.huangshan.gov.cn/zwgk/public/6615714/11607391.html', '2024-09-30'],
      ['黄山风景区管委会', '西海大峡谷游玩线路 · 排云亭入口至天海', 'https://hsgwh.huangshan.gov.cn/lyfw/xltj/9195903.html'],
      ['黄山旅游官方平台', '预订须知 · 二次进山预约及玉屏索道行李限额', 'https://www.huangshan.com.cn/detail/ticket?id=7019&m_id=730&page=1'],
    ],
  },
  Q2946: {
    checked,
    mobility: { wheelchair: 'free', changing: true, text: '荣誉庭院中央有平坦通道，主宫殿内设电梯。在加布里埃尔翼和大、小特里亚农宫可免费借用手动轮椅，仅限宫内，不能推到花园或室外。小特里亚农宫仅花园层适合轮椅通行。南大臣翼卫生间旁设换尿片台，无票也可使用；杜福尔馆地下层也有。' },
    luggage: withLockers('行李箱和大包不能带入宫殿、花园或公园。北大臣翼有免费小件寄存柜，高 30、宽 49、深 50 厘米。淡季须在 16:45 前、旺季须在 17:45 前取回。', { free: 'lockers' }),
    duration: '主宫殿精华路线约 1.5 小时，花园与喷泉路线约 2 小时。若重点游览大、小特里亚农宫和王后庄园，建议单独留出一个下午，约 4 小时。',
    address: 'Place d’Armes, 78000 Versailles',
    hours: '宫殿周一关闭。11 月 2 日至次年 3 月 31 日 09:00–17:30，16:45 停止入场；4 月 1 日至 11 月 1 日 09:00–18:30，17:45 停止入场。特里亚农宫苑中午开放。',
    booking: '按预约时段进入主宫殿，符合免票条件的观众也要预约。行动不便的游客持符合要求的证明可与一名陪同者从 A 入口免费入场。花园通常可免费进入，音乐喷泉和音乐花园活动日除外。特里亚农宫苑另有入园规则。',
    access: '从巴黎乘 RER C 线至 Versailles Château – Rive Gauche 站，下车步行约 10 分钟到宫殿。',
    temporary: {
      from: '2026-01-01', until: '2026-12-31', timeZone: 'Europe/Paris',
      fee: '2026 年全园通票（Passport）标准价淡季 25 欧元、旺季 35 欧元。法国及欧洲经济区优惠价分别为 22、32 欧元。',
    },
    refs: [
      ['凡尔赛宫', '开放时间与抵达方式', 'https://en.chateauversailles.fr/plan-your-visit/practical-information'],
      ['凡尔赛宫', '预约与免票条件', 'https://en.chateauversailles.fr/plan-your-visit/tickets-and-prices'],
      ['凡尔赛宫', '2026 年通票价格', 'https://en.chateauversailles.fr/2026-ticketing'],
      ['凡尔赛宫', '宫殿、花园及特里亚农宫苑的游览路线与时长', 'https://en.chateauversailles.fr/plan-your-visit/visit-routes-and-advice'],
      ['凡尔赛宫', '全园行李限制、寄存柜位置和取件时间', 'https://en.chateauversailles.fr/plan-your-visit/facilities/left-luggage'],
      ['凡尔赛宫', '无障碍参观 · 免费轮椅借用与使用范围、陪同免票和预约', 'https://www.chateauversailles.fr/visiteurs-mobilite-reduite'],
      ['凡尔赛宫', '宫殿服务地图 · 卫生间和换尿片台位置', 'https://bienvenue.chateauversailles.fr/en/palace/practical-information'],
    ],
  },
  Q43473: angkorSite('吴哥窟', '06/14/angkor-wat',
    '吴哥窟 05:00–17:30。上层的巴甘殿（Bakan）07:40–17:00，佛教圣日不开放。',
    '未满 12 岁的儿童和孕妇不能登上最高层。', '建议为整座寺院预留 2–3 小时。'),
  Q223665: angkorSite('吴哥城', '07/03/angkor-thom', '吴哥城常规参观时间 07:30–17:30。', '', '管理机构建议预留 2–3 小时。'),
  Q654024: angkorSite('巴戎寺', '08/05/bayon', '07:30–17:30。中央塔有修缮限行提示，请按当天标识参观。', '', '管理机构建议为巴戎寺预留 1.5–2 小时。'),
  Q790099: angkorSite('女王宫', '08/04/banteay-srei', '07:30–17:30。', '', '管理机构建议预留约 1 小时。'),
  Q790118: angkorSite('巴普昂寺', '08/04/baphuon', '07:30–17:30。', '未满 12 岁的儿童和孕妇不能登顶。', '管理机构建议预留约 1 小时。'),
  Q592846: angkorSite('塔布隆寺', '08/12/ta-prohm', '07:30–17:30。', '', '管理机构建议预留 1–1.5 小时。'),
  Q5788: {
    checked,
    duration: '从游客中心穿过蛇道峡谷到卡兹尼神殿，单程约 1 小时。若沿主步道继续走到 Qasr al-Bint，全程单向 3.9 公里，不停留约需 1 小时 30–45 分钟。另一条 Al-Khubtha 步道经王家陵墓登上高地，约 4–5 小时，难度较高。夜游约 2 小时。',
    hours: '日间时段按季节调整，请核对管理局的开放日历。常规夜游为周日至周四 20:30–22:30。',
    temporary: {
      from: '2026-10-02', until: '2027-03-01', timeZone: 'Asia/Amman',
      hours: '2026 年 10 月 2 日至 2027 年 3 月 1 日，遗址与游客中心 06:30–17:00。小佩特拉售票处另为 07:00–14:00。常规夜游为周日至周四 20:30–22:30。',
    },
    mobility: { text: '蛇道路面不平，使用轮椅可能需要同行者协助。日间游客中心至卡兹尼神殿有电瓶车，单程 15、往返 25 约旦第纳尔，到场办理。夜游时仅为残障人士和长者安排电瓶车，每晚限 3 辆，先到先得，视现场调度而定。' },
    booking: '售票处需出示有效护照。两日票、三日票须连续使用。夜游须持日间票，另在当天到游客中心购买夜游票，不能用约旦通票抵扣夜游费。',
    fee: '在约旦过夜的普通国际游客：一日 50、两日 55、三日 60 约旦第纳尔。当天往返、不在约旦住宿的国际游客一日票 90 第纳尔。未满 12 岁儿童日间免费。夜游另收每人 30 第纳尔，未满 10 岁免夜游费。',
    refs: [
      ['佩特拉发展与旅游区管理局', '日间票价、使用条件、长者与残障游客电瓶车服务', 'https://visitpetra.jo/en/Petrafees'],
      ['佩特拉发展与旅游区管理局', '遗址与游客中心开放时间、冬夏换季日期', 'https://www.visitpetra.jo/en/Openinghours'],
      ['佩特拉发展与旅游区管理局', '主步道 · 游览路线、单程里程和步行时间', 'https://visitpetra.jo/en/Trail/1'],
      ['约旦旅游局', '佩特拉 · 主步道与高地路线、难度和步行时长', 'https://international.visitjordan.com/wheretogo/petra/'],
      ['佩特拉夜游主办方', '夜游 · 开放时段、票价、日间票要求、轮椅与电瓶车限制', 'https://www.petrabynight.jo/'],
    ],
  },
  Q1574587: {
    checked,
    access: '在约旦旅游局的安曼地图中选择 King Abdullah I Mosque，走近时可用蓝色穹顶辨认。',
    refs: [['约旦旅游局', '安曼 · 阿卜杜拉一世国王清真寺及地图定位', 'https://international.visitjordan.com/wheretogo/amman/']],
  },
  Q3157009: {
    checked,
    hours: '安曼城塞与考古博物馆冬季 08:00–16:00，夏季 08:00–18:30，斋月 09:00–17:00。通票官网另列 4–5 月为 08:00–17:30，4 月与冬季表重叠，出行前请核对。',
    booking: '使用 Jordan Pass 可进入安曼城塞一次，同一通票不能重复入场。',
    refs: [
      jordanHours,
      ['约旦通票官网', '通票包含的景点', 'https://www.jordanpass.jo/Contents/Jordan_Attractions.aspx'],
      ['约旦通票官网', '各景点可入场次数', 'https://www.jordanpass.jo/Contents/FAQs.aspx'],
    ],
  },
  Q118841: {
    checked,
    booking: '普通入园无需预约，也不限入园时段。个人当日往返徒步无需荒野许可（Backcountry Permit）。在 Mather、Desert View 和 North Rim 三处营地以外过夜露营须办荒野许可；北缘冬季过夜另有规定。南缘 Mather 营地建议提前预订。',
    access: southRimAccess,
    mobility: { text: '南缘接驳车配有轮椅坡道，可容纳宽不超过 76 厘米、长不超过 122 厘米的轮椅。婴儿车须折叠后上车，超大或跑步型婴儿车不能上车。南缘“时间步道”从亚瓦派地质博物馆到大峡谷村一段可无障碍通行。' },
    temporary: {
      from: '2026-12-01', until: '2027-02-28', timeZone: 'America/Phoenix',
      access: southRimAccess + '2026 年 12 月 1 日至 2027 年 2 月 28 日，南缘接驳车不另收费。蓝线从游客中心去村内住宿区，08:00–20:00 每 10–20 分钟一班。橙线东行去南凯巴布步道口和 Yaki Point，西行去 Mather Point 和地质博物馆，08:00 至日落后 1 小时，每 15–20 分钟一班。两线中途不下车各约 50 分钟。徒步快车 08:00、09:00 从 Bright Angel Lodge 出发。',
    },
    hours: '南缘（South Rim）全年 24 小时开放，包括大峡谷村和沙漠景观区。亚瓦派地质博物馆每日 08:00–18:00。游客中心、接驳车及北缘另有时间表。',
    duration: '从亚瓦派地质博物馆沿南缘“时间步道”向西走到大峡谷村，约 2.1 公里、1 小时。这一段可无障碍通行。在主步道上，每走 1 米就相当于向过去回溯 100 万年。',
    fee: '南缘普通入园证有效期 7 天，私家车每车 35 美元，步行或骑车每人 20 美元。非美国居民年满 16 岁另收每人 100 美元，符合规定的年票或联邦通票持有人除外。园区不收现金。',
    refs: [
      ['美国国家公园管理局', '南缘、北缘和季节安排', 'https://www.nps.gov/grca/planyourvisit/hours.htm'],
      ['美国国家公园管理局', '入园预约、露营预订、入园费及非居民附加费', 'https://www.nps.gov/grca/planyourvisit/fees.htm'],
      ['美国国家公园管理局', '当日往返徒步和过夜露营的荒野许可规定', 'https://www.nps.gov/grca/planyourvisit/backcountry-permit.htm'],
      ['美国国家公园管理局', '南缘公路和铁路路线', 'https://www.nps.gov/grca/planyourvisit/directions_s_rim.htm', '2026-12-01'],
      ['美国国家公园管理局', '南缘接驳车 · 冬季班次、徒步快车、轮椅和婴儿车规定', 'https://www.nps.gov/grca/planyourvisit/shuttle-buses.htm', '2026-12-04'],
      ['美国国家公园管理局', '时间步道 · 南缘无障碍徒步路线和时长', 'https://www.nps.gov/grca/planyourvisit/the-trail-of-time.htm'],
      ['美国国家公园管理局', '亚瓦派地质博物馆 · 位置、开放时间与展览', 'https://www.nps.gov/grca/planyourvisit/yavapai-geo.htm'],
    ],
  },
  Q474205: {
    checked,
    luggage: withLockers('阿根廷侧瀑布区提供付费寄存柜。小柜（28 × 48 × 50 厘米）25,000 阿根廷比索，大柜（57 × 66 × 70 厘米）40,000 比索。更大件的行李请在瀑布区入口咨询。'),
    address: '阿根廷侧瀑布区入口：Ruta Nacional 101, Km 142, Puerto Iguazú, Misiones',
    hours: '阿根廷侧通常每日 08:00–18:00，16:00 停止入园。魔鬼咽喉步道会因水位升高临时关闭，先查当天状态。正常运营时，中央站去魔鬼咽喉的末班车 15:30 出发，末班返程车 17:30 从魔鬼咽喉站发车。',
    duration: '上环线和下环线各约 90 分钟。前者没有台阶，后者有楼梯。魔鬼咽喉栈道往返约 2.2 公里，需另留时间。若走林中的 Macuco 步道，另需约 3 小时，是否开放视天气而定。',
    fee: '阿根廷侧国际游客日票 60,000 阿根廷比索，阿根廷居民 25,000 比索，未满 6 岁凭证免费。已含园内生态小火车，不能用于巴西侧。第二天再来，可凭首日门票在售票处享半价。',
    booking: '通常可提前 30 天网购，也可在售票处购买。普通票按所选日期和时段入园，购票系统不支持自行改期。乘小火车可在服务区或瀑布站免费领乘车票。',
    access: '从伊瓜苏港长途汽车站乘 Río Uruguay 巴士到公园，约每 20 分钟一班。自驾可走 12 号和 101 号国道。',
    mobility: { wheelchair: 'free', changing: true, text: '阿根廷侧的上环线、魔鬼咽喉和绿色步道可无障碍通行，下环线部分路段有楼梯。小火车可带轮椅和婴儿车。各站可免费借用手动轮椅，须由同行者推行。入园时可申请免费接驳车前往中央站。瀑布区有无障碍卫生间和换尿片设施。' },
    refs: [
      ['阿根廷国家公园管理局', '开放时间与交通', 'https://www.argentina.gob.ar/parquesnacionales/nea/parque-nacional-iguazu/horarios-como-llegar'],
      ['阿根廷国家公园管理局', '各国家公园日票价目表', 'https://www.argentina.gob.ar/parquesnacionales/tarifas'],
      ['阿根廷国家公园管理局', '上下环线、魔鬼咽喉栈道与无障碍条件', 'https://www.argentina.gob.ar/parquesnacionales/nea/parque-nacional-iguazu/actividades'],
      ['Iguazú Argentina', '瀑布区地址、公交、门票预售、次日优惠、免费轮椅、无障碍接驳与换尿片设施', 'https://iguazuargentina.com/planifica-tu-visita/faqs/'],
      ['Iguazú Argentina', '日票价格、免票条件、包含项目与行李寄存费', 'https://iguazuargentina.com/planifica-tu-visita/tarifas/'],
      ['Iguazú Argentina', '生态小火车 · 领票地点、末班车时间及轮椅与婴儿车通行', 'https://iguazuargentina.com/area-cataratas/tren-ecologico-de-la-selva/'],
      ['Iguazú Argentina', '魔鬼咽喉步道 · 开放状态、往返里程及接驳', 'https://iguazuargentina.com/area-cataratas/circuito-garganta/'],
      ['Iguazú Argentina', '上环线 · 游览时长与入口', 'https://iguazuargentina.com/area-cataratas/circuito-superior/'],
      ['Iguazú Argentina', '下环线 · 游览时长与入口', 'https://iguazuargentina.com/area-cataratas/circuito-inferior/'],
      ['Iguazú Argentina', 'Macuco 步道 · 徒步时长与天气限制', 'https://iguazuargentina.com/area-cataratas/sendero-macuco/'],
    ],
  },
  Q531909: {
    checked,
    access: '地图上可搜索 Blouberg Beach。',
    refs: [['开普敦旅游局', '布鲁堡海滨街区 · 海滩位置和桌山视角', 'https://www.capetown.travel/neighbourhood/bloubergstrand/']],
  },
  Q213360: {
    checked,
    duration: '到山顶后，走 Dassie 步道约 15 分钟，走可环看开普敦和开普半岛的 Agama 步道约 30 分钟。天气允许时，09:00–15:00 每逢整点有免费步行导览，从十二使徒露台出发，约 30 分钟。',
    access: '可在 Lower Tafelberg Road 站搭免费接驳车前往缆车下站。缆车上山约 5 分钟，另留排队时间。',
    mobility: { text: '缆车及山顶部分路段可使用轮椅。' },
    temporary: [
      { from: '2026-12-01', until: '2027-01-31', timeZone: 'Africa/Johannesburg', hours: '2026 年 12 月 1 日至 2027 年 1 月 31 日夏季计划：缆车首班上山 07:30、末班上山 20:00、末班下山 21:00。天气可能缩短运营时间，出发前查当日班次。' },
      { from: '2026-07-01', until: '2027-06-30', timeZone: 'Africa/Johannesburg', fee: '桌山缆车成人线上标准票：往返 475 南非兰特，单程 300 兰特（2026 年 7 月 1 日至 2027 年 6 月 30 日）。这是缆车费。' },
    ],
    booking: '计划乘缆车时建议提前在线购票，出发前查当天风况和运营状态。单程和往返票分开出售。',
    refs: [
      ['桌山空中缆车公司', '购票方式与 2026–2027 票价', 'https://www.tablemountain.net/plan-your-visit/buy-tickets'],
      ['桌山空中缆车公司', '夏季缆车首末班时间与节日乘车安排', 'https://www.tablemountain.net/our-blog/visiting-table-mountain-this-festive-season-book-your-cableway-tickets-online'],
      ['桌山空中缆车公司', '山顶步道 · 路线、步行时长与观景方向', 'https://www.tablemountain.net/come-explore'],
      ['桌山空中缆车公司', '免费导览 · 出发时间、集合地点与时长', 'https://www.tablemountain.net/come-explore/tour-guides'],
      ['桌山空中缆车公司', '免费接驳车、缆车车程与无障碍通行', 'https://www.tablemountain.net/plan-your-visit/getting-here'],
    ],
  },
  Q1818952: {
    checked,
    fee: '公园有多处免费开放区域，开普角（Cape Point）、巨石滩企鹅栖息地（Boulders）等分区收取保护费。桌山缆车另行售票。',
    temporary: {
      from: '2026-11-01', until: '2027-10-31', timeZone: 'Africa/Johannesburg',
      fee: '公园有多处免费开放区域。2026 年 11 月 1 日至 2027 年 10 月 31 日，国际游客标准保护费：开普角成人 592 南非兰特、儿童 288 兰特；巨石滩企鹅栖息地成人 282 兰特、儿童 138 兰特。儿童票适用于 2–11 岁，12 岁起按成人计。桌山缆车另行售票。',
    },
    booking: '开普角和巨石滩入口只接受借记卡或信用卡。自驾进入开普角时，同车游客的费用需合并支付。南非和南部非洲发展共同体的优惠费率需凭相应证件申请。',
    refs: [
      ['南非国家公园管理局', '桌山国家公园 · 分区保护费与支付方式', 'https://www.sanparks.org/parks/table-mountain/rates-entry-fees'],
      ['南非国家公园管理局', '公园地图与收费区域（PDF）', 'https://www.sanparks.org/wp-content/uploads/2024/02/tmnp-visitors-map.pdf'],
    ],
  },
  Q1554020: {
    checked,
    luggage: { text: '西安碑林博物馆禁止携带行李箱入馆。' },
    duration: '西安碑林博物馆有 90 分钟和 120 分钟两种付费讲解，涵盖孔庙、碑刻艺术及新馆陈列。',
    hours: '原碑所在的西安碑林博物馆每天 09:00 开馆，17:00 停止售票和检票，参观指南列明 18:30 闭馆。原碑是否在展须向馆方确认。',
    booking: '可提前 5 天通过博物馆官网、官方微信服务号或支付宝小程序实名预约购票，用身份证或购票二维码入馆。',
    access: '永宁门站可走 D2 口。去北门可乘 2、6 号线到钟楼站，从 F 口步行约 500 米。',
    address: '西安碑林博物馆：三学街 15 号；北门在东木头市 44 号。',
    refs: [['西安碑林博物馆', '馆区开放、实名预约、行李限制、讲解时长与两处入口交通', 'https://www.beilin-museum.com/index.php?m=home&c=Lists&a=index&tid=68']],
  },
  Q806929: {
    checked,
    address: '西安半坡博物馆：西安市灞桥区半坡路 155 号',
    hours: '西安半坡博物馆 3–11 月 08:00–17:30，12 月至次年 2 月 08:00–17:00，均提前半小时停止入馆。',
    booking: '享受优惠须出示相应证件。未满 14 岁须由成年人陪同，每位成人最多带 3 名未满 14 岁的儿童。',
    access: '地铁 1 号线到半坡站，A 口出站向西约 300 米，左转沿半坡路走约 200 米。也可乘公交到半坡博物馆站。',
    fee: '3–11 月全票 55 元，12 月至次年 2 月 40 元。未满 18 周岁或年满 65 周岁的中国公民凭有效身份证件免费。',
    refs: [['西安半坡博物馆', '服务指南 · 票价、优惠政策、地址与乘车路线', 'https://www.banpomuseum.com.cn/index.php?m=content&c=index&a=lists&catid=8&kid=30']],
  },
  Q1074318: {
    checked,
    luggage: withLockers('大件行李可在北门外东侧存包处付费寄存，限当天参观的观众。馆内艺术长廊和三层公共空间综合休闲体验区设有按时段计费的智能存包柜，可临时存放衣物和随身物品。'),
    address: '北京市东城区东长安街 16 号',
    hours: '09:00–17:00，16:00 停止入馆；6–10 月延长至 17:30，16:30 停止入馆。周一闭馆，法定节假日除外。',
    fee: '常规参观免费，须实名预约。',
    duration: '“古代中国”全程或分段公益讲解每场约 1.5 小时，其他展览的公益讲解约 1 小时。想自己逛，“国家博物馆”应用和小程序里有“古代中国”成人 2 小时、6 小时两版语音导览，青少年版约 2.5 小时。',
    booking: '每日 17:00 放票，最早可提前 7 天通过国博官网或官方小程序实名预约。每个账号每周最多预约一次，每次最多 5 人。按预约时段持本人预约证件原件和预约成功信息从北门入馆，错过时段无法入馆。公益讲解免费，无需额外预约，每周一更新场次。“古代中国”全程讲解在展厅入口集合，分段讲解在相应单元标题处集合。',
    access: '地铁 1 号线天安门东站 C、D 口出站，博物馆在天安门广场东侧。',
    mobility: { wheelchair: 'free', stroller: 'free', nursing: 'room', text: '艺术长廊北入口西侧服务咨询台可借轮椅和婴儿车，当天免费使用，须提供有效证件及 500 元押金。母婴室在艺术长廊南侧。' },
    refs: [
      ['中国国家博物馆', '参观服务、存包、母婴室、轮椅与婴儿车押金、预约时段及迟到规定', 'https://www.chnmuseum.cn/cg/'],
      ['中国国家博物馆', '参观攻略 · 放票时间、入馆、行李寄存、轮椅、婴儿车与公益讲解', 'https://www.chnmuseum.cn/zx/gbxw/202609/t20260923_282658.shtml', '2026-09-22'],
      ['中国国家博物馆', '公益讲解时长、预约与集合地点', 'https://www.chnmuseum.cn/cg/cjwt/202504/t20250429_271559.shtml', '2025-04-29'],
      ['中国国家博物馆', '“古代中国”语音导览 · 年龄分组与时长', 'https://www.chnmuseum.cn/cg/dlfw/zhdl/'],
    ],
  },
  Q164055: {
    checked,
    booking: '单独参观广场须提前 1–7 日通过“天安门广场预约参观服务平台”实名预约。已约故宫或国博仍需另约广场；已约天安门城楼、毛主席纪念堂、人民大会堂或正阳门城楼，可在所约时段凭记录进入广场。观看升、降旗须另约对应时段。',
    fee: '天安门广场免费参观。此说明仅适用于广场，不含天安门城楼。',
    refs: [
      ['天安门地区管理委员会', '天安门广场预约参观服务提示', 'https://tamgw.beijing.gov.cn/zhengwugongkai/tzgg/202609/t20260924_4880476.html', '2026-09-24'],
      ['天安门地区管理委员会', '预约故宫后，还需要约天安门广场吗？', 'https://tamgw.beijing.gov.cn/hudong/xinxiang/tamgw/sindex/bjah-index-dept!detail.action?originalId=AH26092900149', '2026-09-29'],
    ],
  },
  Q125445: {
    checked,
    address: '北京市东城区天坛路甲 1 号',
    hours: '公园旺季（4–10 月）06:00 开园，淡季 06:30 开园，全年 21:00 停止入园、22:00 闭园。祈年殿、回音壁、圜丘、斋宫、北神厨和北宰牲亭 08:00 开门，旺季 18:00、淡季 17:00 关门，提前半小时停止进入。这些院落周一关闭，法定节假日及 7 月 15 日至 8 月 31 日除外。',
    fee: '旺季（4–10 月）门票 15 元、联票 34 元；淡季门票 10 元、联票 28 元。只买公园门票后，如要看祈年殿、回音壁和圜丘，可另买 20 元景点票。',
    booking: '北神厨、北宰牲亭和斋宫目前免预约，按现场客流控制进入人数。需要中英文人工导游服务，须提前 2 天向南门游客服务中心预约（010-67025289）。',
    access: '去东门可乘地铁 5 号线到天坛东门站，从 A 口出；去西门可乘地铁 8 号线到天桥站，从 C 口出。乘公交到天坛南门或天坛北门站，可就近从对应园门进入。',
    refs: [
      ['北京市天坛公园管理处', '园门与院落开放时间、周一例外、免预约范围及交通', 'https://www.tiantanpark.com/'],
      ['北京市天坛公园管理处', '游客中心 · 票价、联票范围与地铁出口', 'http://www.tiantanpark.com/centre.html'],
      ['北京市天坛公园管理处', '南门游客服务中心 · 人工导游预约', 'https://www.tiantanpark.com/english'],
      beijingParks,
    ],
  },
  Q4132: {
    checked,
    address: '北京市海淀区宫门前街甲 23 号',
    hours: '4–10 月 06:00–20:00，19:00 停止入园；11 月至次年 3 月 06:30–19:00，18:00 停止入园。佛香阁、德和园、颐和园博物馆、苏州街旺季 08:00–18:00，淡季 08:30–17:00，提前半小时停止进入，周一关闭（法定节假日除外）。游船通常从 3 月中旬运营至 11 月中旬，恶劣天气停航。',
    duration: '园方人工讲解每条路线约 1.5 小时。东宫门出发，经仁寿殿、德和园和长廊到石舫；北宫门出发，经苏州街、石舫和长廊到乐寿堂；新建宫门出发，先沿东堤看铜牛、文昌阁，再经仁寿殿和长廊到排云门。',
    fee: '旺季（4–10 月）门票 30 元、联票 60 元；淡季门票 20 元、联票 50 元。联票含门票和四处园中园。单买园中园门票，德和园 5 元、颐和园博物馆 20 元、佛香阁和苏州街各 10 元。游船另付费，如石舫至南湖岛北单程每人 40 元。',
    access: '去东宫门可在 4 号线西苑站下车。',
    mobility: { wheelchair: 'free', text: '东宫门、新建宫门、南如意门、西门和北如意门可免费借轮椅，押金 500 元，数量有限。两条无障碍环线都从东宫门出发：经东堤、西堤、石舫和长廊的环湖线长 6,962 米，较平缓；经长廊、石舫和后山中御路的短线长 2,565 米，含山路。' },
    refs: [
      ['北京市颐和园管理处', '游园指南 · 开放时间、门票、游船、轮椅与无障碍路线', 'https://www.summerpalace-china.com/index_mobile.htm'],
      ['北京市颐和园管理处', '人工讲解路线与时长、游船票价及轮椅借用', 'https://www.summerpalace-china.com/yhfw/fwss/yyfwxm/index_mobile.htm'],
      ['北京市园林绿化局', '颐和园 · 开放时段与票价', 'https://yllhj.beijing.gov.cn/ztxx/kpjd/202312/t20231222_3508035.shtml'],
      ['北京市公园管理中心', '市属公园及园中园开放时间', 'https://gygl.beijing.gov.cn/xxgk/xxgk_tzgg/202104/t20210425_2368661.html'],
      ['北京市人民政府', '皇家园林与颐和园交通线路', 'https://www.beijing.gov.cn/renwen/zt/sdwhd/xsydh/tswh/202401/t20240109_3529938.html'],
      beijingParks,
    ],
  },
  Q223207: {
    checked,
    address: '上海市浦东新区世纪大道 1 号',
    booking: shanghaiEntry('东方明珠广播电视塔'),
    luggage: { storage: true, text: '东方明珠电视塔提供行李寄存服务，寄存位置、尺寸限制和费用请到场确认。' },
    access: '看外滩建筑群可前往下球体的室外观光廊。',
    fee: '东方明珠城市广场和零米大厅免费开放。上海市公布的“二球观光＋黄浦江游船”套票常规价为 279 元。这是含游船的组合票，不是单独登塔票。',
    refs: [
      ['上海市人民政府', '东方明珠 · 地址和下球体观景方向', 'https://english.shanghai.gov.cn/en-ScenicSpots/20231205/19a5f5184eca45728fd57a4d4c8efc61.html', '2025-08-13'],
      ['上海市人民政府', '东方明珠 · 城市广场和零米大厅免费开放范围', 'https://korean.shanghai.gov.cn/ko-PlacestoGo/20240319/596f96f132454241bebe9685ecae98cc.html', '2024-03-04'],
      shanghaiFares,
      shanghaiTicketing,
      shanghaiLuggage,
    ],
  },
  Q80852: {
    checked,
    address: '上海市浦东新区世纪大道 100 号（世纪大道与东泰路交叉口）',
    refs: [['上海环球金融中心', '大厦地址与交通图', 'https://www.swfc-shanghai.com/traffic.php']],
  },
  Q18547: {
    checked,
    booking: shanghaiEntry('上海之巅观光厅'),
    luggage: { storage: true, text: '上海之巅观光厅提供行李寄存服务，寄存位置、尺寸限制和费用请到场确认。' },
    fee: '上海之巅观光厅单项常规票价：标准票 180 元，儿童票 90 元，长者票 120 元。含光影秀等项目的套票另计。',
    address: '上海市浦东新区银城中路 501 号',
    access: '去 118 层上海之巅观光厅，2 号线可走 6 号口，14 号线可走 9A 口。',
    refs: [
      ['上海市人民政府', '上海之巅 · 观光层、地址与地铁出口', 'https://japanese.shanghai.gov.cn/ja-Videos/20260602/0903c39db7ba4a429e78cacdbe79e8ce.html', '2026-06-02'],
      shanghaiFares,
      shanghaiTicketing,
      shanghaiLuggage,
    ],
  },
  Q80813: {
    checked,
    booking: shanghaiEntry('金茂大厦 88 层观光厅'),
    luggage: { storage: true, text: '金茂大厦 88 层观光厅提供行李寄存服务，寄存位置、尺寸限制和费用请到场确认。' },
    address: '上海市浦东新区世纪大道 88 号',
    fee: '88 层观光厅常规票价：成人 120 元，学生 90 元，长者 100 元，儿童 60 元。本科及以下在读学生凭本人学生证购票。身高不足 1 米或不超过 3 岁的儿童由监护人陪同可免票。上海市公布的票种说明中，儿童票适用于身高 1–1.3 米（含两端）的儿童，长者票限年满 70 岁者凭本人身份证购买。',
    refs: [
      ['上海市人民政府', '金茂大厦 · 地址和 88 层观光厅', 'https://english.shanghai.gov.cn/en-ScenicSpots/20231205/0a220990815641668ef99a1490875a24.html', '2025-11-21'],
      shanghaiFares,
      shanghaiTicketing,
      shanghaiLuggage,
      ['上海市人民政府', '上海旅游节 · 金茂大厦常规票价、学生与儿童条件', 'https://english.shanghai.gov.cn/en-2026ShanghaiTourismFestival/20260911/3e3819baabc249c6b82f8b2c64288cb8.html', '2026-09-11'],
      ['上海市文化和旅游局', '金茂大厦 · 儿童票身高与长者票年龄、证件要求（第 5 项）', 'https://www.shanghai.gov.cn/nw17239/20250512/c846fcb5046f4282bcc07b3ee0455664.html', '2025-05-11'],
    ],
  },
  Q125474: {
    checked,
    access: '沿途东面是黄浦江，西面是历史建筑群。白天适合看建筑立面，夜间可沿江看灯光和倒影。',
    refs: [['上海市人民政府', '外滩 · 滨水步道、街区长度和沿途建筑', 'https://english.shanghai.gov.cn/en-ScenicSpots/20231205/584672cc6d044eabb5f7f6fc9049a19f.html', '2025-08-13']],
  },
  Q1051293: {
    checked,
    luggage: { storage: true, text: '东馆一层以及人民广场馆南门、北门设有寄存处，可寄存外套、包和行李。贵重物品请随身携带。' },
    mobility: { wheelchair: 'free', stroller: 'free', nursing: 'room', text: '两馆都可免费借用轮椅和婴儿车，只限馆内使用。凭有效证件或交 300 元押金，在东馆寄存处或人民广场馆南门寄存处办理。东馆一楼有母婴室。' },
    hours: '东馆 10:00–18:00，17:00 停止入场，周二闭馆（法定节假日除外）。人民广场馆请另查当期展览安排。',
    fee: shanghaiEastFees + '人民广场馆请按展览查询。',
    booking: shanghaiEastEntry,
    temporary: {
      from: '2026-07-09', until: '2027-11-14', timeZone: 'Asia/Shanghai',
      hours: '东馆 10:00–18:00，17:00 停止入场，周二闭馆。人民广场馆日场 09:00–17:00，15:00 停止入场，周一闭馆。法定节假日和夜场另有安排。',
      fee: shanghaiEastFees + '2026 年 7 月 9 日至 2027 年 11 月 14 日，人民广场馆仅展出“世界树之巅：美洲古代文明大展”，残障人士凭本人有效证件免票入馆。',
      booking: shanghaiEastEntry + '人民广场馆美洲古代文明大展可在馆方微信小程序预约购票，散客持证件原件从武胜路南门入馆。20 人及以上团队也须提前 7 天电话预约。',
    },
    access: '去东馆可乘地铁 2 号线到上海科技馆站，从 8 号口出站。去人民广场馆可乘 1、2、8 号线至人民广场站 1 号口，或乘 14 号线至大世界站 4 号口。',
    address: '东馆：浦东新区世纪大道 1952 号；人民广场馆：黄浦区人民大道 201 号。',
    refs: [
      ['上海博物馆', '东馆 · 参观、行李寄存与交通', 'https://www.shanghaimuseum.net/mu/frontend/pg/m/en/service/visit-east'],
      ['上海博物馆', '人民广场馆 · 特展期间参观安排与行李寄存', 'https://www.shanghaimuseum.net/mu/frontend/pg/m/en/service/visit-west'],
      ['上海博物馆', '东馆 · 地铁、团体预约、轮椅、婴儿车、母婴室与导览费用', 'https://www.shanghaimuseum.net/mu/frontend/pg/m/service/visit-east'],
      ['上海博物馆', '人民广场馆 · 特展免票、预约、交通、轮椅与婴儿车', 'https://www.shanghaimuseum.net/mu/frontend/pg/m/service/visit-west'],
      ['上海博物馆', '两馆预约、特展门票与儿童陪同要求', 'https://reservation.shanghaimuseum.net/'],
      ['上海市人民政府', '东馆 · 免费开放、入馆证件与团体预约', 'https://www.shanghai.gov.cn/pdwl/20260615/f8fd3ced45e642ea8bcd124139fe623c.html', '2026-06-15'],
    ],
  },
  Q502371: {
    checked,
    fee: '西湖环湖公园免费开放，沿苏堤、白堤散步无需门票。岳庙、郭庄、六和塔公园等景点单独收费。',
    access: '去断桥可在凤起路站换乘 277 路；去雷峰塔或苏堤南口可在吴山广场站 C 口换乘 4 路。节假日留意公交绕行通知。',
    refs: [
      ['杭州市人民政府', '西湖景区公交和地铁换乘指南', 'https://www.hangzhou.gov.cn/art/2024/1/12/art_812269_59092298.html'],
      ['杭州市林业水利局', '西湖沿岸景观与免费开放', 'https://ls.hangzhou.gov.cn/art/2024/9/10/art_1596533_59027294.html'],
      ['杭州政协网', '西湖景区单独收费景点及西湖日活动范围', 'https://www.hzzx.gov.cn/cshz/content/2026-06/22/content_9243148.htm'],
    ],
  },
  Q820842: {
    checked,
    address: '西安市莲湖区化觉巷 30 号，鼓楼西北侧。',
    access: '乘公交可在鼓楼站下车。地图上搜“化觉巷清真大寺”或“东大寺”也能辨认这处寺院。',
    refs: [
      ['西安市地方志办公室', '清真大寺 · 所在街巷及别称', 'https://xadfz.xa.gov.cn/xadq/rwxa/1861327952662859777.html', '2024-11-26'],
      ['西安市人民政府', '清真大寺 · 地址与公交站点', 'https://en.xa.gov.cn/CultureTravel/Attractions/1691691500800954370.html', '2019-01-31'],
    ],
  },
  Q1047061: {
    checked,
    booking: '大雁塔位于大慈恩寺内。想登塔需先购寺院门票，再单独买登塔票。只在北广场看塔不必入寺。',
    access: '乘公交也可在雁塔西路东口站下车。',
    refs: [
      ['陕西省人民政府', '大雁塔 · 寺院与登塔分开售票、北广场', 'https://en.shaanxi.gov.cn/tourism/ms/201705/t20170516_1594551.html', '2021-10-26'],
      ['西安市人民政府', '大雁塔 · 公交站与地铁站', 'https://en.xa.gov.cn/CultureTravel/Attractions/1691691504798126082.html', '2019-01-31'],
    ],
  },
  Q6501000: {
    checked,
    address: '唐长安城大明宫国家遗址公园：西安市新城区自强东路 585 号。此为其中一处遗址，非长安城的全部范围。',
    refs: [['西安市文化和旅游局', '西安市 A 级旅游景区信息表 · 大明宫国家遗址公园', 'https://www.xa.gov.cn/ztzl/ztzl/lzledc/ywdc/1824366329290301442.html', '2026-11-17']],
  },
  Q1195294: {
    checked,
    hours: '夏令时 07:00–17:30，冬令时 07:00–16:55。',
    address: '杭州市西湖区之江路 16 号',
    access: '可从吴山广场地铁站换乘 4 路公交到六和塔。',
    refs: [
      ['杭州市文化广电旅游局', '六和塔 · 开放时间与地址', 'https://wgly.hangzhou.gov.cn/art/2023/12/1/art_1229734028_58951313.html'],
      ['杭州市人民政府', '杭州交通枢纽至西湖沿线换乘攻略', 'https://www.hangzhou.gov.cn/art/2024/4/28/art_812269_59096339.html'],
    ],
  },
  Q214855: {
    checked,
    address: '香港中环花园道 1 号（Bank of China Tower）',
    refs: [['中国银行（香港）', '中银大厦 · 地址、楼高与建筑设计', 'https://www.bochk.com/tc/aboutus/corpprofile/boctower.html']],
  },
  Q112640: {
    checked,
    address: '香港湾仔港湾道 18 号（Central Plaza）',
    access: '湾仔站和会展站都有带顶行人天桥通往大厦，从两站步行分别约 5 分钟和 3 分钟。',
    refs: [['中环广场管理有限公司', '港湾道地址、港铁站及行人天桥', 'https://www.centralplaza.com.hk/']],
  },
  Q17541: {
    checked,
    hours: '山顶缆车每日 07:30–23:00，凌霄阁摩天台 428 每日 08:30–22:00，公众假期照常。这是缆车和观景台的时间。',
    booking: '山顶缆车可在现场购票，或在官网购买当天至 30 天内的门票。八达通可在售票处购票，不能直接刷卡进闸。分时电子票须在指定时段抵达中环总站，仍需排队。门票售出不退，除缆车或摩天台暂停服务外，确认后不可改期。',
    mobility: { nursing: 'room', text: '山顶缆车设有无台阶通道。婴儿车须折叠后上车，折叠后宽度不得超过 66 厘米。凌霄阁设有育婴室，可向地面层顾客服务中心查询。' },
    luggage: { storage: false, text: '山顶缆车站和凌霄阁不提供行李寄存。缆车、凌霄阁和摩天台 428 内均不得使用三脚架或摄影灯。' },
    address: '山顶缆车山下总站：香港中环花园道 33 号',
    access: '可从港铁中环站步行前往花园道的山顶缆车总站。缆车单程约 6 分钟，另留候车时间。',
    refs: [
      ['山顶缆车及凌霄阁', '缆车站位置与开放时间', 'https://www.thepeak.com.hk/en/getting-to-the-peak/location'],
      ['山顶缆车有限公司', '缆车单程车程、线路长度与无台阶通道', 'https://www.thepeak.com.hk/en/heritage/history-of-the-peak-tram'],
      ['山顶缆车及凌霄阁', '网上与现场购票、退改期、婴儿车、育婴室和行李寄存规定', 'https://www.thepeak.com.hk/zh-hans/faq'],
    ],
  },
  Q57965: {
    checked,
    mobility: { wheelchair: 'available', stroller: 'available', nursing: 'room', text: '轮椅和婴儿车可在参观当天向工作人员询问借用，数量有限，轮椅不接受预约。4 层设有婴儿车停放区，观景台设有哺乳室。' },
    luggage: withLockers('晴空塔 4 层及东京晴空街道（Tokyo Solamachi）多处设有投币式寄存柜。'),
    duration: '带孩子参观时，塔方建议只去天望甲板预留约 1 小时，加上天望回廊约 1–1.5 小时。观景台通常不限停留时间，拥挤或电梯调度时须听从现场安排。',
    hours: skytreeHours,
    temporary: {
      from: '2026-12-13', until: '2026-12-13', timeZone: 'Asia/Tokyo',
      hours: '2026 年 12 月 13 日延长开放，09:00–22:00，21:00 最后入场。' + skytreeHours,
    },
    fee: '350 米天望甲板与 450 米天望回廊联票：15 岁及以上 3,000 日元起，6–14 岁 1,500 日元起，5 岁及以下免费。4 楼柜台或售票机购票另收每张 500 日元服务费。',
    booking: '可提前线上购票。只到天望甲板和同时前往天望回廊是两种不同的票。',
    refs: [
      ['东京晴空塔', '开放日历与散客最后入场时间', 'https://en.tokyo-skytree.jp/open-hours/'],
      ['东京晴空塔', '当日观景台与馆内设施时刻表', 'https://en.tokyo-skytree.jp/open-hours/day_hours/'],
      ['东京晴空塔', '个人票种与价格', 'https://www.tokyo-skytree.jp/en/ticket/individual/'],
      ['东京晴空塔', '亲子游览时长、停留限制、寄存柜、轮椅与婴儿车借用、哺乳室及观景台之间的通行方式', 'https://en.tokyo-skytree.jp/inquiry/faq/'],
    ],
  },
  Q183536: {
    checked,
    duration: '观景台在营业时间内不限停留时长，主观景台可参观至 23:00，顶层至 22:45。离开后不能凭原票再次入场。',
    booking: '门票可在网上或塔下 FootTown 一楼柜台购买，不接受电话订票。乘电梯请到一楼出示每人的票或二维码。想走外楼梯去主观景台，可从 FootTown 屋顶进入。',
    mobility: { nursing: 'room', changing: true, text: '从入口到主观景台电梯有无障碍通道。电梯到达主观景台二层，使用轮椅去一层请联系工作人员。婴儿车可在 FootTown 和主观景台使用，途中有楼梯。FootTown 一楼问讯处旁有婴儿车停放区，三楼有哺乳室，通常均为 09:00–22:30 开放。观景台没有哺乳室。部分卫生间设有换尿片台。' },
    hours: '150 米主观景台 09:00–23:00，22:30 最后入场。含 250 米顶层的 Top Deck Tour 为 09:00–22:45，22:15 最后入场。',
    fee: '成人主观景台票 1,500 日元。含主观景台和顶层的 Top Deck Tour 成人票线上 3,300 日元，窗口 3,500 日元。',
    refs: [
      ['东京铁塔', '观景台票种与营业时间', 'https://www.tokyotower.co.jp/fee/'],
      ['东京铁塔', '观景台停留时长、购票、入场和楼梯入口', 'https://www.tokyotower.co.jp/access/faq/'],
      ['东京铁塔', '无障碍通道与轮椅使用说明', 'https://www.tokyotower.co.jp/access/barrierfree/'],
      ['东京铁塔', '婴儿车使用与停放位置、哺乳室及换尿片台', 'https://www.tokyotower.co.jp/access/child/'],
    ],
  },
  Q653433: {
    checked,
    address: '东京都台东区上野公园 13-9',
    access: '从 JR 上野站或莺谷站步行约 10 分钟，从地铁上野站或根津站步行约 15 分钟。游客从正门入馆。馆内没有停车场。',
    mobility: { wheelchair: 'available', stroller: 'available', nursing: 'room', changing: true, text: '除表庆馆外，各展示馆咨询台可借轮椅和手杖。本馆和表庆馆入口坡道较陡，庭园茶室内轮椅无法进入。本馆咨询台还可借婴儿车，建议供 2 岁及以下儿童使用，数量有限。展厅拥挤时可能限制推车。正门广场、本馆地下一层和平成馆亲子区均有哺乳室。平成馆一楼有换尿片台和儿童更衣台，入口处有纸尿裤自动售货机。' },
    hours: tokyoMuseumHours,
    temporary: {
      from: '2026-12-13', until: '2027-01-01', timeZone: 'Asia/Tokyo',
      hours: tokyoMuseumHours + '2026 年 12 月 15 日检修闭馆，22–25 日仅开放法隆寺宝物馆和黑田纪念馆，26–31 日闭馆。2027 年 1 月 1 日 12:00–20:00 开放。',
    },
    fee: '综合文化展成人 1,000 日元、大学生 500 日元。高中及以下学生、未满 18 岁和年满 70 岁的观众凭证免费。特展另行定价，特展票含当天综合文化展。免费导览应用“トーハクなび”提供中文、日语、英语和韩语版本，可按主题选路线。',
    booking: '综合文化展可提前在线购票，购票之日起两个月内可在开放时段使用。普通团体参观综合文化展无需团体预约，可当天到正门售票处购票。学校团体及特展请另查入场要求。',
    luggage: withLockers('行李箱不能带入馆内。各展示馆设有随身物品寄存柜，放不下的物品请先向咨询台询问。'),
    refs: [
      ['东京国立博物馆', '临时闭馆日、展厅开放、行李箱限制、票价与交通', 'https://www.tnm.jp/modules/r_free_page/index.php?id=113&lang=en'],
      ['东京国立博物馆', '无障碍设施 · 寄存柜、轮椅、婴儿车和手杖借用', 'https://www.tnm.jp/modules/r_free_page/index.php?id=128'],
      ['东京国立博物馆', '团体参观 · 预约、购票及停车', 'https://www.tnm.jp/modules/r_free_page/index.php?id=126'],
      ['东京国立博物馆', '亲子参观 · 免票年龄、婴儿车、哺乳室与换尿片台', 'https://www.tnm.jp/modules/r_free_page/index.php?id=2670'],
      ['东京国立博物馆', '免费导览应用 · 支持中文的主题路线', 'https://www.tnm.jp/modules/r_free_page/index.php?id=2069'],
    ],
  },
  Q270983: {
    checked,
    hours: '常规参拜时间为每日 09:00–17:00，特殊展览期间可能调整。',
    fee: '普通参拜券 500 日元，小学生和初中生 300 日元。',
    refs: [['相国寺 · 金阁寺', '参拜时间、费用与交通', 'https://www.shokoku-ji.jp/en/kinkakuji/access/']],
  },
  Q221716: {
    checked,
    hours: kiyomizuHours,
    fee: '常规参拜费成人 500 日元，小学生和初中生 200 日元。持日本残障人士手册或疗育手册原件者，本人及 1 名陪同人员免参拜费。',
    temporary: {
      from: '2026-12-13', until: '2026-12-14', timeZone: 'Asia/Tokyo',
      hours: kiyomizuHours + '2026 年 12 月 14 日 12:30–15:30，因“今年的汉字”发布活动，奥之院部分区域的参拜可能受影响。',
    },
    mobility: { changing: true, text: '推婴儿车可从正面参拜路线左侧走无台阶通道到本堂。轮椅使用者可在轰门领取无障碍路线图，寺内不提供轮椅租借。无障碍卫生间可换尿片。' },
    booking: '除辅助犬外，宠物不能入寺。',
    access: '从京都站乘市公交 206 路可到五条坂，下车后步行约 10 分钟。寺院内没有停车场。',
    refs: [
      ['清水寺', '开闭门、夜间特别参拜和御朱印受理时间', 'https://www.kiyomizudera.or.jp/news/open-hour.php'],
      ['清水寺', '京都站公交、步行路线与周边停车场', 'https://www.kiyomizudera.or.jp/access.php'],
      ['京都综合观光案内所', '清水寺 · 常规参拜费（PDF）', 'https://global.kyoto.travel/resource/global/download/28-pdf.pdf'],
      ['清水寺', '参拜费减免、轮椅、婴儿车、换尿片与辅助犬须知', 'https://www.kiyomizudera.or.jp/faq.php'],
      ['清水寺', '12 月 14 日奥之院参拜提示', 'https://www.kiyomizudera.or.jp/news/attention-kanji.php', '2026-12-01'],
    ],
  },
  Q714828: {
    checked,
    address: '〒612-0882 京都市伏见区深草薮之内町 68',
    hours: '全年可昼夜参拜。祈祷服务 08:30–16:30，授予所 08:00–18:00。',
    duration: '按京都市旅游指南，包含稻荷山巡拜的行程约需 2 小时。',
    fee: '神社境内普通参拜免费。',
    access: '从京都站乘 JR 奈良线到稻荷站，出站即到；乘京阪本线则在伏见稻荷站下，向东步行约 5 分钟。',
    mobility: { text: '轮椅可通行至奥社，出发前请确认电梯运行时间。' },
    refs: [
      ['伏见稻荷大社', '铁路和公交到达方式', 'https://inari.jp/en/access/'],
      ['京都市观光协会', '参拜时间、服务窗口和巡山时长', 'https://ja.kyoto.travel/tourism/single01.php?category_id=7&tourism_id=448'],
      ['京都府观光联盟', '参拜费用、地址与无障碍路线', 'https://www.kyoto-kankou.or.jp/info_search/323'],
    ],
  },
  Q1202239: {
    checked,
    luggage: { text: '大件行李不能带入京都御所。' },
    hours: '周一、12 月 28 日至次年 1 月 4 日关闭。周一遇日本法定假日则开放，改为周二关闭。中文导览通常在 10:00、14:00 开始。',
    booking: '散客从清所门入内，无需事先申请。参加中文导览请在开始前到访客休息处集合，客满时安排可能调整。建筑内部不对游客开放。',
    duration: '中文导览约 50 分钟。',
    fee: '入内参观和现场导览均免费。',
    refs: [['日本宫内厅', '京都御所 · 开放日历、入口、行李与中文导览时长', 'https://kyoto-gosho.kunaicho.go.jp/en/visit']],
  },
  Q748040: {
    checked,
    hours: '延历寺东塔片区全年 09:00–16:00。西塔、横川片区 3–11 月 09:00–16:00，12 月至次年 2 月 09:30–16:00。15:45 停止受理参拜，风雪或法事期间可能调整。',
    fee: '延历寺东塔、西塔、横川三片区通票：成人 1,000 日元，初高中生 600 日元，小学生 300 日元。国宝殿另收费，分别为 500、300、100 日元。这些是寺院参拜费。',
    booking: '可在各参拜接待处购票，也可以提前购买电子票。使用折扣券需在付款时出示。',
    access: '乘坂本缆车可在延历寺站下车。从京都站乘比叡山巴士至延历寺巴士中心约 70 分钟，冬季该巴士和山内接驳巴士停运。',
    refs: [
      ['比叡山延历寺', '各片区参拜时间、通票和国宝殿票价', 'https://www.hieizan.or.jp/tickets/'],
      ['比叡山延历寺', '坂本缆车、京都方向巴士和冬季停运提示', 'https://www.hieizan.or.jp/access/'],
    ],
  },
  Q2859566: {
    checked,
    luggage: { text: '嵯峨野观光小火车允许携带行李箱。长宽高合计约 120 厘米以内的物品可免费携带，单边长度超过 1 米的物品不能上车。' },
    hours: templeHours + saganoHours,
    temporary: { until: '2027-01-02', timeZone: 'Asia/Tokyo', hours: templeHours + '2027 年 1 月 2 日法堂不开放。' + saganoHours },
    address: '天龙寺：京都市右京区嵯峨天龙寺芒之马场町 68',
    fee: '天龙寺庭园高中生及以上 500 日元、小学生和初中生 300 日元，学龄前儿童免费。参观寺内建筑另加 300 日元，法堂《云龙图》单独售票 500 日元。嵯峨野观光小火车另购票：散客单程成人 880 日元、儿童 440 日元，各区间同价。幼儿单独占座也需儿童票。',
    access: '从 JR 嵯峨岚山站步行约 13 分钟到天龙寺，穿过庭园从北门出寺可接竹林小径。观光小火车从 JR 站旁的红砖站房（小火车嵯峨站）到龟冈单程约 25 分钟。',
    mobility: { nursing: 'room', changing: true, text: '小火车岚山站更靠近竹林小径，但到站台约有 60 级台阶，使用轮椅或手杖的游客宜选嵯峨站。车上有两个轮椅位，买好预售票后须在官网聊天窗口提交乘车申请，确认后当天到窗口换票。婴儿车须折叠带到座位旁。嵯峨站的 19 世纪厅内有哺乳室，嵯峨、岚山和龟冈三站均有换尿片台。' },
    booking: '天龙寺庭园入口、主建筑入口和北门均设售票处。小火车散客票一般从乘车日前一个月的同日零时起在官网开售，一次最多订 8 人，往返需分开购买。除保津峡站外，各站窗口也出售数量有限的当日票。',
    refs: [
      ['天龙寺', '寺院开放时间、庭园票价、地址与交通', 'https://www.tenryuji.com/en/visit/'],
      ['天龙寺', '法堂《云龙图》开放日、最后入场与票价', 'https://www.tenryuji.com/en/unryuzu/index.html'],
      ['天龙寺', '曹源池庭园借景与北门至竹林路线', 'https://www.tenryuji.com/en/precincts/index.html'],
      ['嵯峨野观光铁道', '嵯峨站、岚山站与竹林小径', 'https://www.sagano-kanko.co.jp/en/station/'],
      ['嵯峨野观光铁道', '小火车购票日期、售票窗口、行李、轮椅位、婴儿车、哺乳室与换尿片台', 'https://www.sagano-kanko.co.jp/en/faq/'],
      ['嵯峨野观光铁道', '小火车运营日历、时刻与当日票', 'https://www.sagano-kanko.co.jp/en/train-info/'],
      ['嵯峨野观光铁道', '小火车单程票价、儿童票、网上订票和当日票开售时间', 'https://www.sagano-kanko.co.jp/en/ticket/'],
      ['嵯峨野观光铁道', '沿保津川的观光小火车 · 单程车程', 'https://www.sagano-kanko.co.jp/en/about/'],
    ],
  },
  Q130478: {
    checked,
    address: '香港中环皇后大道中 99 号（The Center）',
    access: '走到大厦地面层可找 H6 CONET 社区空间。这里连通机利文街、永安街等六条街巷，沿途的壁画描绘了大排档和花布摊等老街景。',
    refs: [
      ['香港特别行政区政府电影推广服务科', '中环中心 · 地址与外观', 'https://fpf.ccidahk.gov.hk/tc/location/detail.php?id=577'],
      ['香港特别行政区政府发展局', 'H6 CONET · 社区通道与街道壁画', 'https://www.devb.gov.hk/tc/home/my_blog/index_id_348.html', '2019-07-28'],
    ],
  },
  Q317034: {
    checked,
    hours: '截至核对日，天际 100 观景台正在翻新，重开时间尚未公布。此公告仅涉及观景台。',
    refs: [['天际 100 香港观景台', '观景台翻新公告', 'https://www.sky100.com.hk/en/']],
  },
  Q605959: {
    checked,
    booking: '到访前须确认已预约入园日期。可在到访前 90 天内凭有效门票、会员卡或换领凭证预约，名额按票种分配。入园当天需出示登记时使用的凭证。未满 14 岁入园、未满 7 岁乘坐游乐设施，均须有年满 16 岁的人陪同。',
    fee: '未满 3 岁的幼童免费，家长或监护人仍须预约。3–11 岁儿童和年满 60 岁的游客可用小童／长者票。具体票价按入园日期和票种查询。',
    mobility: { wheelchair: 'paid', stroller: 'paid', nursing: 'room', changing: true, text: '美国小镇大街市镇会堂旁的传统消防局可租园内用车。手动轮椅每天 60 港元，长者 30 港元，使用者体重上限 113 公斤。婴儿车每天 170 港元，先到先得，不接受预约。符合条件者凭香港有效「残疾人士登记证」原件，轮椅和婴儿车日租分别为 40 和 90 港元。两种车每辆每天另收可退押金 100 港元。自带婴儿车不得超过 92 × 132 厘米。美国小镇大街和灰熊山谷有免费婴儿护理室，可哺乳、换尿片。' },
    luggage: withLockers('任何带轮行李均不能入园，其他袋、盒和行李不得超过 56 × 36 × 23 厘米。园外港铁迪士尼站附近的迎乐路可寄存不限尺寸的行李，每件每天 150 港元。园内美国小镇大街的寄存柜为 45 × 35 × 43 厘米，每柜每天 150 港元，可多次取放。两处均只在乐园营业时段提供服务，寄存柜不能过夜。'),
    refs: [
      ['香港迪士尼乐园', '预约期限、入园凭证与幼童政策', 'https://www.hongkongdisneyland.com/zh-cn/faq/park/park-reservation'],
      ['香港迪士尼乐园', '门票种类、小童与长者票适用年龄', 'https://www.hongkongdisneyland.com/zh-cn/faq/tickets'],
      ['香港迪士尼乐园', '乐园规则 · 儿童陪同、入园行李与自带婴儿车尺寸限制', 'https://www.hongkongdisneyland.com/zh-cn/park-rules'],
      ['香港迪士尼乐园', '园外行李寄存、园内寄存柜位置、尺寸与收费', 'https://www.hongkongdisneyland.com/guest-services/luggage-valet-and-storage-lockers'],
      ['香港迪士尼乐园', '婴儿车租赁 · 租金、押金与归还要求', 'https://www.hongkongdisneyland.com/zh-cn/guest-services/stroller-rental'],
      ['香港迪士尼乐园', '手动轮椅租赁 · 租金、押金与体重限制', 'https://www.hongkongdisneyland.com/guest-services/wheelchair-rentals'],
      ['香港迪士尼乐园', '婴儿护理室 · 两处免费哺乳室及换尿片设施', 'https://www.hongkongdisneyland.com/zh-cn/guest-services/baby-care-center/'],
    ],
  },
  Q217475: {
    checked,
    hours: tseHours,
    temporary: {
      until: '2027-03-03', timeZone: 'Asia/Tokyo',
      hours: tseHours + '2026 年 12 月 29 日至 2027 年 1 月 4 日及 3 月 3 日暂停参观。',
    },
    booking: '散客自助参观无需预约，10 人及以上请提前联系。请从西入口进入。可用手机收听中文语音导览，馆内不提供无线网络。',
    luggage: withLockers('行李箱、登机箱等大件行李不能带入。访客入口有少量寄存柜。'),
    fee: '参观 TSE Arrows 展示区及手机语音导览免费。',
    mobility: { text: '可使用轮椅参观，部分区域轮椅无法进入。设有无障碍卫生间。' },
    access: '东西线茅场町站 11 号口、浅草线日本桥站 D2 口步行约 5 分钟。日比谷线茅场町站 7 号口步行约 7 分钟。',
    refs: [
      ['日本交易所集团', '东京证券交易所 · 到访须知、行李限制、预约与暂停参观日历', 'https://www.jpx.co.jp/english/corporate/learning/tour/arrows/index.html', '2025-09-24'],
      ['日本交易所集团', '参观费用、寄存柜及无障碍设施', 'https://www.jpx.co.jp/english/corporate/learning/tour/arrows/04.html', '2023-06-26'],
      ['日本交易所集团', '东京 · 车站出口与参观入口', 'https://www.jpx.co.jp/english/corporate/about-jpx/access/index.html', '2026-05-21'],
    ],
  },
  Q418096: {
    checked,
    hours: '秋叶原电器街周日步行区通常在 4–9 月 13:00–18:00、10 月至次年 3 月 13:00–17:00 实施车辆管制，遇恶劣天气可能取消。各店营业时间不同。',
    refs: [['东京官方旅游指南 GO TOKYO', '秋叶原电器街 · 周日步行区、交通与天气影响', 'https://www.gotokyo.org/en/spot/55/index.html']],
  },
  Q1030463: {
    checked,
    address: '东京都新宿区西新宿 1-7-3',
    access: '从东京新宿站西口方向步行约 2 分钟，地下街可直通校舍。',
    refs: [['东京 Mode 学园', '虫茧大厦 · 校舍位置与地铁通道', 'https://www.mode.ac.jp/tokyo/access']],
  },
  Q482485: {
    checked,
    hours: '09:00 开门，11 月至次年 2 月 17:00 关闭，3–5 月和 9–10 月 18:00 关闭，6–8 月 18:30 关闭。提前 1 小时停止入场，周二休息。',
    fee: '19–64 岁外国游客普通票 3,000 韩元。传统或日常韩服均可免票，须按规定搭配韩服上衣和裙子或裤子，仅穿韩式长袍不符合条件。',
    refs: [
      ['韩国观光公社', '景福宫 · 到访信息', 'https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=87740'],
      seoulGuide,
      hanbok,
    ],
  },
  Q477157: {
    checked,
    hours: '宫殿区 09:00 起开放。11 月至次年 1 月 17:30 关闭，2–5 月和 9–10 月 18:00 关闭，6–8 月 18:30 关闭。提前 1 小时停止入场，周一休息。',
    fee: '宫殿区普通票 3,000 韩元，按规定穿全套韩服可免宫殿区门票。后苑另收费，成人 5,000 韩元，儿童 2,500 韩元。',
    booking: '后苑分时段限额参观，开放时间与宫殿区不同。想游览后苑需另外选场次和购票。',
    refs: [
      ['韩国观光公社', '昌德宫与后苑 · 分区票价', 'https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=94399'],
      seoulGuide,
      hanbok,
    ],
  },
  Q494577: {
    checked,
    hours: '自 2025 年 8 月 1 日起暂停面向公众的参观。韩国旅游发展局公告未列明恢复日期。',
    booking: '暂停期间请勿沿用旧攻略中的网上预约和现场申请方式。周边街道与青瓦台园区的开放范围不同。',
    address: '首尔特别市钟路区青瓦台路 1 号（서울특별시 종로구 청와대로 1）',
    refs: [['韩国旅游发展局', '青瓦台暂停参观公告与地址', 'https://chinese.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=228159', '2025-06-19']],
  },
  Q465345: {
    checked,
    hours: '周一关闭。首尔旅行指南列明常规时间 09:00–18:00，提前 10 分钟停止入场。韩国旅游发展局中文页另列 6–8 月延至 18:30、12 月至次年 2 月提前至 17:30 关闭，冬季建议在 17:20 前到场。',
    fee: '免费参观。',
    address: '首尔特别市中区世宗大路 40 号',
    access: '也可从地铁 4 号线会贤站 5 号出口或首尔站 4 号出口步行前往。',
    refs: [
      ['韩国旅游发展局', '崇礼门 · 分季开放时间、地址和免费入场', 'https://chinese.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=111297'],
      ['首尔观光财团', '首尔旅行指南 · 崇礼门站口与停止入场时间（PDF）', 'https://english.visitkorea.or.kr/public/contents/region/ENG/Seoul_TravelGuide_ENG.pdf'],
    ],
  },
  Q490497: {
    checked,
    hours: '09:00 开放，2–5 月和 9–10 月 18:00 关闭，6–8 月 18:30 关闭，11 月至次年 1 月 17:30 关闭。提前 1 小时停止入场。周二休息，遇假日顺延至下一工作日。',
    fee: '普通参观票 1,000 韩元。',
    access: '地铁 1、3 或 5 号线至钟路三街站，从 11 号出口步行约 5 分钟。',
    refs: [
      ['韩国观光公社', '宗庙 · 开放日历和入场费', 'https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=94412'],
      ['韩国观光公社', '韩国世界遗产指南 · 宗庙交通', 'https://english.visitkorea.or.kr/web_book/unesco_eng/index.html'],
    ],
  },
  Q494407: {
    checked,
    address: '137 Seobinggo-ro, Yongsan-gu, Seoul 04383',
    hours: '通常每日 09:30–17:30，周三和周六延长至 21:00。闭馆前 30 分钟停止入场。元旦、农历正月初一和中秋节闭馆。常设展厅和特展厅通常于 3、6、9、12 月的第一个周一闭馆。',
    fee: '常设展厅和儿童博物馆免费，部分特展收费。',
    booking: '儿童博物馆分场次预约，凭预约确认入场。',
    duration: '儿童博物馆每场 80 分钟，每天 5 场，分别于 09:30、11:00、13:00、14:30、16:00 开始。',
    mobility: { wheelchair: 'free', stroller: 'free', text: '中央大厅可免费借用轮椅和婴儿车，婴儿车限体重不超过 15 公斤的儿童使用。' },
    luggage: withLockers('博物馆商店和儿童博物馆前设有寄存柜。大门西侧另有免费衣物寄存处。'),
    refs: [
      ['韩国国立中央博物馆', '入馆时间与参观费用', 'https://www.museum.go.kr/ENG/main/index.do'],
      ['韩国国立中央博物馆', '闭馆日、儿童馆预约与每场时长、寄存柜、轮椅和婴儿车', 'https://www.museum.go.kr/ENG/contents/E0101010000.do'],
    ],
  },
  Q40129: {
    checked,
    access: '想沿水边散步，可用滨海艺术中心和滨海湾金沙作为两处定位点。要看擎天树，目的地请选金沙旁边的滨海湾花园。',
    refs: [['新加坡市区重建局', '滨海湾 · 滨水建筑及花园位置', 'https://www.ura.gov.sg/place-management/placemaking/marina-bay/']],
  },
  Q1421994: {
    checked,
    access: '想远眺南部海岸和离岸岛屿，可乘地铁到 HarbourFront 站，在 Seah Im 熟食中心停车场入口附近找 Marang Trail。沿约 700 米的步道和台阶登上花柏山，约需 15 分钟。',
    refs: [['新加坡国家公园局', '花柏山公园 · 南部海岸观景点、地铁和步道', 'https://www.nparks.gov.sg/visit/parks/park-detail/mount-faber-park']],
  },
  Q3046409: {
    checked,
    hours: '植物园每天 05:00–24:00 开放。国家胡姬花园 08:30–19:00，18:00 停止售票和入园。',
    fee: '植物园免费，国家胡姬花园单独收费。胡姬花园成人标准票 15 新元，本地成人票 5 新元，未满 12 岁免费。',
    access: '去武吉知马入口可坐地铁到 Botanic Gardens 站；去东陵入口可坐到 Napier 站。两处入口在园区不同方向。',
    refs: [['新加坡国家公园局', '植物园入口、开放时间与胡姬花园票价', 'https://sbg.nparks.gov.sg/visit/general-info/']],
  },
  Q630135: {
    checked,
    luggage: withLockers('Golden Garden、The Canopy 和 Floral Fantasy 设有电子寄存柜，按大小每次 4、6 或 8 新加坡元，限用 2 元纸币。开放时间为 05:00 至次日 02:00，最长租用 21 小时，凌晨 2 点清柜。'),
    mobility: { wheelchair: 'paid', nursing: 'room', text: '需要轮椅可在 Arrival Gift Shop、The Canopy 或 Floral Fantasy 售票处租借，每天 2 新加坡元，须在 20:30 前归还。哺乳室设在 Golden Garden 问讯处附近、花穹入口附近的 The Canopy、云雾林内、奇幻花园礼品店内、儿童花园及 The Meadow。' },
    hours: gardensHours,
    fee: '擎天树丛（Supertree Grove）地面区域常规入场免费。此处的免费范围不含树顶观景台等独立项目。',
    temporary: {
      from: '2026-11-27', until: '2027-01-03', timeZone: 'Asia/Singapore',
      hours: gardensHours + '2026 年 11 月 27 日至 2027 年 1 月 3 日，擎天树丛与大草坪每天 17:30–23:00 暂停普通入场。树顶观景台 09:00–17:00、18:30–22:00 开放，提前半小时停止入场，晚场还需圣诞活动票。灯光秀常规场次为 19:45 和 20:45。',
      fee: '擎天树丛地面区域平时免费。圣诞活动期间（至 2027 年 1 月 3 日）每日 17:30–23:00 进入活动区需要 Christmas Wonderland 门票。没有活动票也可从植物世界（World of Plants）看灯光秀。',
    },
    refs: [
      ['滨海湾花园', '各区域开放与维护日历', 'https://www.gardensbythebay.com.sg/en/plan-your-visit/opening-hours.html'],
      ['滨海湾花园', '擎天树丛 · 常规免费范围、圣诞活动与灯光秀观赏点', 'https://www.gardensbythebay.com.sg/en/things-to-do/attractions/supertree-grove.html'],
      ['滨海湾花园', '节庆期间树顶观景台分段开放时间与灯光秀安排', 'https://www.gardensbythebay.com.sg/en/plan-your-visit/itinerary-planner.html'],
      ['滨海湾花园', '行李寄存柜、收费、轮椅租借与哺乳室位置', 'https://www.gardensbythebay.com.sg/en/plan-your-visit/amenities-and-services.html'],
    ],
  },
  Q752407: {
    checked,
    hours: '每天 10:00–22:00，21:30 最后入场，公共假日照常开放。',
    fee: '普通票成人 46 新元，儿童 28 新元，未满 3 岁免费。28 新元的长者票仅适用于当地居民。普通票含 Time Capsule 展览和共享观景舱一圈。',
    duration: '摩天轮转一圈约 30 分钟，参观 Time Capsule 展览的时间另算。',
    booking: '普通乘坐无需预约具体时段。可在一楼售票处购票，已网购的游客可持电子票直接到一楼入口。空中用餐等体验另有集合时间和地点。',
    address: '30 Raffles Avenue, Singapore 039803',
    refs: [
      ['新加坡摩天观景轮', '开放时间与登舱须知', 'https://www.singaporeflyer.com/en/plan-your-visit'],
      ['新加坡摩天观景轮', '普通票价、长者票适用范围与地址', 'https://www.singaporeflyer.com/en'],
      ['新加坡摩天观景轮', '普通票包含的展览与乘坐时长', 'https://www.singaporeflyer.com/en/ticket/singapore-flyer-ticket'],
      ['新加坡摩天观景轮', '幼儿免票、现场购票和登舱地点', 'https://www.singaporeflyer.com/en/faqs'],
    ],
  },
  Q2709506: {
    checked,
    mobility: { wheelchair: 'free', stroller: 'available', nursing: 'room', changing: true, text: '入口接待处和上下车点可免费借轮椅，先到先得。部分园内游览车设有轮椅位。园方也提供婴儿车租借。另有儿童拖车，每辆 18 新元，限两名儿童、合计不超过 35 公斤。正门、KidzWorld 和爬行动物区（Reptile Kingdom）都有哺乳室和换尿片设施，阿明餐厅等处也可换尿片。' },
    luggage: { text: '动物园指南指引游客去相邻的河川生态园（River Wonders）入口广场使用寄存柜。中柜前 3 小时 12 新元，之后每小时 4 新元；特大柜前 3 小时 18 新元，之后每小时 6 新元。超时不足一小时按一小时计。' },
    duration: '园方的 11 个看点路线预计约 4 小时，包括非洲动物区、脆弱森林和儿童区等。可以先按想看的动物和表演时间挑选停留点。',
    booking: '动物喂食体验须单独预订，园方建议提前选好时段。',
    hours: '每日 08:30–18:00，17:00 最后入园。夜间野生动物园是另一处园区。',
    fee: '非新加坡居民单园票：成人 49 新元，3–12 岁儿童 34 新元，含税和园内游览车。未满 3 岁儿童由持同一园区门票、年龄超过 21 岁的成人陪同可免费入园。本地居民持 WildPass 另有优惠。',
    access: '从地铁 Khatib 站 A 口换乘 M2 接驳车到万态东区（Mandai Wildlife East）。也可从 Ang Mo Kio 或 Springleaf 站转乘 138 路，到 Singapore Zoo 站下车。',
    refs: [
      ['万态野生动物世界', '新加坡动物园 · 开放与最后入园时间', 'https://www.mandai.com/en/singapore-zoo.html'],
      ['万态野生动物世界', '新加坡动物园单园票 · 居民与游客票价、儿童陪同条件', 'https://www.mandai.com/en/tickets-and-passes/single-attractions/singapore-zoo.html'],
      ['万态野生动物世界', '新加坡动物园 · 11 个看点、路线时长与喂食体验预订', 'https://www.mandai.com/en/plan-your-visit/itinerary/singapore-zoo-too-wild-to-miss.html'],
      ['万态野生动物世界', '地铁接驳与东西区下车站点', 'https://www.mandai.com/en/plan-your-visit/getting-to-and-around/getting-to-mandai-wildlife-reserve.html'],
      ['万态野生动物世界', '新加坡动物园 · 免费轮椅、婴儿车、哺乳室、换尿片设施与邻近寄存柜收费', 'https://www.mandai.com/en/plan-your-visit/know-before-you-go/singapore-zoo.html'],
    ],
  },
  Q745016: {
    checked,
    hours: '每天 09:00–22:00，含公共假日。户外 Sky Terrace 是否开放取决于天气。',
    access: '从正门到塔楼大堂有免费接驳车，通常 08:30–22:00 每 15 分钟一班，天气不佳时可能调整。',
    booking: '可在官网、现场自助机或售票柜台购票，已购票不退款。请先确认想去的观景区当日是否开放。',
    refs: [['吉隆坡塔', '开放时间、接驳车和购票须知', 'https://kltower.com/faq']],
  },
  Q118214: {
    checked,
    address: 'Menara TM, Jalan Pantai Baharu, 50672 Kuala Lumpur',
    refs: [['马来西亚电讯', '吉隆坡 Menara TM 大厦 · 所在街道与邮编', 'https://www.tm.com.my/corporate/corporate-contact']],
  },
  Q687629: {
    checked,
    access: '搭乘 KTM Komuter 通勤列车到 Batu Caves 站，步行约 5 分钟到黑风洞。',
    refs: [['马来西亚旅游局', '黑风洞 · 火车与公交路线', 'https://www.malaysia.travel/explore/batu-caves']],
  },
  Q1972305: {
    checked,
    access: '在阿索克一带会合，可以用素坤逸路 19 巷 88 号的 Terminal 21 商场作地标。地图上认准 Asok 分店。',
    refs: [['Terminal 21 Asok', '素坤逸路 · 阿索克商场地址', 'https://www.terminal21.co.th/asok/contactus/en']],
  },
  Q873769: bangkokPalace, Q1045876: bangkokPalace,
  Q724970: {
    checked,
    hours: '泰国国家旅游局的黎明寺景点页列明每日 08:00–18:00 开放。',
    fee: '外国游客成人票 200 泰铢。',
    address: '34 Arun Amarin Road, Wat Arun, Bangkok Yai, Bangkok',
    booking: templeDress,
    refs: [
      ['泰国国家旅游局', '黎明寺 · 每日开放时间和外籍成人票', 'https://www.tourismthailand.org/Attraction/wat-arun-ratchawararam-ratchawaramahawihan'],
      bangkokTemples,
    ],
  },
  Q2165719: {
    checked,
    address: '69 Rama V Road, Dusit, Bangkok 10300',
    booking: templeDress,
    refs: [bangkokTemples],
  },
  Q1059910: {
    checked,
    hours: '寺方参观页标注 08:00–19:30，首页标注 08:30–19:30。若计划一早入寺，建议按 08:30 安排。',
    fee: '外国游客参观票 300 泰铢，身高不足 120 厘米的儿童免费。',
    access: '寺院紧邻大皇宫。从湄南河对岸的黎明寺码头可搭摆渡船到 Tha Tien 码头，再步行前往卧佛寺。',
    refs: [
      ['曼谷卧佛寺', '参观计划与票价', 'https://www.watpho.com/en/contact/plan'],
      ['曼谷卧佛寺', '乘船和公交路线', 'https://www.watpho.com/en/contact/trip'],
      ['曼谷卧佛寺', '开放时间和外国游客票价公告', 'https://www.watpho.com/en/home'],
    ],
  },
  Q206219: {
    checked,
    hours: '日间每天 08:00–17:00 开放。夜游另有场次，须单独确认。',
    address: '19C Hoàng Diệu, Ba Đình, Hà Nội',
    fee: '升龙皇城中心区日间参观，本国和国际游客均为每人每次 100,000 越南盾。',
    booking: '可线上购票，也可到现场自助售票机购票。机构、旅行社和学校组织团体参观，管理方建议提前电话登记。',
    access: '汽车、摩托车和自行车须停在黄耀街 19C 号的指定停车区。步行参观可从河内旗台出发，依次看端门、敬天殿遗址、后楼和北门。',
    refs: [
      ['升龙皇城遗产保护中心', '河内升龙皇城中心区 · 开放时间、地址、门票与团队登记', 'https://hoangthanhthanglong.vn/en/ticket-price/', '2024-12-31'],
      ['升龙皇城遗产保护中心', '参观路线与停车规定', 'https://hoangthanhthanglong.vn/en/visiting-regulations/'],
      ['升龙皇城遗产保护中心', '网上购票、自助售票机与语音讲解', 'https://hoangthanhthanglong.vn/en/thang-long-imperial-citadel-pioneers-digital-technology-in-heritage-conservation-and-promotion/', '2026-07-30'],
      ['升龙皇城遗产保护中心', '从河内旗台到北门的游览路线', 'https://hoangthanhthanglong.vn/en/bac-mon-a-witness-to-the-history-of-thang-long/', '2026-08-18'],
    ],
  },
  Q171857: {
    checked,
    hours: '每天从日出开放至日落。周五也可入堡参观。',
    fee: '外国游客通常 650 印度卢比，周五 600 卢比；印度本国游客通常 50 卢比，周五 40 卢比。未满 15 岁免费。',
    booking: '参观时请随身携带身份证件。联游泰姬陵时，旅游局另列有参观泰姬陵后的票价，可在购票前核对。',
    refs: [['北方邦旅游局', '阿格拉堡 · 日间开放与周五票价', 'https://www.tajmahal.gov.in/agrafort.aspx'], agraFees],
  },
  Q179046: {
    checked,
    hours: '遗址从日出开放至日落，具体时刻随季节变化。',
    fee: '普通外籍游客 610 印度卢比，周五 600 卢比；印度本国游客通常 50 卢比，周五 40 卢比。未满 15 岁免费。',
    refs: [
      ['北方邦旅游局', '法塔赫布尔西格里 · 开放时间与门票', 'https://www.tajmahal.gov.in/fatehpur-sikri.aspx'],
      agraFees,
    ],
  },
  Q874234: {
    checked,
    temporary: {
      from: '2026-11-03', until: '2027-03-31', timeZone: 'Asia/Ho_Chi_Minh',
      hours: '2026 年 11 月 3 日恢复参观。冬季至 2027 年 3 月 31 日，周二至周四 08:00–11:00，周末及开放的公共假日 08:00–11:30。一般周一、周五不开放，农历正月初一例外。',
    },
    access: '如想先看广场升旗，冬季为 06:30，夏季为 06:00。升旗时间与纪念堂入场时间不同。',
    refs: [hanoiVisit],
  },
  Q864758: {
    checked,
    access: '参观完胡志明纪念堂后，可接着走到主席府历史遗址区，游览胡志明高脚屋和鱼池。各处有各自的开放安排。',
    refs: [hanoiVisit],
  },
  Q1151254: {
    checked,
    access: '想去玉山祠，可沿湖边步道找红色的栖旭桥（Thê Húc）。',
    refs: [['越南国家旅游局', '河内 · 还剑湖、玉山祠与湖滨步道', 'https://vietnam.travel/place-to-go/red-river-delta/ha-noi/']],
  },
  Q1202019: {
    checked,
    hours: '河内文庙日间每天 08:00–17:00 开放。周三、周六和周日另有 18:30–22:00 的夜游项目。',
    fee: '日间普通成人票 70,000 越南盾。在越南学校就读的学生持学生证可购 35,000 越南盾优惠票，未满 16 岁免费。夜游单独计价。',
    refs: [['河内文庙与国子监', '日间开放、夜游时段、门票与优惠条件', 'https://vanmieu.gov.vn/vi']],
  },
  Q609140: {
    checked,
    address: 'Plot E6, Cau Giay New Urban, Yen Hoa Ward, Hanoi',
    access: '从河内市中心出发约 7 公里。导航可用 Keangnam Hanoi Landmark Tower，距国家会议中心约 2.2 公里。',
    refs: [['Landmark72', '河内地标塔 72 · 地址和周边地标距离', 'https://landmark72.com/']],
  },
  Q1356818: {
    checked,
    address: 'Masjid Negara, Jalan Perdana, 50480 Kuala Lumpur',
    refs: [['马来西亚国家清真寺', '清真寺地址与联络方式', 'https://masjidnegara.gov.my/ms/']],
  },
  Q7969454: {
    checked,
    hours: 'The View at 118 观景台官网列出的常规时段为每日 10:00–22:00，21:00 最后入场。请先在票务页确认所选日期是否有场次。',
    address: '观景台入口：118 Mall, Lower Ground (LG), Merdeka 118 Precinct, 50118 Kuala Lumpur',
    access: '乘 MRT 到 Merdeka 站，车站直通 118 Mall。乘单轨列车可在 Maharajalela 站下车，乘轻轨则选 Plaza Rakyat 站。',
    refs: [
      ['默迪卡 118 园区', 'The View at 118 · 观景台入口、时段与最后入场', 'https://merdeka118.com/attractions/view-at-118/'],
      ['默迪卡 118 园区', '轨道交通、停车及上下客地点', 'https://merdeka118.com/experience/visit'],
    ],
  },
  Q83063: {
    checked,
    hours: '周二至周日及公共假日通常 09:00–22:30，21:30 最后入场。每月第 2、4、5 个周一通常 09:00–20:00，19:00 最后入场。遇节日、补假或特别闭馆日请查当月日历。',
    fee: '国际游客普通票（以下均为马来西亚林吉特，依次为工作日 / 周末）：成人（13–60 岁）日间 127 / 137，晚间 157 / 167；61 岁及以上日间 88 / 96，晚间 113 / 119；儿童日间 65 / 69，晚间 85 / 90。马来西亚公民持 MyKad 的成人票日间 42 / 45，晚间 59 / 63。优先入场票另计。',
    booking: '按日期和时段售票。请下载电子票，至少提前 15 分钟到入口报到。错过时段可能无法入场，也不能退款。未满 12 岁须有成人陪同。',
    access: '从 KL Sentral 可直接转乘格拉那再也线（Kelana Jaya Line）。双塔参观接待处在 Lower Ground 层。',
    refs: [
      ['吉隆坡双峰塔', '开放时间、分人群价目表及报到要求', 'https://www.petronastwintowers.com.my/plan-your-visit/admission-ticketing'],
      ['吉隆坡双峰塔', '轨道交通换乘和参观入口', 'https://www.petronastwintowers.com.my/plan-your-visit/getting-here'],
    ],
  },
  Q416646: {
    checked,
    hours: '阿克巴陵每天从日出开放至日落。',
    fee: '阿克巴陵普通外籍游客门票 310 印度卢比，周五 300 卢比。印度本国游客通常 30 卢比，周五 25 卢比。未满 15 岁免门票。当地政府另列外籍游客 ADA 通行费，周五免收；同日已在其他适用古迹缴费可出示凭证。',
    access: '可乘市内公交、机动三轮车或出租车前往，入口设售票处。',
    refs: [
      ['阿格拉区政府', '锡坎德拉阿克巴陵 · 开放、交通及通行费', 'https://agra.nic.in/tourist-place/akbars-tomb-sikandra/'],
      agraFees,
    ],
  },
  Q1318766: {
    checked,
    hours: '每天从日出开放至日落。',
    fee: '国柱陵普通外籍游客门票 310 印度卢比，周五 300 卢比。印度本国游客通常 30 卢比，周五 25 卢比。未满 15 岁免门票。当地政府另列外籍游客 ADA 通行费，周五免收；同日已在其他适用古迹缴费可出示凭证。',
    access: '从阿格拉堡过亚穆纳河，沿通往阿里格尔的公路前往，距离约 4 公里。可乘机动三轮车或出租车，入口设售票处。',
    refs: [
      ['阿格拉区政府', '国柱陵 · 开放、交通及通行费', 'https://agra.nic.in/tourist-place/tomb-of-itimad-ud-daulah-baby-taj/'],
      agraFees,
    ],
  },
  Q845182: {
    checked,
    address: 'Emirates Towers, Sheikh Zayed Road, Dubai（办公塔）',
    access: '在双塔附近会合，可以用连接两座楼的商业步行街 The Boulevard 作地标。',
    refs: [['朱美拉酒店集团', '阿联酋双塔 · 办公楼、酒店和步行街的位置（PDF，第 3–4 页）', 'https://mediahub.jumeirah.com/wp-content/uploads/2025/08/03265e8a3a31ce93447f371f06a12582.pdf']],
  },
  Q1470076: {
    checked,
    address: 'Trade Centre First, Sheikh Zayed Road, Dubai（主楼地块 335-112）',
    refs: [['设计事务所 Al Hashemi', '蔚蓝大厦 · 主楼和两座停车楼的地块位置', 'https://www.alhashemi.ae/blue-tower']],
  },
  Q648338: {
    checked,
    access: '乘迪拜地铁到 Financial Centre 站，出站后步行至 Rose Rayhaan by Rotana 酒店所在的塔楼。',
    refs: [['Rotana 酒店集团', '玫瑰大厦所在酒店 · 位置和交通', 'https://www.rotana.com/rayhaanhotelandresorts/unitedarabemirates/dubai/roserayhaanbyrotana']],
  },
  Q179839: {
    checked,
    access: '从塔克西姆广场出发，往 Yenikapı 方向乘两站即到 Haliç。沿海湾继续游览，可在这里换乘往返 Eminönü 和 Alibeyköy 的 T5 路电车。',
    refs: [['伊斯坦布尔地铁', 'M2 线 · 金角湾桥上车站与 T5 线换乘', 'https://www.metro.istanbul/en/Hatlarimiz/HatDetay?hat=M2']],
  },
  Q4484: {
    checked,
    access: '乘车过桥可从欧洲一侧的 Zincirlikuyu 站乘 34Z 路往 Söğütlüçeşme 方向，下一站就是亚洲一侧的 15 Temmuz Şehitler Köprüsü 站。马拉松期间留意临时改道公告。',
    refs: [
      ['伊斯坦布尔公交 İETT', '34Z 路 · 两岸站点及行车方向', 'https://iett.istanbul/RouteDetail?hkod=34Z&routename=zincirlikuyu-sogutlucesme'],
      ['伊斯坦布尔公交 İETT', '2026 年跨洲马拉松期间的临时调整示例', 'https://iett.istanbul/Announcement/Detail/3347', '2026-10-30'],
    ],
  },
  Q178643: {
    checked,
    access: '到达苏莱曼尼耶街区后，可以沿集市走到清真寺建筑群，再在周围的街巷寻找传统木屋。这里的学校、浴室和陵墓也属于同一组历史建筑。',
    refs: [['联合国教科文组织世界遗产中心', '伊斯坦布尔历史区 · 苏莱曼尼耶街区的范围与建筑', 'https://whc.unesco.org/en/list/356/']],
  },
  Q80541: {
    checked,
    hours: '4–9 月 08:30–19:00，10 月至次年 3 月 08:30–17:00，关闭前 30 分钟停止入场。周五 14:30 起接待游客。每天午间和下午礼拜的宣礼前 30 分钟至礼拜结束后 15 分钟暂停参观。',
    fee: '免费参观。',
    booking: '庭院和室内都须按礼拜场所要求着装，可在借衣处借用衣物并原处归还。参观区和礼拜区分开。',
    mobility: { text: '婴儿车不能带入清真寺室内。' },
    address: 'At Meydanı No:7, 34122 Sultanahmet, Fatih, İstanbul',
    refs: [
      ['苏丹艾哈迈德清真寺保护协会', '游客时段、礼拜期间暂停参观和免费入场', 'https://sultanahmetcami.org/sayfa.php?s=ziyaretci-rehberi'],
      ['苏丹艾哈迈德清真寺保护协会', '参观规则 · 借用衣物与婴儿车', 'https://sultanahmetcami.org/sayfa.php?s=ziyaretci-kurallari'],
    ],
  },
  Q12495: {
    checked,
    hours: 'At the Top 银票（124、125 层）票务页列出每日 10:00–21:00，20:15 最后入场。运营方总览的时段更长，订票时按所选日期、楼层和票面时间安排行程。',
    fee: '124、125 层银票的官方票务页标价 189 阿联酋迪拉姆，未满 3 岁免费。运营方总览列出的银票起价为 199 迪拉姆，请以所选场次为准。148 层及更高楼层另有票种。',
    booking: '银票只在票面日期和时间有效。儿童票须和成人票一起购买，16 岁及以下须全程由成人陪同。',
    luggage: { storage: true, text: '参观 At the Top 观景台时，大件行李和婴儿车须寄存。' },
    address: 'At the Top 游客入口：Dubai Mall，LG 层 LG-089，Downtown Dubai',
    refs: [
      ['哈利法塔 At the Top', '银票 · 124、125 层开放时段、票价、入场要求与行李寄存', 'https://ticket.atthetop.ae/experiences/at-the-top-burj-khalifa'],
      ['伊玛尔集团', '哈利法塔观景台 · 商场入口与分层票种概览', 'https://www.emaar.com/en/at-the-top-burj-khalifa'],
    ],
  },
  Q140673: {
    checked,
    access: '从德伊勒老市场码头（Deira Old Souq）乘传统机动木船 Abra 到 Bur Dubai 码头，也可以从 Al Sabkha 码头到 Dubai Old Souq 码头。',
    fee: '以上两条传统机动木船线路每人每次 1 阿联酋迪拉姆，现金支付。这是过河船费，其他船型票价不同。',
    refs: [['迪拜道路与交通管理局', '迪拜河 · 传统机动木船的两岸码头、票价与支付方式', 'https://www.rta.ae/wps/portal/rta/ae/public-transport/marine/about-marine']],
  },
  Q1049027: {
    checked,
    access: '可乘迪拜地铁到 Emirates Towers 站，车站与酒店相连。酒店也有通往未来博物馆的通道。',
    refs: [['朱美拉酒店集团', '朱美拉阿联酋酒店 · 地铁连接与周边地标', 'https://www.jumeirah.com/en/stay/dubai/jumeirah-emirates-towers']],
  },
  Q1050042: {
    checked,
    address: 'Durbar Marg, Kathmandu',
    booking: '博物馆只从 Gaurishankar 门入场，可留意门上的木雕。参观区域包括主宫、后方的 Tribhuwan Sadan 和国王曾居住的 Shree Sadan。',
    refs: [['尼泊尔旅游局', '纳拉扬希蒂王宫博物馆 · 入口与三处参观区', 'https://ntb.gov.np/en/narayanhiti-palace-museum']],
  },
  Q6122177: {
    checked,
    fee: '中国游客每人 1,000 尼泊尔卢比，含特里布万博物馆；未满 10 岁免费。这是加德满都王宫广场的票价，帕坦和巴克塔普尔另计。',
    refs: [nepalFees],
  },
  Q1062150: {
    checked,
    fee: '中国游客每人 300 尼泊尔卢比，南亚区域合作联盟成员国游客 100 尼泊尔卢比。',
    refs: [nepalFees],
  },
  Q889902: {
    checked,
    fee: '中国游客每人 400 尼泊尔卢比，未满 10 岁免费。',
    refs: [nepalFees],
  },
  Q12946982: {
    checked,
    fee: '中国游客每人 200 尼泊尔卢比，未满 10 岁免费。',
    access: '登山的石阶较陡。想少走台阶，可选择沿公路乘车至接近山顶处。',
    refs: [nepalFees, ['尼泊尔旅游局', '斯瓦扬布佛塔 · 上山方式', 'https://ntb.gov.np/en/swayambhunath']],
  },
  Q380384: {
    checked,
    fee: '中国游客每人每次 1,000 尼泊尔卢比。购票不代表可进入主庙。',
    booking: '主庙建筑群仅向印度教徒开放，其他游客可以从巴格马蒂河对岸观看。',
    access: '也可乘小巴或三轮车到 Gaushala，再步行到寺庙附近。',
    refs: [nepalFees, ['尼泊尔旅游局', '帕斯帕提那寺 · 开放范围与交通', 'https://ntb.gov.np/en/pashupatinath']],
  },
  Q45957: {
    checked,
    address: 'Netaji Subhash Marg, Lal Qila, Chandni Chowk, Delhi 110006',
    hours: '周一闭馆。普通参观时段为日出至日落，日落后仅限声光演出观众。演出另有场次。',
    fee: delhiFee,
    temporary: delhiPass,
    refs: [
      ['印度考古局', '红堡 · 常规票价及古迹介绍', 'https://asi.nic.in/pages/WorldHeritageRedFort'],
      delhiPassNotice,
      ['印度双年展', '红堡 · 地址及通票入口', 'https://indiabiennale.culture.gov.in/venues/037a989e-0367-45d0-8c73-2015805c026c'],
      ['印度旅游部', '德里红堡 · 闭馆日与声光演出', 'https://www.incredibleindia.gov.in/en/delhi/delhi/red-fort'],
      ['印度考古局', '红堡普通参观与声光演出分时开放公告', 'https://asi.nic.in/search?searchText=Red%20Fort'],
    ],
  },
  Q189648: {
    checked,
    address: 'Mathura Road, Nizamuddin East, New Delhi 110013',
    hours: '印度考古局列出的开放时间为日出至 21:00。晚间前往请先确认当日可入场时段。',
    fee: delhiFee,
    temporary: delhiPass,
    refs: [
      ['印度考古局', '胡马雍陵 · 开放时间与常规票价', 'https://asi.nic.in/pages/WorldHeritageHumayunTomb'],
      delhiPassNotice,
      ['印度双年展', '胡马雍陵 · 地址及通票入口', 'https://indiabiennale.culture.gov.in/venues/7b5b1e48-9a9e-45b2-a02d-d2080ec0b02b'],
    ],
  },
  Q233678: {
    checked,
    hours: '印度旅游部列出的时段为 07:00–12:00、13:30–18:30。礼拜和节庆期间请按现场安排参观。',
    refs: [['印度旅游部', '德里贾玛清真寺 · 参观时间和节庆', 'https://www.incredibleindia.gov.in/en/delhi/delhi/jama-masjid']],
  },
  Q245347: {
    checked,
    hours: '印度门周边白天开放，天黑后部分区域不对游客开放。',
    refs: [['印度旅游部', '新德里印度门 · 开放范围与周边花园', 'https://www.incredibleindia.gov.in/en/delhi/delhi/india-gate']],
  },
  Q940843: {
    checked,
    hours: '寺方公布的参观时间为周二至周日 08:30–17:00，周一关闭。遇降雨或人流过多，礼拜厅可能暂停开放。',
    booking: '10 人及以上团体可至少提前 3 天申请预约，周末和公共假日不接受团体预约。进入礼拜厅须脱鞋，礼拜厅和访客信息中心内不能拍照。',
    fee: '普通入场免费。',
    access: '出站后步行约 5 分钟。也可在洋红线 Okhla NSIC 站下车，步行约 5 分钟。',
    address: 'Bahapur, Kalkaji, New Delhi 110019',
    refs: [
      ['新德里巴哈伊灵曦堂', '莲花寺 · 参观时间、团体预约、礼拜厅要求与地铁', 'https://bahaihouseofworship.in/plan-a-visit/'],
      ['新德里巴哈伊灵曦堂', '莲花寺 · 免费入场（马拉地语）', 'https://bahaihouseofworship.in/mr/plan-a-visit'],
      ['新德里巴哈伊灵曦堂', '莲花寺 · 官方地址', 'https://bahaihouseofworship.in/contact-us'],
    ],
  },
  Q1849858: {
    checked,
    luggage: { storage: true, free: 'storage', text: '行李和雨伞不能带入。如已携带，可在排队入场前到免费寄存处存放。' },
    hours: '周二至周日 10:00 起入场，18:30 停止入场，主殿参观至 20:00。展览售票窗口 11:00–18:00 开放。周一关闭。',
    fee: '园区和主殿免费。三个展览合售：12 岁起 260 印度卢比、60 岁起 210 卢比、4–11 岁 160 卢比。水幕秀另售：12 岁起 110 卢比、4–11 岁 80 卢比。未满 4 岁两项均免费。',
    booking: '参观园区和主殿不用预约。上衣应盖住肩膀、上臂、胸部和背部，下装须过膝。',
    address: 'NH 24, Pramukh Swami Maharaj Marg, New Delhi 110092',
    access: '地铁蓝线 Akshardham 站下车后步行约 350 米到入口。',
    refs: [['新德里阿克萨达姆神庙', '分区开放时间、票价、着装、行李寄存与交通', 'https://akshardham.com/visitor-info/']],
  },
  Q170495: {
    checked,
    address: 'Cankurtaran Mah. Babı Hümayun Cad. No: 1, Sultanahmet/Fatih, İstanbul',
    hours: '周二闭馆。售票处通常 09:00–17:00 办理售票，节日另有安排。',
    fee: '含托普卡帕宫、圣伊琳娜教堂和后宫的联票：外国游客 2,750 土耳其里拉，本国游客 500 里拉。联票自购票之日起有效 1 天。',
    refs: [['土耳其国家宫殿管理局', '托普卡帕宫 · 售票时间及联票', 'https://www.millisaraylar.gov.tr/Lokasyon/2/Topkapi-Sarayi?culture=en']],
  },
  Q91274: {
    checked,
    address: 'Bereketzade, Galata Kulesi, 34421 Beyoğlu/İstanbul',
    hours: '每天日场 08:30–18:30，售票处 18:14 关闭。夜间参观时段另列为 18:30–22:00。',
    fee: '博物馆普通参观票 30 欧元，夜间项目请另查适用票种。',
    refs: [['土耳其文化与旅游部', '加拉达塔博物馆 · 票价与日夜场时间', 'https://muze.gov.tr/muze-detay?SectionId=GLT04&DistId=MRK']],
  },
  Q12512: {
    checked,
    luggage: { storage: false, text: '圣彼得大教堂内没有行李寄存处，教堂建议不要携带过大的包。' },
    duration: '参观大教堂通常需要 1–2 小时。',
    temporary: {
      from: '2026-10-26', until: '2027-03-28', timeZone: 'Europe/Rome',
      hours: '2026 年 10 月 26 日至 2027 年 3 月 28 日，大教堂通常 07:00–19:00 开放。登穹顶另有时间表。',
    },
    access: '可乘罗马地铁 A 线到 Ottaviano–San Pietro 站，再步行至圣彼得广场。',
    fee: '进入大教堂免费。在线预订指定时段的服务另收费，含数字语音导览。',
    booking: '普通参观无需预约。想在指定时段入内可提前在线预订，教宗弥撒等特别活动需另查入场要求。',
    refs: [
      ['圣彼得大教堂', '大教堂与穹顶开放时间', 'https://www.basilicasanpietro.va/en/opening-hours'],
      ['圣彼得大教堂', '自助参观和导览项目', 'https://www.basilicasanpietro.va/en/products/the-basilica'],
      ['圣彼得大教堂', '常见问题 · 免费参观、时长、预约、行李与交通', 'https://www.basilicasanpietro.va/en/help/the-basilica'],
    ],
  },
  Q2943: {
    checked,
    luggage: { storage: true, free: 'storage', suitcase: true, text: '进入梵蒂冈博物馆展区前，超过 40 × 35 × 15 厘米的行李箱、包袋和包裹须免费寄存。背包通常也要寄存，小背包请让工作人员确认。手机、平板、相机、现金和贵重物品等不能寄存。当天闭馆前须取回行李，接着去圣彼得大教堂的游客请先取件。' },
    mobility: { wheelchair: 'free', nursing: 'room', changing: true, text: '梵蒂冈博物馆衣帽间有免费轮椅可借，数量有限，须出示有效身份证件并交押金。部分展区空间有限，使用电动轮椅或代步车的游客可能需要换乘手动轮椅。带婴儿车可向工作人员询问电梯路线。博物馆参观沿线有哺乳室和换尿片设施。' },
    duration: '梵蒂冈博物馆的家庭语音导览约 1 小时，路线包括西斯廷礼拜堂，推荐给 5–12 岁的儿童。普通语音导览机收录超过 3 小时的讲解，可自行选听。两者均为整条导览的音频时长。',
    hours: '梵蒂冈博物馆通常周一至周六 08:00–20:00，18:00 停止入场。每月最后一个周日通常 09:00–14:00 免费开放，12:30 停止入场。节日和礼拜堂单独关闭的日期请查馆方日历。',
    access: '从梵蒂冈博物馆入内参观。罗马地铁 A 线可到 Ottaviano 或 Cipro 站，也可乘 49 路公交到博物馆门前广场。',
    booking: '梵蒂冈博物馆门票包含西斯廷礼拜堂，限票面当日参观，不能退款。线上购票请认准 tickets.museivaticani.va。语音导览机可现场租用或订票时预订。残障程度经证明达到 67% 的游客可在大厅专柜凭证领取免费票，不能线上预订。无法自理者另有一名陪同人员可免票。',
    fee: '梵蒂冈博物馆全价票 22 欧元，不含线上预约。' + vaticanAudio,
    temporary: {
      until: '2026-12-31', timeZone: 'Europe/Rome',
      fee: '梵蒂冈博物馆全价票（不含线上预约）20 欧元，2027 年 1 月 1 日起 22 欧元。' + vaticanAudio,
    },
    refs: [
      ['梵蒂冈博物馆', '博物馆与礼拜堂门票', 'https://www.museivaticani.va/content/museivaticani/en/organizza-visita/tariffe-e-biglietti.html'],
      ['梵蒂冈博物馆', '开放日历及礼拜堂单独闭馆安排', 'https://www.museivaticani.va/content/museivaticani/en/info/orari-musei-vaticani.html'],
      ['梵蒂冈博物馆', '公共交通与到达站点', 'https://www.museivaticani.va/content/museivaticani/en/info/come-raggiungerci.html'],
      ['梵蒂冈博物馆', '行李免费寄存、婴儿车、哺乳室与换尿片设施', 'https://www.museivaticani.va/content/museivaticani/en/organizza-visita/consigli-utili.html'],
      ['梵蒂冈博物馆', '衣帽间规定 · 行李箱寄存尺寸、拒收物品与取件期限（PDF）', 'https://www.museivaticani.va/content/dam/museivaticani/pdf/visita_musei/servizi_visitatori/Regolamento_guardaroba_en.pdf'],
      ['梵蒂冈博物馆', '无障碍参观 · 残障免票条件、陪同人员与轮椅押金', 'https://www.museivaticani.va/content/museivaticani/en/organizza-visita/servizi-per-i-visitatori/accessibilita/agevolazioni-e-servizi-per-visitatori-con-disabilita-.html'],
      ['梵蒂冈博物馆', '家庭语音导览 · 路线、时长、租金与适用年龄', 'https://www.museivaticani.va/content/museivaticani/en/organizza-visita/servizi-per-i-visitatori/audio-e-videoguide/audioguida-family-tour.html'],
      ['梵蒂冈博物馆', '普通语音导览机 · 支持中文、讲解时长、租金与预订', 'https://www.museivaticani.va/content/museivaticani/en/organizza-visita/servizi-per-i-visitatori/audio-e-videoguide/audioguida-musei-vaticani.html'],
      ['梵蒂冈博物馆', '官方手机语音导览 · 支持中文、收费与激活方法', 'https://www.museivaticani.va/content/museivaticani/en/organizza-visita/servizi-per-i-visitatori/audio-e-videoguide/app-audioguida-musei-vaticani-official.html'],
    ],
  },
  Q180212: {
    checked,
    luggage: colosseumBags,
    mobility: { wheelchair: 'available', changing: true, text: '从 Largo della Salara Vecchia 可乘电梯进入，顺无障碍路线绕开圣道，前往元老院、维斯塔贞女之家和罗慕路斯神庙等处。去帕拉蒂尼山顶仍有陡坡和不平路面。广场与帕拉蒂尼山主要入口共备有 5 辆轮椅，广场设换尿片台。' },
    address: 'Largo della Salara Vecchia 5/6, Roma',
    temporary: {
      from: '2026-10-25', until: '2027-02-28', timeZone: 'Europe/Rome',
      hours: '2026 年 10 月 25 日至 2027 年 2 月 28 日，古罗马广场和帕拉蒂尼山 09:00–16:30，15:30 最后入场。12 月 25 日、1 月 1 日关闭。',
    },
    fee: '含斗兽场、古罗马广场与帕拉蒂尼山的普通联票全价 18 欧元。已购买这张联票无需重复购票。',
    access: '遗址区可从提图斯凯旋门或 Largo della Salara Vecchia 等入口进入。',
    booking: '持普通联票时，要预约的是斗兽场的入场时间。古罗马广场和帕拉蒂尼山可安排在斗兽场之前或之后参观。',
    refs: [...colosseumRefs, ['斗兽场考古公园', '古罗马广场 · 地址、交通、换尿片台与场内设施', 'https://colosseo.it/en/area/the-roman-forum/']],
  },
  Q99309: {
    checked,
    luggage: { storage: false, text: '罗马万神庙不设衣物和包袋寄存处。' },
    address: 'Piazza della Rotonda, Roma',
    hours: '通常每日 09:00–19:00，售票处 18:00 关闭，个人票最后入场 18:30。宗教活动可能影响参观。',
    fee: '2026 年 7 月 1 日起全价 7 欧元。未满 18 岁及罗马市居民免费；每月第一个周日免费开放。',
    refs: [
      ['意大利文化部 · 罗马国家博物馆管理局', '万神庙 · 开放、票价、减免与寄存说明', 'https://direzionemuseiroma.cultura.gov.it/en/pantheon/'],
      ['罗马市旅游局', '万神庙 · 广场地址', 'https://www.turismoroma.it/en/places/pantheon'],
    ],
  },
  Q185382: {
    checked,
    access: '从西班牙广场一带步行过来，可经 Via del Tritone 往特莱维广场（Piazza di Trevi）走。喷泉就在广场上。',
    hours: '靠近喷泉的水池区域通常每日 09:00–22:00 实行购票入场，维护时可能调整。',
    fee: '非本地游客近距离进入水池区域需付 2 欧元，每月第一个周日也收费。在广场外围看喷泉无需这张票。当地居民、5 岁及以下儿童、残障人士和陪同人员免费。',
    refs: [
      ['罗马市旅游局', '特莱维喷泉 · 近池区域开放与票务', 'https://www.turismoroma.it/en/places/trevi-fountain'],
      ['罗马市旅游局', '罗马喷泉步行路线', 'https://www.turismoroma.it/en/node/31554'],
    ],
  },
  Q243: {
    checked,
    luggage: { storage: false, text: '铁塔没有行李寄存处或衣帽间。大件及过重的行李不能带上塔，是否超出允许范围由入口工作人员判断。婴儿车须可折叠。' },
    address: '5 avenue Anatole France, 75007 Paris, France',
    access: '从 Bir-Hakeim 站步行到 1 号入口不到 10 分钟。乘 RER C 线到 Champ de Mars–Tour Eiffel 站，步行约 5 分钟也可到达。',
    hours: eiffelHours,
    duration: '只游览一、二层建议至少留 1.5 小时，计划登顶至少留 2.5 小时。登顶需在二层换乘电梯，可能要排队。',
    fee: eiffelFares,
    temporary: [
      { from: '2026-12-11', until: '2026-12-16', timeZone: 'Europe/Paris', hours: '2026 年 12 月 11–16 日为 09:30–23:00。' + eiffelHours },
      {
        until: '2027-01-10', timeZone: 'Europe/Paris',
        fee: '截至 2027 年 1 月 10 日，二层楼梯票 14.80 欧元，二层电梯票 23.50 欧元，全程电梯登顶票 36.70 欧元。' + eiffelFares,
      },
    ],
    booking: '电梯票通常可提前 90 天网购，二层楼梯票可提前 60 天网购，也可当天在现场购买。二层票不能现场补差价登顶。持分时票请在票面时间到达塔下广场，建议提前 15–20 分钟到花园入口。',
    mobility: { text: '使用轮椅或行动不便的游客可乘电梯到二层，不能前往塔顶。' },
    refs: [
      ['埃菲尔铁塔', '登塔方式、票价与分日开放时间', 'https://www.toureiffel.paris/en/rates-opening-times'],
      ['埃菲尔铁塔', '2027 年 1 月 11 日起各年龄段票价（PDF）', 'https://www.toureiffel.paris/sites/default/files/2026-10/tarifs_2027_en.pdf'],
      ['埃菲尔铁塔', '景点地址、地铁与 RER 车站到入口的步行时间', 'https://www.toureiffel.paris/en/access-map'],
      ['埃菲尔铁塔', '二层楼梯票 · 现场购票、预售与票种限制', 'https://www.toureiffel.paris/en/rates-offers/ticket-second-floor-stairs'],
      ['埃菲尔铁塔', '二层电梯票 · 无障碍参观及票价', 'https://www.toureiffel.paris/en/rates-offers/ticket-second-floor-lift'],
      ['埃菲尔铁塔', '登顶电梯票 · 预订与无障碍限制', 'https://www.toureiffel.paris/en/rates-offers/ticket-top-lift'],
      ['埃菲尔铁塔', '预订、现场购票和分时入场须知', 'https://www.toureiffel.paris/en/planning-smooth-visit'],
      ['埃菲尔铁塔', '游览时长 · 二层和塔顶分别需要多久', 'https://www.toureiffel.paris/en/faq/getting-tower/how-long-does-visit-take'],
      ['埃菲尔铁塔', '行李、寄存与折叠婴儿车规定', 'https://www.toureiffel.paris/en/faq/spot/there-left-luggage-office'],
    ],
  },
  Q2981: {
    checked,
    hours: '周一至周五 07:50–19:00，其中周四延长至 22:00。周六、周日 08:15–19:30。关门前 30 分钟停止入内。',
    fee: '进入主教堂免费。此说明仅适用于教堂本身。',
    booking: '散客无需预约，也可提前数小时或数天在官网免费预约入场时段，减少排队时间。',
    refs: [['巴黎圣母院', '教堂开放时间和免费预约', 'https://www.notredamedeparis.fr/en/visit/practical-information/opening-hours']],
  },
  Q550: {
    checked,
    access: '想从凯旋门一端出发，可乘地铁 1、2、6 号线或 RER A 线到 Charles-de-Gaulle–Étoile 站。前往环岛中央的凯旋门，请走大道尽头的 Passage du Souvenir 地下通道。',
    refs: [['法国国家古迹中心', '香榭丽舍大街凯旋门一端 · 地铁与步行通道', 'https://www.paris-arc-de-triomphe.fr/en/visit/practical-information']],
  },
  Q19675: {
    checked,
    luggage: withLockers('超过 55 × 35 × 20 厘米的物品不能带入接待区和展厅。金字塔下方和狮门（Porte des Lions）有免费自助寄存柜，须当天取回。狮门 15:00 关闭。', { free: 'lockers' }),
    mobility: { wheelchair: 'free', stroller: 'free', changing: true, text: '在金字塔下方的游客协助区，可凭身份证件免费借用轮椅、婴儿车、折叠凳等。馆内大多数卫生间设有换尿片台。' },
    hours: '周一、四、六、日 09:00–18:00，周三和周五延长至 21:00，周二闭馆。闭馆前 1 小时停止入场，提前 30 分钟清场。1 月 1 日、5 月 1 日、12 月 25 日闭馆。',
    booking: '可在官方票务页选择入场时间，离馆后不能凭原票再次进入。',
    temporary: {
      until: '2027-01-04', timeZone: 'Europe/Paris',
      booking: '可在官方票务页选择入场时间，离馆后不能凭原票再次进入。2026 年 12 月 19 日至 2027 年 1 月 4 日实行预约制，部分持卡人除外。',
    },
    fee: '非欧洲经济区居民且非该区公民，普通票 32 欧元；欧洲经济区居民或公民 22 欧元。未满 18 岁免费。',
    duration: '馆方的“黎塞留翼秘藏”路线约 1 小时，从古代两河流域文物到法国宫廷艺术，适合只逛一个馆翼的行程。该路线列出的可参观日为周一、周五至周日。',
    refs: [
      ['卢浮宫博物馆', '开放日历与适用票价', 'https://www.louvre.fr/en/visit/hours-admission'],
      ['卢浮宫博物馆', '黎塞留翼专题路线 · 时长与开放日', 'https://musee.louvre.fr/en/explore/visitor-trails/secret-treasures-of-the-richelieu-wing'],
      ['卢浮宫博物馆', '行李尺寸、免费寄存柜、轮椅与婴儿车借用、换尿片台', 'https://musee.louvre.fr/en/visit/visitor-amenities'],
    ],
  },
  Q23402: {
    checked,
    address: 'Esplanade Valéry Giscard d’Estaing, 75007 Paris, France',
    hours: '周二至周日通常 09:30–18:00，17:00 停止入馆，17:30 起展厅陆续关闭。周四夜场延长至 21:45，21:00 停止入馆。周一、5 月 1 日和 12 月 25 日闭馆。',
    booking: '门票限入馆一次，离馆后不能再次使用。每月首个周日免费，须提前预约时段。持巴黎博物馆通票也须预约时段。请按所持票种核对入口。',
    fee: '全价票线上 16 欧元、现场 14 欧元；周四 18:00 起夜场线上 12 欧元、现场 10 欧元。未满 18 岁免费。18–25 岁的欧盟或欧洲经济区公民，以及符合长期居留条件的非欧盟青年，可凭证明免费参观。',
    luggage: { storage: true, free: 'storage', suitcase: true, text: '免费自助寄存处可存放外套和小件行李。大背包、摩托车头盔、长柄大伞和尺寸不超过 56 × 45 × 25 厘米的登机箱必须寄存。' },
    temporary: {
      until: '2027-03-23', timeZone: 'Europe/Paris',
      duration: '馆方的“奥赛博物馆杰作”常设展导览用时 1 小时 30 分钟，面向 13 岁及以上观众，在咨询台集合。当前活动日历排至 2027 年 3 月 23 日。',
    },
    refs: [
      ['奥赛博物馆', '开放时间、地址和分票种入场要求', 'https://www.musee-orsay.fr/fr/visite'],
      ['奥赛博物馆', '接待区施工及参观提示', 'https://www.musee-orsay.fr/fr/visite/tarifs/tarif-reduit'],
      ['奥赛博物馆', '门票、周四夜场与免费日预约', 'https://www.musee-orsay.fr/fr/visite/tarifs'],
      ['奥赛博物馆', '免费范围与证明文件', 'https://www.musee-orsay.fr/fr/visite/tarifs/gratuite'],
      ['奥赛博物馆', '自助寄存和行李尺寸', 'https://www.musee-orsay.fr/fr/articles/les-services-au-musee-dorsay-296249'],
      ['奥赛博物馆', '常设展杰作导览 · 时长、年龄和集合地点', 'https://www.musee-orsay.fr/fr/visite/visites-et-ateliers/les-chefs-doeuvre-du-musee-dorsay-170'],
    ],
  },
  Q6373: {
    checked,
    address: 'Great Russell Street, London, WC1B 3DG, United Kingdom',
    hours: britishMuseumHours,
    temporary: {
      until: '2027-03-26', timeZone: 'Europe/London',
      hours: britishMuseumHours + '2027 年 1 月 1 日和 3 月 26 日两个周五不设夜场。',
    },
    luggage: withLockers('带轮行李箱无论大小均不得带入。包袋限 40 × 40 × 50 厘米、8 公斤以内。正门进馆左侧有衣帽间，按重量每包 4 或 6 英镑，折叠婴儿车免费。闭馆前 1 小时停止收件，须在闭馆前至少 30 分钟取回，寄满即停收。家庭游客在周末和卡姆登区学校假期可使用福特青少年中心的寄存柜，开放时间 10:00–16:30。'),
    mobility: { wheelchair: 'free', text: '大罗素街正门有无台阶通道。手动轮椅在大中庭咨询台免费借用，只限馆内使用。现场数量有限，可提前至少 2 个工作日发邮件至 tickets@britishmuseum.org 预留。可在原处或蒙塔古广场入口的团体服务台归还。' },
    booking: '建议提前预订免费分时票，并按票面时间到达。周五夜场只开放部分展厅。',
    fee: '常设展免费，部分特展和活动收费。',
    duration: '馆方的精华路线约 1 小时。可在 4 号展厅看罗塞塔石碑和拉美西斯二世胸像，到 18 号展厅看帕特农神庙雕塑。',
    refs: [
      ['大英博物馆', '参观、地址、免费预约、闭馆日、行李寄存及婴儿车', 'https://www.britishmuseum.org/visit'],
      ['大英博物馆', '一小时精华路线 · 展品位置与游览时长', 'https://www.britishmuseum.org/visit/object-trails/one-hour-museum'],
      ['大英博物馆', '周五夜场开放时间和暂停日期', 'https://www.britishmuseum.org/visit/late-opening-on-fridays'],
      ['大英博物馆', '入场规定第 12 节 · 行李尺寸和重量限制', 'https://www.britishmuseum.org/visit/visitor-guidelines-and-conditions-entry'],
      ['大英博物馆', '无障碍入口与免费轮椅的预约、取还', 'https://www.britishmuseum.org/visit/accessibility-museum'],
      ['大英博物馆', '家庭参观 · 婴儿车与福特青少年中心寄存柜的适用时间', 'https://www.britishmuseum.org/visit/family-visits'],
    ],
  },
  Q42182: {
    checked,
    hours: '白金汉宫内部主要在夏季对公众开放。12 月、1 月和复活节前后另有少量导览场次，出行前请按具体日期查王室收藏信托的参观日历。',
    duration: '夏季开放期间，馆方建议预留 2–2.5 小时。出口前的路线包含约 500 米花园碎石路。',
    booking: '夏季国事厅标准参观每 15 分钟一个入场时段，建议提前订票，持票者按票面时间到达。参加专场导览则须提前预订，并在票面时间前 15 分钟抵达。宫内禁止拍照。',
    luggage: { storage: true, text: '超过 45 × 20 × 30 厘米的包不得带入。夏季普通参观可把小包提在身侧，不能背在背后。参加专场导览时，小包、手机和相机须交工作人员寄存。婴儿车须寄存，参观后领取。' },
    mobility: { nursing: 'allowed', text: '标准参观路线有台阶。需要无台阶路线的游客须提前联系王室收藏信托专门票务团队预约。婴儿车须寄存，现场可免费借用婴儿背带或腰凳，数量有限。宫内各处均可哺乳，婴儿护理设施在路线终点，起点没有卫生间。' },
    temporary: [
      {
        until: '2027-09-26', timeZone: 'Europe/London',
        hours: '国事厅 2027 年夏季开放时间：7 月 8 日至 8 月 31 日每日 09:30–19:30，17:15 停止入场；9 月 1–26 日周四至周一 09:30–18:30，16:15 停止入场。夏季开放期外仅部分日期有专场导览。',
        fee: buckinghamSummer,
      },
      { from: '2026-11-06', until: '2027-01-31', timeZone: 'Europe/London', fee: '冬季东翼专场导览至 2027 年 1 月 31 日期间仅部分日期开放，每人 100 英镑。' + buckinghamSummer },
    ],
    refs: [
      ['王室收藏信托', '白金汉宫 · 分项票价、无台阶路线预约及夏季开放日', 'https://www.rct.uk/visit/buckingham-palace'],
      ['王室收藏信托', '白金汉宫 · 夏季游览时长、导览到场时间、行李和婴儿车寄存、哺乳与婴儿护理', 'https://www.rct.uk/visit/buckingham-palace/practical-information-for-visiting-buckingham-palace'],
      royalCalendar,
      ['英国王室', '白金汉宫 · 公众开放季与限定导览', 'https://www.royal.uk/royal-residences-buckingham-palace'],
    ],
  },
  Q5933: {
    checked,
    duration: '看教堂主要部分通常需要 1.5–2 小时。若还想逛女王钻禧展厅和回廊、听完整段语音导览，教堂建议预留 2–3 小时。教堂执事带领的英文导览约 90 分钟。',
    access: '这段路约 4 分钟，也可从 St James’s Park 站步行约 6 分钟到达。',
    address: 'Westminster Abbey, Dean’s Yard, London SW1P 3PA',
    hours: '普通参观通常周一至周五 09:30–16:30，15:30 最后入场；周六 09:00–16:00，15:00 最后入场。周日仅举行礼拜。',
    fee: '普通参观成人 32 英镑，65 岁及以上或学生 29 英镑，6–17 岁 14 英镑，5 岁及以下免费。1 名成人带 1 名儿童的家庭票 32 英镑。教堂执事英文导览（Verger Tour）另加 10 英镑。',
    booking: '普通参观建议提前预订，礼拜和活动可能影响时段。执事英文导览只在到场后报名，每组限 20 人，建议选比导览开始时间早约 30 分钟的入场票。',
    luggage: { storage: false, text: '教堂不设寄存处。按馆方常见问题说明，只带不超过 40 × 30 × 20 厘米的小包，不能带旅行行李、大背包或带轮箱包。' },
    mobility: { wheelchair: 'free', nursing: 'allowed', changing: true, text: '议会广场的北门可无台阶进入。到场后可向教堂工作人员免费借用手动轮椅，无需预约，数量有限。去女王钻禧展厅可乘电梯。回廊内有换尿片设施，教堂内各处均可哺乳。' },
    refs: [
      ['威斯敏斯特教堂', '每日参观安排和票价', 'https://www.westminster-abbey.org/visit-us/opening-times-and-prices'],
      ['威斯敏斯特教堂', '常规开放、最后入场、地址、步行路线、无障碍入口与免费轮椅', 'https://www.westminster-abbey.org/visit-us'],
      ['威斯敏斯特教堂', '常见问题 · 游览时长、行李寄存、轮椅、电梯、哺乳与换尿片', 'https://www.westminster-abbey.org/faq'],
      ['威斯敏斯特教堂', '执事英文导览 · 时长、现场报名和费用', 'https://www.westminster-abbey.org/visit-us/what-to-see-and-do/guided-tours'],
    ],
  },
  Q41225: {
    checked,
    fee: '伊丽莎白塔内部的大本钟导览成人 55 英镑，11–17 岁 35 英镑。仅在外面看钟楼无需购买导览票。',
    booking: '通过英国议会网站预约，每人最多订 8 张。参观者须年满 11 岁。需攀登 334 级台阶，建议提前 30 分钟到达。',
    duration: '伊丽莎白塔内的大本钟标准导览约 90 分钟。',
    refs: [
      ['英国议会', '大本钟导览 · 票价、年龄及登塔要求', 'https://www.parliament.uk/visiting/visiting-and-tours/big-ben-tour/'],
      ['英国议会', '集合时间与导览时长', 'https://www.parliament.uk/visiting/visiting-and-tours/big-ben-tour/getting-ready/'],
    ],
  },
  Q62378: {
    checked,
    address: 'Tower of London, London, EC3N 4AB, United Kingdom',
    luggage: { storage: false, text: '伦敦塔内不提供行李寄存。行李箱、大包和带轮行李不得带入。婴儿车可停在指定区域，不能推进白塔。' },
    temporary: {
      from: '2026-12-13', until: '2027-01-03', timeZone: 'Europe/London',
      hours: '2026 年 12 月 13 日至 2027 年 1 月 3 日，开放日 16:30 关闭，15:00 最后入场。12 月 13、14、20、21 日 10:00 开门，12 月 24–26 日及元旦闭馆，其余日期 09:00 开门。',
    },
    fee: '不含自愿捐款的普通票：18–64 岁 38 英镑，5–17 岁 19 英镑，未满 5 岁免费，65 岁起或年满 18 岁的全日制学生 30.30 英镑。含王室珍宝展和白塔等开放区域。',
    booking: '可提前在线购票或当天到售票处购买。门票仅限入场一次，离开后不能凭原票返回。5–15 岁儿童须有成人陪同。',
    duration: '预约当天，在开放时段内不另限停留时间。考虑到排队，管理方建议至少预留 3 小时。',
    access: '从 Tower Hill 站步行约 5 分钟，从 London Bridge 站步行约 10–15 分钟。',
    mobility: { wheelchair: 'free', text: '王室珍宝馆有平层通道，城堡部分区域有陡梯和不平的石路，轮椅通行受限。入口可免费借轮椅，先到先得。' },
    refs: [
      ['英国历史皇家宫殿管理机构', '伦敦塔 · 门票、参观范围和陪同要求', 'https://www.hrp.org.uk/tower-of-london/visit/tickets-and-prices/'],
      ['英国历史皇家宫殿管理机构', '伦敦塔 · 按周查询参观日历和临时关闭区域', 'https://www.hrp.org.uk/tower-of-london/visit/opening-and-closing-times/'],
      ['英国历史皇家宫殿管理机构', '伦敦塔 · 建议游览时长、地址和地铁站步行路线', 'https://www.hrp.org.uk/tower-of-london/visit/'],
      ['英国历史皇家宫殿管理机构', '伦敦塔 · 行李限制、寄存与婴儿车停放', 'https://www.hrp.org.uk/tower-of-london/visit/facilities/'],
      ['英国历史皇家宫殿管理机构', '伦敦塔 · 无障碍路线与轮椅借用', 'https://www.hrp.org.uk/tower-of-london/visit/accessibility/'],
    ],
  },
  Q83125: {
    checked,
    luggage: { text: '参观塔桥内部展览时，肩包、背包不能超过 45 × 35 × 20 厘米。行李箱、带轮包和超大件物品不能带入。' },
    duration: '塔桥内部英语导览约 90 分钟，从售票处集合出发，参观双塔、高空步道、玻璃地板和维多利亚时代的机房。',
    hours: '塔桥内部展览通常每日 09:30–18:00，双塔 17:00、机房 17:30 最后入场。12 月 24–26 日关闭，1 月 1 日 10:00 开放。这是展览时间，不是桥面通行时间。',
    fee: '内部展览含南北两塔、高空玻璃步道和机房。成人 18 英镑，16–17 岁、凭证的 60 岁及以上长者和成年学生等 13.50 英镑，5–15 岁儿童 9 英镑，未满 5 岁免费。',
    booking: '普通票可提前 6 周选时段，15 人及以上团体须预约。未满 18 岁须有成人陪同。每月第二个周六 09:30–11:30 有安静参观场次，11:10 最后入场。英语导览须单独选择导览票，提前 8 周开售。',
    access: '该站有环线和区域线停靠。售票处和入口在北塔西侧，距车站约 500 米，步行约 7 分钟。',
    mobility: { text: 'Tower Hill 地铁站从站台到街面有无台阶路线。' },
    refs: [
      ['伦敦塔桥', '展览开放日历、安静场次、行李限制、无障碍设施与交通', 'https://www.towerbridge.org.uk/plan-your-visit'],
      ['伦敦塔桥', '内部展览 · 普通票价、优惠条件、预约与参观区域', 'https://www.towerbridge.org.uk/whats-on/entry-to-tower-bridge'],
      ['伦敦塔桥', '双塔、机房的入场截止时间与儿童陪同规定', 'https://www.towerbridge.org.uk/ticket-terms-and-conditions', '2026-11-26'],
      ['伦敦塔桥', '英语导览 · 集合点、参观范围、时长与预订', 'https://www.towerbridge.org.uk/whats-on/guided-tours'],
    ],
  },
  Q850593: {
    checked,
    access: '可约在兰布拉大道 133 号的卡纳莱特斯喷泉（Font de Canaletes）碰面。喷泉在大道上段，有四个出水口，顶部是一盏四臂路灯。',
    refs: [['巴塞罗那旅游局', '兰布拉大道 · 卡纳莱特斯喷泉地址与地铁、公交站', 'https://thisisbarcelona.com/ca/arquitectura/espais-i-elements-urbans/font-de-canaletes']],
  },
  Q822881: {
    checked,
    access: '从广场去机场，Aerobús A1 线前往 1 号航站楼，A2 线前往 2B。两线从机场返回市区时，都以加泰罗尼亚广场为终点。',
    refs: [['巴塞罗那机场巴士 Aerobús', '加泰罗尼亚广场 · A1、A2 线路和航站楼', 'https://aerobusbarcelona.es/en/faqs/']],
  },
  Q48435: {
    checked,
    hours: '周一至周五 09:00 开放，11 月至次年 2 月 18:00 关闭，3 月和 10 月 19:00 关闭，4–9 月 20:00 关闭。周六 09:00–18:00，周日 10:30 开放，闭馆时间与当季工作日相同。12 月 25、26 日及 1 月 1、6 日改为 09:00–14:00。开放日的 09:00–10:00 为安静时段，请用耳机听讲解。',
    fee: '个人基础参观票 26 欧元，含人工导览 30 欧元，含人工导览及登塔 40 欧元。',
    booking: '通常可提前约两个月在线购票。登塔时乘电梯上行，下行要走约 400 级台阶。未满 6 岁不能登塔，6–16 岁须有成人陪同。',
    luggage: withLockers('圣家堂不提供行李箱寄存。寄存柜仅供登塔期间临时存包，包和背包都不能带上塔，下塔后须立即取回。', { suitcase: false }),
    access: '参观入口在 Carrer de la Marina 一侧。',
    mobility: { wheelchair: 'available', text: '行动不便的游客请走 B 入口，可按现场余量借用轮椅。教堂内设有无障碍通道，塔楼除外。' },
    refs: [
      ['圣家堂', '开放时间与交通', 'https://sagradafamilia.org/en/schedules-how-to-get'],
      ['圣家堂', '个人参观票种', 'https://sagradafamilia.org/en/tickets-individuals'],
      ['圣家堂', '假日开放、预订、儿童登塔条件、行李寄存与无障碍入口', 'https://sagradafamilia.org/en/faqs'],
    ],
  },
  Q212867: {
    checked,
    hours: '官网列出的游客可购票时段为 09:30–17:30；早晚有当地居民专用时段。',
    fee: '普通票 18 欧元，7–12 岁儿童和超过 65 岁的游客 13.50 欧元，0–6 岁儿童免费。残障人士免费，陪同者 13.50 欧元。普通导览另收每人 17 欧元，0–6 岁儿童免导览费，仍须领取免费入园票。',
    booking: '散客可提前 3 个月在官网选时段，每次最多买 7 张实名票，不可转让。8 人起须走团体预约。凭纸质票或手机二维码在时段开始后 30 分钟内入园，离园后不能凭原票再入园。散客票改期须在购买后 30 天内、最迟于参观前一天办理。普通导览需提前购票，在 Carretera del Carmel 23 号集合。',
    duration: '入园后可在开放时间内自行安排停留时长。园方为行动不便者推荐两条较平缓的路线：主要建筑线约 50 分钟，沿高架步道到特里亚斯住宅（Casa Trias）约 20 分钟。另售的普通导览约 50 分钟，每团最多 25 人。',
    mobility: { wheelchair: 'available', text: '园内部分路面不平、坡度较大。行动不便可从 Carretera del Carmel 入口入园，用园方应用查看较易通行的路线。轮椅数量有限，可提前发邮件至 parkguell@bsmsa.cat 预约。普通导览另有无台阶路线。' },
    access: '从 Lesseps 站步行约 20 分钟可到设有自动扶梯的 Sant Josep de la Muntanya 入口。也可乘 H6 或 D40 路公交到 Travessera de Dalt，再步行约 10 分钟。',
    refs: [
      ['桂尔公园', '可预约时段、普通票与优惠票、入园规则', 'https://parkguell.barcelona/en/planning-your-visit/prices-and-times'],
      ['桂尔公园', '实名购票、团体预约、改期、入园宽限时间与停留时长', 'https://parkguell.barcelona/en/planning-your-visit/faqs'],
      ['桂尔公园', '无障碍入口、轮椅预约与两条推荐路线的游览时长', 'https://parkguell.barcelona/en/accessibility'],
      ['桂尔公园', '普通导览 · 时长、收费、集合地点与无台阶路线', 'https://parkguell.barcelona/en/planning-your-visit/guided-tours'],
      ['桂尔公园', '地铁、公交与步行路线', 'https://parkguell.barcelona/en/planning-your-visit/how-to-get-there'],
    ],
  },
  Q17155: {
    checked,
    address: 'Pla de la Seu s/n, 08002 Barcelona',
    access: '主入口在 Pla de la Seu 广场。',
    mobility: { text: '行动不便的游客可从 Bisbe 街的圣欧拉利亚门进入。' },
    hours: '文化参观时段：平日 09:30–18:30，17:45 停止入场；周六及宗教节日前夕 09:30–17:15，周日及宗教节日 14:00–17:00，后两种均在 16:30 停止入场。',
    fee: '文化参观个人票 16 欧元，25 岁及以下学生凭证 14 欧元。',
    refs: [
      ['巴塞罗那主教座堂', '文化参观时段与票价', 'https://catedralbcn.org/en/tourist-visit/visiting-hours/'],
      ['巴塞罗那主教座堂', '主入口、无障碍入口与地址', 'https://catedralbcn.org/en/contact/'],
    ],
  },
  Q336246: {
    checked,
    access: '乘地铁到 Glòries 站。观景台入口在塔旁的玻璃建筑内。',
    mobility: { wheelchair: 'free', changing: true, text: '婴儿车可停放在行李寄存区，现场还提供免费轮椅。各层卫生间都有换尿片台。' },
    hours: '观景台 4–10 月每日 10:00–21:00，11 月至次年 3 月周三至周一 10:00–18:00。闭馆前 1 小时停止入场。12 月 24、31 日提前至 15:00 关闭，25 日闭馆。',
    address: '观景台入口：Avinguda Diagonal 209, Barcelona',
    fee: '观景台普通票原价 18 欧元，含互动雕塑 Cloud Cities Barcelona 的票原价 22 欧元。活动折扣按所选日期另查。',
    booking: '按票面日期和时间进场，离场要再次验票。离开观景台后不能用原票再次入内。',
    refs: [
      ['格洛列斯塔观景台', '开放时间、观景台入口、交通、婴儿车、换尿片台与轮椅', 'https://www.miradortorreglories.com/en/plan-your-visit/opening-times-and-getting-here/'],
      ['格洛列斯塔观景台', '普通参观和互动体验票', 'https://www.miradortorreglories.com/en/plan-your-visit/buy-tickets/'],
    ],
  },
  Q855003: {
    checked,
    access: '想去潘普斯岛（Pampus），可从默伊登港或阿姆斯特丹的 IJburg 乘渡船。留在陆地上也有两处展馆可选：默伊登的 Muizenfort 有城市历史短片，Fort K’ijk 提供语音导览。',
    refs: [
      ['荷兰水线世界遗产管理机构', '各游客中心的位置与展览内容', 'https://www.hollandsewaterlinies.nl/en/discover/visitor-centres'],
      ['荷兰水线世界遗产管理机构', '潘普斯岛 · 两处渡船出发点', 'https://www.hollandsewaterlinies.nl/nl/locaties/4088798008/forteiland-pampus'],
    ],
  },
  Q190804: {
    checked,
    mobility: { wheelchair: 'available', stroller: 'available', text: '背对博物馆广场时，带电梯的入口在左侧。咨询台可借轮椅、助行器、手杖、婴儿车和折叠椅，也可领取无障碍地图。大型代步车进不了 KPN 翼的电梯，可经 19 世纪展区绕行。' },
    luggage: { storage: true, free: 'storage', text: '有人值守的免费寄存处可收手提包、雨伞、日用背包和书包，不接收大包、旅行行李或乐器等。' },
    hours: '每天 09:00–17:00，包括公共假日。馆方提示，11:00 前和 15:30 后通常人较少，周二、周三相对安静。',
    duration: '按预约时间进馆后可一直参观到闭馆，通常不能中途出馆再返回。',
    booking: '只在线上售票。一般观众须预约入场时间，持博物馆卡也需预约。馆友及 ICOM、ICOMOS 持卡人可查免预约条件。付费票不退款，需要改期可联系馆方。馆内拍照请关闭闪光灯。',
    fee: '成人 26.50 欧元，18 岁及以下免费，持 CJP 或 EYCA 卡 13.25 欧元。',
    temporary: {
      until: '2026-12-31', timeZone: 'Europe/Amsterdam',
      fee: '成人 25 欧元，持 CJP 或 EYCA 卡 12.50 欧元。2027 年起分别为 26.50 欧元和 13.25 欧元。18 岁及以下免费。',
    },
    refs: [
      ['荷兰国家博物馆', '开放、时段预约和票种', 'https://www.rijksmuseum.nl/en/visit/practical-info/opening-hours-and-prices'],
      ['荷兰国家博物馆', '参观时长、避峰时段、行李寄存、优惠票价与改期', 'https://www.rijksmuseum.nl/en/visit/faq'],
      ['荷兰国家博物馆', '无障碍入口、电梯与轮椅、婴儿车借用', 'https://www.rijksmuseum.nl/en/whats-on/accessibility/mobility-aids-and-wheelchairs'],
    ],
  },
  Q165366: {
    checked,
    luggage: { storage: true, free: 'storage', suitcase: false, text: '只允许随身携带小于 A4 纸的包。外套、小包和婴儿车可免费寄存，馆内没有空间存放大包、大背包或行李箱。' },
    duration: '平均参观约 1 小时。若另选入馆前的背景介绍活动，需再留 30 分钟。',
    address: '博物馆入口在 Westermarkt 20, Amsterdam，转过街角才是王子运河沿岸的 Prinsengracht 263–267 号旧址。',
    access: '从阿姆斯特丹中央车站步行约 20 分钟，从水坝广场步行约 10 分钟。',
    mobility: { text: '前屋和密室所在的历史建筑楼梯陡、台阶高，轮椅和其他助行设备无法进入。现代馆区部分空间可经无障碍入口、在工作人员协助下乘电梯抵达，包括临展、密室模型、咖啡馆和商店。' },
    hours: '常规开放时间为每天 09:00–22:00，特殊日期以馆方日历为准。',
    booking: '只在网上售票，须预约具体日期和时段，现场不售票。订票后不可更改或退款。馆内禁止拍照和录像。',
    fee: '成人 17 欧元，含预约费。',
    temporary: {
      until: '2026-12-31', timeZone: 'Europe/Amsterdam',
      fee: '成人 16.50 欧元，2027 年起 17 欧元。10–17 岁 7 欧元，0–9 岁 1 欧元，均含预约费。',
    },
    refs: [
      ['安妮·弗兰克之家', '分时票、开放时间、参观入口及步行路线', 'https://www.annefrank.org/en/museum/tickets/'],
      ['安妮·弗兰克之家', '参观时长、步行路线和无障碍提示', 'https://www.annefrank.org/en/museum/practical-information/'],
      ['安妮·弗兰克之家', '历史建筑与现代馆区 · 轮椅通行范围和无障碍入口', 'https://www.annefrank.org/en/museum/accessibility-museum/physical-accessibility/'],
      ['安妮·弗兰克之家', '背景介绍活动、自行参观的时长与行李寄存', 'https://www.annefrank.org/en/museum/frequently-asked-questions/'],
    ],
  },
  Q224124: {
    checked,
    mobility: { wheelchair: 'available', nursing: 'allowed', changing: true, text: '馆内有 6 辆轮椅、20 把折叠椅、2 辆带轮助行器和 2 根手杖可借用。请提前发邮件至 info@vangoghmuseum.nl 预留。馆内可以哺乳，卫生间有换尿片设施。' },
    address: 'Museumplein 6, 1071 DJ Amsterdam',
    access: '该站可乘有轨电车 2、5、24 路或公交 357、397 路到达。',
    duration: '参观常设展和临展，再逛商店、去咖啡馆，游客平均共停留 2–3 小时。',
    hours: '每天开放，开闭馆时间随月份和活动变化，请按参观日期核对馆方日历。',
    booking: '只在线上售票，儿童和免票观众也须提前选时段。不能提前入馆，预约时间过后有 30 分钟宽限。离馆后不能凭原票再次入馆。',
    luggage: withLockers('自助寄存柜可存外套、手提包、雨伞和不超过 45 × 25 × 25 厘米的小背包。不收行李箱、拉杆包和大型背包。', { suitcase: false }),
    fee: '成人 26 欧元，未满 18 岁免费。门票包含常设展及当期临展。',
    temporary: [
      {
        until: '2026-12-31', timeZone: 'Europe/Amsterdam',
        fee: '成人 25 欧元，2027 年起 26 欧元。未满 18 岁免费。2026 年 12 月 31 日前，在欧盟或欧洲经济区院校就读的学生凭学生证或在读证明可购 16 欧元学生票。门票包含常设展及当期临展。',
      },
      {
        from: '2026-12-01', until: '2026-12-31', timeZone: 'Europe/Amsterdam',
        hours: '2026 年 12 月每日 09:00 开馆，1–18 日通常 17:00 闭馆，周五延至 21:00。19–23 日、27–30 日 18:00 闭馆，24–26 日及 31 日 17:00 闭馆。' + vanGoghWinter,
      },
      { from: '2027-01-01', until: '2027-02-28', timeZone: 'Europe/Amsterdam', hours: vanGoghWinter },
      {
        from: '2027-03-01', until: '2027-09-30', timeZone: 'Europe/Amsterdam',
        hours: '2027 年 3–9 月每日 09:00–18:00，周五通常延至 21:00，3 月 26 日、5 月 28 日、7 月 30 日和 9 月 24 日除外。',
      },
      {
        from: '2027-10-01', until: '2027-12-31', timeZone: 'Europe/Amsterdam',
        hours: '2027 年 10–12 月每日 09:00 开馆。10 月 1 日至 11 月 7 日通常 18:00 闭馆，10 月 4–7 日提前至 17:00。11 月 8 日至 12 月 31 日通常 17:00 闭馆，12 月 27–30 日延至 18:00。周五通常延至 21:00，11 月 26 日、12 月 24 日和 31 日除外。',
      },
    ],
    refs: [
      ['梵高博物馆', '分时入场与票价', 'https://www.vangoghmuseum.nl/en/visit/tickets-and-ticket-prices'],
      ['梵高博物馆', '开放日历、地址与公交线路', 'https://www.vangoghmuseum.nl/en/visit/address-and-opening-hours'],
      ['梵高博物馆', '游览时长、预约宽限、再次入馆、学生票、行李寄存、哺乳与换尿片', 'https://www.vangoghmuseum.nl/en/visit/frequently-asked-questions'],
      ['梵高博物馆', '无障碍服务 · 轮椅、助行器与折叠椅借用和预留', 'https://www.vangoghmuseum.nl/en/visit/accessibility/mobility-aids'],
    ],
  },
  Q924335: {
    checked,
    address: 'Museumplein 10, 1071 DJ Amsterdam',
    luggage: withLockers('展厅内可以携带不大于 A4 纸的手提包。较大的包、背包和雨伞请放入寄存柜。'),
    hours: '通常每日 10:00–18:00，17:45 停止入场。部分日期 09:00 提前开馆。',
    duration: '英语团体导览可选馆藏与雕塑花园，或当期临展，每条路线 1 小时 30 分钟，每组最多 15 人。',
    fee: '成人票 22.50 欧元，学生 12.50 欧元，未满 19 岁免费。常设展和临展都有免费英语、荷兰语语音导览。英语团体导览按组收费，馆藏与雕塑花园每组 150 欧元，临展每组 200 欧元，均不含门票。',
    booking: '团体导览通常须在参观月份的上月 15 日前预订。7、8 月的馆藏导览均须在 6 月 15 日前预订。自行参观的团体每笔预约最多 60 人，入馆后须分成每组不超过 15 人的小组。',
    refs: [
      ['阿姆斯特丹市立艺术博物馆', '开放时间和参观票价', 'https://www.stedelijk.nl/en/visit'],
      ['阿姆斯特丹市立艺术博物馆', '展厅内的包袋尺寸与寄存柜', 'https://www.stedelijk.nl/en/visit/faq'],
      ['阿姆斯特丹市立艺术博物馆', '免费语音导览和自行参观团体的预约人数', 'https://www.stedelijk.nl/en/visit/guided-tours'],
      ['阿姆斯特丹市立艺术博物馆', '馆藏与雕塑花园团体导览 · 时长、费用与预约截止日', 'https://www.stedelijk.nl/en/visit/guided-tours/guided-tour-collection'],
      ['阿姆斯特丹市立艺术博物馆', '临展团体导览 · 时长、费用与预约', 'https://www.stedelijk.nl/en/visit/guided-tours/group-tours-current-exhibitions'],
    ],
  },
  Q849957: {
    checked,
    address: 'Concertgebouwplein 10, 1071 LN Amsterdam',
    hours: '演出按场次入场。9 月至次年 6 月通常每周三 12:30 有午间音乐会，具体日期见演出日历。',
    fee: '午间音乐会免费，须领票。其他演出票价随场次和座位变化。未满 30 岁的观众可在开演前 4 小时上网查 Sprint 余票，小厅 11 欧元、主厅 18 欧元。常规网购演出票另按订单收手续费：电子票每单 5 欧元，纸票每单 6.50 欧元。',
    mobility: { wheelchair: 'available', text: '入口大厅通往小厅的楼梯下方可借用轮椅，另有电梯前往小厅。主厅和小厅都为轮椅使用者及同行者预留了座位，订票前请向售票处确认尺寸限制。' },
    booking: '免费午间音乐会最早可提前一周在线领票，每人最多两张。',
    refs: [
      ['阿姆斯特丹音乐厅', '免费午间音乐会 · 场次与领票', 'https://www.concertgebouw.nl/en/lunchtime-concerts'],
      ['阿姆斯特丹音乐厅', '青年余票价格与午间演出季节', 'https://www.concertgebouw.nl/en/tickets/discounts'],
      ['阿姆斯特丹音乐厅', '网上购票、电子票与纸票手续费', 'https://www.concertgebouw.nl/en/tickets/purchase-tickets'],
      ['阿姆斯特丹音乐厅', '无障碍通道、轮椅和预留座位', 'https://www.concertgebouw.nl/en/accessibility'],
      ['阿姆斯特丹音乐厅', '访客地址和售票处联系方式', 'https://www.concertgebouw.nl/en/contact-en'],
    ],
  },
  Q204871: {
    checked,
    hours: bridgeTowerHours,
    temporary: {
      until: '2027-01-06', timeZone: 'Europe/Prague',
      hours: bridgeTowerHours + '2026 年 12 月 24 日 10:00–14:30，25 日 11:00–17:30，26 日 10:00–19:00，31 日 10:00–16:00；2027 年 1 月 1 日 11:00–18:00，2–6 日 10:00–19:30。',
    },
    fee: '老城桥塔登塔票：普通票 250 捷克克朗，6–15 岁及超过 65 岁的长者 170 克朗，16–26 岁 200 克朗，5 岁及以下免费。这是登塔费用，不是过桥费。',
    booking: '去老城桥塔观景廊需登 138 级台阶。未满 15 岁须有年满 18 岁的成人陪同。',
    refs: [['布拉格市旅游局', '查理大桥老城桥塔 · 开放日历、登塔费用与台阶', 'https://prague.eu/en/objevujte/old-town-bridge-tower-staromestska-mostecka-vez/']],
  },
  Q421678: {
    checked,
    address: 'Staroměstské náměstí, 110 00 Staré Město, Praha 1',
    access: '沿采莱特纳街（Celetná）步行进入广场。走到老城市政厅旁可找地面的 27 个十字标记，广场铺石上还标出了过去用来确定正午的布拉格子午线。',
    refs: [['布拉格市旅游局', '老城广场 · 步行区与铺石上的纪念标记', 'https://prague.eu/en/objevujte/old-town-square-staromestske-namesti/']],
  },
  Q847613: {
    checked,
    address: 'Václavské náměstí, 110 00 Nové Město, Praha 1',
    access: '广场长约 750 米。若从下端往上走，可以把圣瓦茨拉夫骑马像和国家博物馆作为终点。',
    refs: [['布拉格市旅游局', '瓦茨拉夫广场 · 长度与沿途地标', 'https://prague.eu/en/objevujte/wenceslas-square-vaclavske-namesti/']],
  },
  Q729370: {
    checked,
    duration: '老城市政厅的团体讲解通常约 90 分钟，参观礼拜堂、礼仪厅、地下空间和塔楼。只在广场看天文钟报时无需参加这段导览。',
    hours: '天文钟的十二使徒在 08:00–23:00 每逢整点出现。市政厅内部及塔楼通常 1–3 月 10:00–19:00、4–12 月 09:00–20:00，圣诞和新年期间另有安排。',
    fee: '老城市政厅参观标准票 350 捷克克朗，6–15 岁 230 克朗，16–26 岁 280 克朗，5 岁及以下免费。塔楼电梯及室内讲解另收费。此为市政厅参观票，不是广场上观看报时的费用。',
    booking: '可在市旅游局售票处或经其线上票务系统购买。线上免排队票只含塔楼，历史厅室导览另付费。未满 15 岁的游客须由年满 18 岁的成人陪同进入市政厅。',
    mobility: { wheelchair: 'available', text: '参观老城市政厅塔楼可从 Mikulášská 街走无障碍入口。两段电梯之间的移动平台不适合电动轮椅，电动轮椅使用者可租借手动轮椅转乘。' },
    refs: [['布拉格市旅游局', '天文钟报时、老城市政厅开放、参观票、团体导览时长与轮椅通道', 'https://prague.eu/en/objevujte/old-town-hall-with-astronomical-clock-staromestska-radnice-s-orlojem/']],
  },
  Q193369: {
    checked,
    duration: '第三庭院游客信息中心提供语音导览器。96 个讲解点的录音合计约 3 小时，可以按兴趣选听，另留步行和排队时间。',
    hours: pragueCastleHours,
    temporary: {
      until: '2027-01-01', timeZone: 'Europe/Prague',
      hours: pragueCastleHours + '圣维特大教堂特别开放时间：2026 年 12 月 17、29 日 09:00–16:00，24 日 08:00–12:00，25 日 13:00–15:30，26 日及 2027 年 1 月 1 日 12:30–17:00，2026 年 12 月 31 日 09:00–15:00。以上日期均提前 20 分钟停止入场。',
    },
    fee: '主线路联票含圣维特大教堂、旧皇宫、圣乔治大教堂和黄金巷。成人 450 捷克克朗，优惠票 300 克朗，家庭票 950 克朗。未满 6 岁免费，登大教堂南塔另购票。',
    booking: '主线路联票两天有效，每座建筑只能进入一次。家庭票仅在城堡内的游客信息中心出售。官方人工导览至少 4 人成团，建议提前预订，在第三庭院游客信息中心支付讲解费。',
    refs: [
      ['布拉格城堡管理局', '城堡区域和历史建筑开放时间', 'https://www.hrad.cz/en/prague-castle-for-visitors/opening-hours'],
      ['布拉格城堡管理局', '圣维特大教堂 · 2026 年 12 月及 2027 年元旦特别开放时间', 'https://www.hrad.cz/en/prague-castle-for-visitors/current-closures/limited-opening-hours-in-st.-vitus-cathedral-in-december-2026-and-january-2027-13924'],
      ['布拉格城堡管理局', '各路线购票方式与家庭票', 'https://www.hrad.cz/en/prague-castle-for-visitors/tickets'],
      ['布拉格城堡管理局', '票价表 · 包含建筑与有效期（PDF）', 'https://www.hrad.cz/file/edee/cs/prazsky-hrad-pro-navstevniky/vstupenky/prazsky-hrad_cenik-vstupu_a3_en.pdf'],
      ['布拉格城堡管理局', '语音导览时长与人工讲解预订', 'https://www.hrad.cz/en/prague-castle-for-visitors/guided-tours'],
    ],
  },
  Q188112: {
    checked,
    duration: '主馆万神殿（Pantheon）团体导览约 60 分钟，参观大楼梯、大厅的绘画与人物雕塑，不含登穹顶。儿童博物馆每场 90 分钟，须按票面结束时间离场。',
    hours: '瓦茨拉夫广场馆区通常每日 10:00–18:00 开放，节假日另查日历。',
    fee: '主馆区成人票 360 捷克克朗，优惠票 260 捷克克朗。儿童博物馆和捷克新闻摄影展不包含在内。',
    booking: '可在线、在官方应用、售票机或窗口购票。客流达到上限时会暂缓入馆，已有票的观众优先入场。万神殿导览只在工作日接待 10–30 人的团体，须提前 7 天预约，讲解另收费。',
    luggage: { storage: true, free: 'storage', text: '新馆与历史馆都设有免费衣帽间。超过 40 × 30 × 20 厘米的背包和行李，以及雨伞，均须寄存。婴儿车不能带入儿童博物馆，可存放在衣帽间。' },
    access: '地铁 A 线、C 线到 Muzeum 站。',
    mobility: { wheelchair: 'free', text: '推婴儿车参观请从新馆入内。两座馆舍的衣帽间均可免费借用轮椅。' },
    refs: [['捷克国家博物馆', '瓦茨拉夫广场馆区 · 开放、票务、导览时长及预约、地铁、行李寄存、轮椅与婴儿车', 'https://www.nm.cz/en/visit-us/buildings/museum-complex-of-the-national-museum']],
  },
  Q5943: {
    checked,
    hours: '教堂内部通常周一至周六 09:00–11:30、13:00–16:30，周日和节日 13:00–16:30。南塔 09:00–19:00，18:15 停止登塔，北塔另有日历。',
    fee: '教堂参观区、南塔、北塔、地下墓穴分别售票，各项成人 8 欧元，6–14 岁儿童 3 欧元。全包票成人 29 欧元，6–14 岁 7 欧元。',
    access: '另有 1A、2A、3A 路公交停靠。',
    mobility: { text: '需要无台阶通道可选教堂内部和设有电梯的北塔。' },
    refs: [['维也纳斯德望主教座堂', '教堂与塔楼 · 参观时段、票种和无障碍路线', 'https://stephansdom-wien.at/besichtigung']],
  },
  Q95569: {
    checked,
    luggage: withLockers('外套、雨伞和日常用包可在衣帽间免费寄存，另设寄存柜。馆方明确不提供旅行行李寄存。', { free: 'storage' }),
    duration: '按预约时段进馆后，开放时间内不限停留时长。私人导览有 60 分钟和 90 分钟两种，可选择常规导览或特展讲解。',
    mobility: { text: '行动不便或推婴儿车的游客可从 Burgring 5 号侧门进入，由工作人员引导至电梯。' },
    hours: '通常每日 10:00–18:00，周四延长至 21:00，提前 15 分钟清场。圣诞节前后另查日历。',
    booking: '购票时须选入场时段，馆方建议提前线上预约。',
    fee: '成人票线上 22 欧元、现场 24 欧元；未满 19 岁免费。常规私人导览 60 分钟 100 欧元、90 分钟 155 欧元，周四晚间或特展导览分别为 140、210 欧元。导览费用不含入馆票。',
    refs: [['维也纳艺术史博物馆', '开放、分时预约、线上和现场票价、寄存、无障碍入口与私人导览时长', 'https://www.khm.at/en/visit']],
  },
  Q46242: {
    checked,
    hours: '宫内的茜茜博物馆每天 09:00–17:30 开放，16:30 最后入场。霍夫堡内其他馆舍另有安排。',
    booking: '参观茜茜博物馆和皇家居室须选入场时段，购票时可选择是否参加导览。',
    fee: '茜茜博物馆普通成人票 27 欧元，含导览成人票 33 欧元。这不是整个霍夫堡的通票。',
    refs: [['霍夫堡茜茜博物馆', '茜茜博物馆与皇家居室 · 日票与开放时间', 'https://www.sisimuseum-hofburg.at/en/']],
  },
  Q211818: {
    checked,
    duration: '预约时段规定入场时间。入馆后参观不限时，最晚须在各馆闭馆前离开。',
    hours: belvedereHours,
    temporary: {
      from: '2026-12-13', until: '2027-01-03', timeZone: 'Europe/Vienna',
      hours: belvedereHours + '2026 年 12 月 19 日至 2027 年 1 月 3 日，上美景宫延长至 19:00。12 月 24 日例外：上、下美景宫均在 14:00 闭馆，美景宫 21 全天关闭；12 月 31 日美景宫 21 在 18:00 闭馆。',
    },
    address: '上美景宫：Prinz-Eugen-Straße 27；下美景宫：Rennweg 6；美景宫 21：Arsenalstraße 1。均在维也纳第三区（1030 Wien）。',
    fee: '官网核对当日的普通票价：上美景宫 23 欧元，下美景宫 20 欧元，美景宫 21 为 12 欧元。上、下两馆当日联票 32 欧元，三馆当日联票 34 欧元。未满 19 岁免费。请按参观日期确认价格。',
    booking: '上、下美景宫分别购票时需选入场时段。购买联票时先选上美景宫的时段，其他所含馆区可在同一天参观。',
    refs: [
      ['美景宫博物馆', '各馆地址、开放时间、停留时长、节日安排与优惠票', 'https://www.belvedere.at/en/visit'],
      ['美景宫博物馆', '单馆票、两馆与三馆联票和时段选择', 'https://www.belvedere.at/en/tickets'],
    ],
  },
  Q371908: {
    checked,
    hours: '阿尔贝蒂娜主馆每日 10:00–18:00，周三、周五延长至 21:00。节日及现代馆另有安排。',
    duration: '私人团体导览有 60 分钟和 90 分钟两种，每组最多 25 位游客。',
    fee: '主馆普通票 20.90 欧元，65 岁及以上或未满 26 岁 17.50 欧元，未满 19 岁免费。私人团体导览另收费，60 分钟每组 125 欧元，90 分钟每组 155 欧元，均不含门票。',
    booking: '可预约德语或英语私人团体导览。需要其他语言请联系馆方艺术教育部门。',
    mobility: { text: '主馆各层均可乘电梯或升降平台抵达。轮椅使用者或有其他无障碍需求的游客，请在预约私人导览时说明。' },
    refs: [
      ['阿尔贝蒂娜博物馆', '各馆开放时间', 'https://www.albertina.at/en/visit/opening-hours/'],
      ['阿尔贝蒂娜博物馆', '主馆与现代馆票价', 'https://www.albertina.at/en/visit/tickets/'],
      ['阿尔贝蒂娜博物馆', '私人团体导览 · 时长、人数、语言、预约与费用', 'https://www.albertina.at/en/visit/program/private-tours/'],
      ['阿尔贝蒂娜博物馆', '主馆无障碍通行 · 电梯与升降平台', 'https://www.albertina.at/en/visit/program/accessibility-on-site/'],
    ],
  },
  Q209937: {
    checked,
    duration: '剧院标准导览约 40 分钟。',
    fee: '剧院标准导览：27 岁起成人 18 欧元，6–26 岁 14 欧元，未满 6 岁免费。演出票和后台导览另计。',
    booking: '通常每月中旬公布下月的导览日期。可提前在线购票，余票在开始前 30 分钟现场发售；请至少提前 15 分钟抵达。',
    refs: [['维也纳国家歌剧院', '参观导览 · 语言、时长和分项票价', 'https://www.wiener-staatsoper.at/en/guided-tours/']],
  },
  Q10288: acropolis, Q242741: acropolis, Q384813: acropolis,
  Q844930: {
    checked,
    access: '去卫城可从地铁 2 号线 Akropoli 站步行约 12 分钟。去古市集可乘 1、3 号线到 Monastiraki 站，从广场步行约 4 分钟到 Adrianou 街 24 号入口。',
    hours: '古市集遗址区通常 08:00 开门，4–8 月 20:00 关闭，9 月上、下半月分别在 19:30、19:00 关闭，10 月上、下半月分别在 18:30、18:00 关闭，11 月至次年 3 月 17:00 关闭。提前 20 分钟停止入场。阿塔罗斯柱廊博物馆周二 10:00 开馆，节假日另查。',
    fee: '雅典古市集全票 20 欧元、优惠票 10 欧元。11 月至次年 3 月每月第一个和第三个周日免费。以上仅适用于古市集，卫城另行售票。',
    refs: [
      ['希腊文化遗产管理机构', '雅典古市集 · 入口、开放时间、票价和免费日', 'https://www.hh.gr/en/destinations/ancient-agora-athens/'],
      acropolis.refs[0],
    ],
  },
  Q2071883: {
    checked,
    access: '换个角度看崖壁，也可以从费拉湾、阿西尼奥斯港（Athinios）、伊亚下方的阿穆迪湾（Ammoudi）或 Vlychada 乘船巡游。订船前先确认集合码头。',
    refs: [santoriniSailing],
  },
  Q1547142: {
    checked,
    duration: '上岛后步行到火山口约需 20–30 分钟，不含船程和返程。',
    access: '前往火山岛的船可从 Gialos 或 Athinios 出发。上岛后要徒步，建议穿包脚鞋，带好饮水。',
    refs: [
      ['希腊国家旅游局', '新卡美尼岛 · 登船地点与登顶步行时间', 'https://www.visitgreece.gr/en/experiences/nature/volcanoes/the-volcanoes-of-santorini'],
      ['希腊国家旅游局', '火山徒步 · 鞋履、防晒与饮水', 'https://www.visitgreece.gr/en/experiences/activities/sport-activities/santorinis-volcano-tour'],
      santoriniSailing,
    ],
  },
  Q500444: {
    checked,
    hours: '周二关闭。4–10 月 08:30–17:00，11 月至次年 3 月 08:30–15:30，提前 20 分钟停止入场。1 月 1 日、3 月 25 日、5 月 1 日、复活节当天及 12 月 25、26 日关闭。',
    fee: '免费参观。',
    access: '可从地铁 Agia Marina 站换乘 876 或 866 路公交，到 Psychiatric Hospital – Dafni Monastery 站下车。',
    address: 'Iera Odos 路尽头，12461 Haidari',
    refs: [['希腊文化遗产管理机构', '达夫尼修道院 · 交通、季节开放时间和免费入场', 'https://www.hh.gr/en/destinations/dafni-monastery/']],
  },
  Q421232: {
    checked,
    address: 'Akrotiri 84700, Thera（圣托里尼岛）',
    hours: '11 月至次年 3 月 08:30–15:30，周二关闭。4–10 月周一和周四同样为 08:30–15:30，其余日期 08:00 开放，4–8 月 20:00 关闭，9–10 月分阶段提前至 18:00。闭园前 20 分钟停止入场，节假日另查。',
    access: '从阿克罗蒂里村步行到考古遗址约 30 分钟，开车约 6 分钟。导航时请区分村庄和遗址。',
    fee: '遗址区全价 20 欧元，优惠票 10 欧元。11 月至次年 3 月每月第一个和第三个周日免费。',
    refs: [['希腊文化遗产管理机构', '阿克罗蒂里遗址 · 参观时间与票价', 'https://www.hh.gr/en/destinations/akrotiri-thera/']],
  },
  Q208811: {
    checked,
    luggage: { storage: true, text: '可携行李入场，也可将行李存放在入口区域。个人随身物品请自行保管。' },
    duration: '语音导览约 30 分钟，有中文版本，普通票和优惠票均含语音导览。',
    hours: '3–10 月 08:00–19:00，11 月至次年 2 月 08:00–17:00。',
    fee: '普通票 12 欧元，优惠票 6 欧元，均含体育场博物馆。',
    booking: '可在体育场售票处用现金或银行卡购票，票限当天使用。优惠票和免费票需在窗口出示证明。',
    access: '可乘有轨电车 6 号线至 Zappeio 站，或从地铁 Syntagma、Akropoli、Evangelismos 站步行前往。',
    mobility: { text: '行动不便者可到达田径场和廊道，进入博物馆须走楼梯，没有电梯。' },
    refs: [
      ['帕那辛纳克体育场', '参观时段、语音导览时长、门票与到达方式', 'https://www.panathenaicstadium.gr/en/visit/'],
      ['帕那辛纳克体育场', '行李寄存、无障碍通行与博物馆楼梯', 'https://www.panathenaicstadium.gr/en/frequent-questions/'],
    ],
  },
  Q157298: {
    checked,
    temporary: {
      until: '2027-06-03', timeZone: 'Europe/Berlin',
      hours: '博物馆岛主馆正在闭馆修缮。馆方计划于 2027 年 6 月 4 日重新开放北翼和中央馆舍的部分展区，包括佩加蒙祭坛展厅。',
      booking: '馆方已开始预售重开后的分时入场票。请确认票面日期和展馆名称，全景展馆与主馆是不同的参观地点。',
    },
    refs: [
      ['柏林国立博物馆', '佩加蒙博物馆 · 分区重开计划', 'https://www.smb.museum/en/museums-institutions/pergamonmuseum/plan-your-visit/'],
      ['柏林国立博物馆', '分时票预售公告（PDF）', 'https://www.smb.museum/fileadmin/website/Presse/Pressematerial/2026/12/PMU_Start_Ticket-VVK/PMU_261119_Start_Ticket-VVK_PM_en.pdf'],
    ],
  },
  Q82425: {
    checked,
    address: 'Pariser Platz, 10117 Berlin',
    access: '市郊铁路可选 S1、S2、S25 或 S26 线，100 路公交也到这一站。',
    refs: [
      ['柏林公共交通公司', '勃兰登堡门站 · 线路表', 'https://www.bvg.de/en/connections/station-overview/s-u-brandenburger-tor'],
      ['柏林旅游局', '勃兰登堡门 · 巴黎广场地址与建筑历史', 'https://www.visitberlin.de/en/brandenburg-gate'],
    ],
  },
  Q152252: {
    checked,
    address: 'Potsdamer Platz, 10785 Berlin',
    access: '地铁 U2 线或市郊铁路 S1、S2、S25、S26 线到 Potsdamer Platz 站。也可搭乘 M41、M48 或 200 路公交。',
    refs: [
      ['柏林公共交通公司', '波茨坦广场站 · 地铁、市郊铁路和公交', 'https://www.bvg.de/en/connections/station-overview/s-u-potsdamer-platz'],
      ['柏林旅游局', '波茨坦广场 · 地址与地图', 'https://www.visitberlin.de/en/potsdamer-platz'],
    ],
  },
  Q154563: {
    checked,
    hours: '通常周一至周六 09:00–18:00，周日 12:00–18:00。提前 1 小时停止入场。礼拜或活动可能缩短参观时段，出发前请查教堂日历。',
    fee: '普通票 15 欧元，学生等凭证优惠票 12 欧元，含语音导览。选择亲子票时，1 名成人可按相同票价带最多 4 名未满 18 岁的儿童。',
    duration: '教堂建议预留约 1.5 小时，方便边听语音导览边参观。',
    booking: '可网上或现场购票，有效期 1 年。',
    mobility: { text: '主堂、霍亨索伦家族墓室和博物馆有无障碍路线。' },
    luggage: withLockers('行李箱及大于 A3 纸的包不能带入参观区，音乐会和礼拜也适用此规定。地下层有少量寄存柜，教堂建议避免携带大件行李。'),
    access: '地铁 U5 线到 Museumsinsel 站，或搭 100、200、300 路公交到 Am Lustgarten 站。',
    refs: [
      ['柏林大教堂', '开放时间、建议游览时长、票价、语音导览、无障碍与行李规定', 'https://www.berlinerdom.de/en/visiting/service/visitors-service/'],
      ['柏林大教堂', '门票有效期与公共交通', 'https://www.berlinerdom.de/tickets'],
    ],
  },
  Q151356: {
    checked,
    luggage: { storage: false, text: '行李箱、大包等不能带上塔。背包最大尺寸为 45 × 35 × 20 厘米。现场不提供行李寄存。' },
    hours: '3–10 月通常 09:00–23:00，11 月至次年 2 月 10:00–23:00，维护日和节日另有安排。',
    fee: '观景层标准票网上标价 20 欧元起，有空位时可体验一次 VR 影片。含饮品或用餐的套票另计。',
    booking: '门票按时段入场，可提前 90 天购买。线上和现场均有售票，迟到宽限 15 分钟。',
    refs: [
      ['柏林电视塔', '入场时段、购票和行李限制', 'https://tv-turm.de/en/faqs/'],
      ['柏林电视塔', '观景标准票与套票内容', 'https://tv-turm.de/en/tickets-and-bundles/'],
    ],
  },
  Q154828: {
    checked,
    mobility: { changing: true, text: '园内多处设有换尿片设施，可在动物园地图上查位置。允许用自行车儿童拖车代替婴儿车推行。' },
    luggage: { storage: false, text: '柏林动物园不提供行李寄存服务。' },
    address: '狮门：Hardenbergplatz 8, 10787 Berlin',
    hours: '全年 09:00 开园。11 月至次年 2 月 21 日通常 16:30 闭园，15:30 停止入场；其余日期 18:00 或 18:30 闭园，17:00 停止入场。12 月 24 日提前至 14:00 闭园。',
    fee: '仅动物园日票：16 岁起网上 16 欧元起、现场 25 欧元；4–15 岁网上 7.50 欧元起、现场 12.50 欧元。未满 4 岁免费。含水族馆的成人联票网上 24 欧元起、现场 37 欧元。普通票标价含可取消的 0.50 欧元保育捐款。',
    booking: '未满 12 岁须有成人陪同。未满 4 岁也请预订免费票。普通分时票的时段只限制入园时间；联票须在同一天参观动物园和水族馆，中途不能离园。',
    refs: [
      ['柏林动物园', '全年开放和停止入场时间', 'https://www.zoo-berlin.de/en/tickets-service/opening-hours'],
      ['柏林动物园', '日票、联票、儿童票和保育捐款', 'https://www.zoo-berlin.de/en/tickets-service/tickets-pricing'],
      ['柏林动物园', '免费票预约、入园时段、狮门、行李、婴儿车、换尿片及离园规定', 'https://www.zoo-berlin.de/en/tickets-service/faq'],
      ['柏林旅游局', '动物园 · 地址与交通', 'https://www.visitberlin.de/en/zoo-berlin'],
    ],
  },
  Q208633: {
    checked,
    address: 'Ponte Vecchio, 50125 Firenze FI, Italia',
    refs: [['佛罗伦萨目的地旅游机构', '老桥 · 地址与无障碍信息', 'https://www.destinationflorence.com/en/points-interest/ponte-vecchio']],
  },
  Q271928: {
    checked,
    hours: '旧宫博物馆通常 09:00–19:00，周四提前至 14:00 闭馆。售票处均提前 1 小时关闭。',
    fee: '博物馆全票 18 欧元，18–25 岁 12 欧元。塔楼与城垛单独售票，全票 20 欧元，18–25 岁 13 欧元。',
    refs: [['佛罗伦萨市立博物馆服务机构 MUS.E', '旧宫博物馆 · 每周开放时间与分项票价', 'https://musefirenze.it/en/museum/museo-di-palazzo-vecchio/']],
  },
  Q51177: {
    checked,
    hours: '圣十字建筑群通常周一至周六 09:30–17:30，周日及部分宗教节日 14:00–17:30。17:00 停止入场，教堂主体 17:20 关闭。圣诞节关闭，免费日另有时段。',
    fee: '个人全票 10 欧元，普通票在线预订每张另收 1 欧元。',
    booking: '可在线或在建筑群售票处购票。免费票须在现场领取，优惠和免票均须出示相应证件。',
    access: '从新圣母玛利亚火车站穿过老城步行约 20 分钟可到。游客入口和售票处在教堂北侧的 Largo Bargellini。',
    mobility: { text: '轮椅坡道在教堂北侧的 Largo Bargellini。' },
    refs: [['佛罗伦萨圣十字圣殿', '参观时段、门票、优惠与无障碍入口', 'https://www.santacroceopera.it/en/organise-your-visit/']],
  },
  Q51252: {
    checked,
    mobility: { wheelchair: 'free', nursing: 'room', changing: true, text: 'Via della Ninna 有坡道通往入口柱廊。使用电动轮椅或大型助行设备请走 2 号门，轮椅与使用者合计不得超过 230 公斤。行动不便的游客可在入口处' + uffiziLoan + '二楼咖啡馆处设有哺乳室和换尿片台，开放至 18:00。' },
    luggage: { storage: true, free: 'storage', text: '雨伞、大包和背包须免费寄存。进庭院东侧柱廊下的入口后就能找到寄存处。' },
    access: '从领主广场走进乌菲兹庭院，在靠近广场一端的左侧可找到问讯处，参观入口在庭院东侧柱廊下。',
    hours: '周二至周日 08:15–18:30，售票处 17:30 关闭。周一、1 月 1 日和 12 月 25 日闭馆。',
    fee: '乌菲兹美术馆单馆全价票当天购买 25 欧元，提前购买 29 欧元。多馆联票另计。常设展语音导览机 6 欧元，可在入口凭有效证件租用，17:00 停止发放。提供英语、意大利语、法语、德语、西班牙语、波兰语、俄语和日语。',
    refs: [
      ['乌菲兹美术馆', '开放时间、票价、行李寄存、常设展语音导览与哺乳室开放时间', 'https://www.uffizi.it/en/the-uffizi'],
      uffiziAccess,
    ],
  },
  Q191739: {
    checked,
    temporary: {
      from: '2026-01-01', until: '2026-12-31', timeZone: 'Europe/Rome',
      hours: '2026 年主教座堂参观时间为周一至周六 10:15–15:45，周日和节假日不开放游览。',
    },
    fee: '进入主教座堂免费。该说明仅适用于教堂内部，不含登穹顶等项目。',
    access: '教堂右侧的 Door of the Canonici 设有坡道入口。',
    mobility: { text: '需要无台阶通道的游客可从教堂右侧的 Door of the Canonici 经坡道入内，入口有小门槛，可向工作人员求助。' },
    refs: [['佛罗伦萨目的地旅游机构', '圣母百花主教座堂 · 入场、时间和无障碍入口', 'https://www.destinationflorence.com/en/points-interest/cathedral-santa-maria-del-fiore']],
  },
  Q29286: {
    checked,
    luggage: { storage: true, free: 'storage', text: '庭院右侧有寄存处。出示有效身份证件可免费寄存，雨伞、大包和背包须在此存放。' },
    booking: '单馆票和花园联票均为实名票。',
    mobility: { wheelchair: 'free', nursing: 'room', changing: true, text: '从彼提广场到入口的坡道最大坡度约 20%，使用手动轮椅建议有人陪同。馆内可搭电梯到各楼层。行动不便的游客可在售票处' + uffiziLoan + '地下层卫生间旁有哺乳室和换尿片台，从咖啡馆或衣帽间下去都要走楼梯。' },
    hours: '周二至周日 08:15–18:30，售票处提前 1 小时关闭。周一、1 月 1 日和 12 月 25 日闭馆。',
    fee: '彼提宫单馆全价票当天购买 16 欧元，提前购买 19 欧元。含波波里花园的联票当天 22 欧元，提前购买 25 欧元。常设展语音导览每副耳机 6 欧元，有意大利语、英语、法语、西班牙语和德语。售票处 15:30 停止发放，须在 17:30 前归还。',
    refs: [
      ['乌菲兹美术馆群', '彼提宫 · 开放时间、票种、行李寄存与常设展语音导览', 'https://www.uffizi.it/en/pitti-palace'],
      uffiziAccess,
    ],
  },
  Q52505: {
    checked,
    access: '从罗马广场或圣卢西亚火车站的 Ferrovia 码头出发，可乘 ACTV 1 号水上巴士到 Rialto 站。从马可·波罗机场出发，Alilaguna 橙线也停靠 Rialto。',
    refs: [
      ['威尼斯公共交通 ACTV', '水上巴士 1 号线 · 车站、里阿尔托与圣马可', 'https://actv.avmspa.it/en/content/orari-servizio-di-navigazione-0'],
      ['Alilaguna', '机场水上交通 · 橙线各站', 'https://www.alilaguna.it/en/'],
    ],
  },
  Q189883: {
    ...dogesVisit,
    duration: '“秘密路线”（Secret Itineraries）由专人带领，约 1 小时 15 分钟，每组 2–25 人。常规展厅的自行参观时间另算。',
    fee: dogesVisit.fee + '另有含“秘密路线”导览的票种，全价 40 欧元，含上述四馆的自行参观。',
    booking: '“秘密路线”须选专门的导览场次，未满 6 岁不能参加。英语场通常为 10:00、11:30 和 13:00；6 月 15 日至 8 月 31 日，13:00 场移至 09:30。迟到超过 15 分钟将无法参加。',
    mobility: { text: '“秘密路线”部分房间狭小，楼梯陡窄，行动不便者无法通过，孕妇也不宜参加。这项限制针对该导览路线。' },
    refs: [dogesGuide, ['威尼斯市立博物馆基金会', '秘密路线 · 导览时长、场次、票价、迟到和无障碍限制', 'https://palazzoducale.visitmuve.it/en/the-museum/layout-and-collections/secret-itineraries/']],
  },
  Q52517: {
    ...dogesVisit,
    fee: '从桥内穿行属于总督宫博物馆路线。以下为博物馆票价，仅从外面看桥无需购买这张联票。' + dogesVisit.fee,
    booking: '想穿过叹息桥，请从总督宫公众入口入馆。参观监狱的路线会先下一段台阶，穿过桥内的狭窄廊道，再进入运河对面的新监狱。',
    refs: [
      ['威尼斯市立博物馆基金会', '总督宫常规路线 · 从叹息桥通往新监狱', 'https://palazzoducale.visitmuve.it/en/layout-and-collections/'],
      dogesGuide,
    ],
  },
  Q217527: {
    checked,
    access: dogesVisit.access,
    refs: [dogesGuide],
  },
  Q272781: {
    checked,
    hours: '回廊周二至周日 09:30–17:30，17:00 停止入场，售票处 16:30 关闭。教堂周二至周六 10:30–17:00，周日及宗教节日 14:00–17:00。周一、元旦、复活节周日、5 月 1 日、6 月 13 日和圣诞节关闭。',
    fee: '修道院回廊普通票 18 欧元，13–24 岁及超过 65 岁的游客半价，12 岁及以下免费。贝伦塔另售票。',
    booking: '购票时选择日期和入场时段。现场售票亭在修道院对面，也可提前网上购票。未满 12 岁须有成人陪同。',
    luggage: belemLuggage,
    refs: [
      ['葡萄牙博物馆与古迹管理机构', '热罗尼莫斯修道院 · 回廊与教堂开放安排', 'https://www.museusemonumentos.pt/en/museus-e-monumentos/mosteiro-dos-jeronimos-e-capela-de-sao-jeronimo'],
      belemPrices, belemRules,
    ],
  },
  Q76925: {
    checked,
    fee: '乘 ACTV 水上巴士游览潟湖时，普通 75 分钟联票 9.50 欧元，自首次验票起计。不含 16、19 路、赌场专线和 Alilaguna 各线。这是交通费。',
    booking: '每次出发及换乘均须验票。若要上船购票，登船时就要向工作人员提出。',
    refs: [['威尼斯公共交通运营机构 AVM', '水上巴士联票 · 价格、适用线路和验票方式', 'https://avm.avmspa.it/en/content/venice-urban-services-0']],
  },
  Q172988: {
    checked,
    hours: '教堂周一至周六 09:30–17:15，周日和节庆日 14:00–17:15，均于 16:45 停止入场。周日及节庆日上午 09:30 起可先参观博物馆和驷马露台。',
    fee: '个人日间预约票：教堂 10 欧元；加看黄金祭坛或博物馆与驷马露台，任选一项共 20 欧元；三处全票 30 欧元。未满 10 岁儿童参观教堂免费。钟楼另购票，个人票 15 欧元。',
    booking: '实名购票，按所选时段携有效身份证件入场。衣着须遮盖肩膀和膝盖。举行宗教仪式时，教堂暂停接待购票游客。',
    refs: [
      ['圣马可大教堂', '个人预约票、组合票与钟楼票价', 'https://tickets.basilicasanmarco.it/it/support/prices'],
      ['圣马可大教堂', '教堂、黄金祭坛和博物馆开放时间', 'https://tickets.basilicasanmarco.it/it/support/service'],
      ['圣马可大教堂', '实名入场、着装及宗教仪式期间的限制', 'https://tickets.basilicasanmarco.it/it/support/terms'],
      ['圣马可大教堂', '个人票价表与减免资格（PDF）', 'https://www.basilicasanmarco.it/wp-content/uploads/2026/04/11-Tariffario-Biglietti.pdf'],
    ],
  },
  Q721152: {
    checked,
    hours: '7 号桥墩体验中心（Pilar 7）每天 10:00–18:00，17:00 最后入场，12 月 25 日关闭。核对时电梯正在维修，想上观景台请先确认恢复情况。',
    fee: '持 Lisboa Card 可免费参观 7 号桥墩体验中心。这项优惠不涉及车辆通行费。',
    access: '去 7 号桥墩体验中心可乘 15 路电车，或搭乘里斯本往返卡斯凯什的火车，在 Alcântara 一带下车。',
    address: '7 号桥墩体验中心：Avenida da Índia, Pilar 7 da Ponte 25 de Abril, 1349-028 Lisboa',
    refs: [['里斯本旅游局', '4 月 25 日大桥 · 7 号桥墩体验中心时间、里斯本卡与交通', 'https://www.visitlisboa.com/en/places/pilar-7-bridge-experience']],
  },
  Q215003: {
    checked,
    luggage: belemLuggage,
    hours: '周二至周日 09:30–17:30，17:00 最后入场。周一、1 月 1 日、复活节周日、5 月 1 日、6 月 13 日和 12 月 25 日关闭。',
    fee: '贝伦塔普通票 15 欧元，13–24 岁及超过 65 岁的游客半价，12 岁及以下免费。与热罗尼莫斯修道院分别售票。',
    booking: '购票时选择入场时段，每半小时一档。可提前网上购票，现场售票亭在热罗尼莫斯修道院对面。未满 12 岁须有成人陪同。使用里斯本卡须凭卡号预约，入场出示电子票和预约所用的卡。',
    refs: [
      ['里斯本旅游局', '贝伦塔 · 开放时间、闭馆日与里斯本卡预约', 'https://www.visitlisboa.com/en/places/torre-de-belem'],
      belemPrices, belemRules,
    ],
  },
  Q1133712: {
    checked,
    duration: '面向盲人和低视力游客的口述影像导览约 2 小时，涉及纪念碑四面的人物雕像和广场上的风向玫瑰图。',
    hours: '10 月至次年 2 月 10:00–18:00，3–9 月 10:00–19:00，均提前半小时停止入场。1 月 1 日、5 月 1 日及 12 月 24、25、31 日关闭。',
    fee: '观景台、展览和影片联票 10 欧元，单看展览 5 欧元。持 Lisboa Card 免费；影片只在周六、周日及节假日的 11:15 和 16:00 放映。',
    booking: '线上购票平台为 BOL，享受优惠或免票时须提供证明。视障游客可通过 se@padraodosdescobrimentos.pt 预约口述影像导览。',
    access: '也可乘火车到 Belém 站，走车站附近的人行天桥过街。',
    refs: [
      ['里斯本发现者纪念碑', '开放时间、假期与抵达路线', 'https://padraodosdescobrimentos.pt/en/contacts-schedules/'],
      ['里斯本发现者纪念碑', '观景台联票、展览票与优惠', 'https://padraodosdescobrimentos.pt/en/tickets/'],
      ['里斯本发现者纪念碑', '视障游客口述影像导览 · 路线、时长与预约', 'https://padraodosdescobrimentos.pt/atividade/visita-com-audio-descricao/'],
    ],
  },
  Q432290: {
    checked,
    hours: '周日和宗教节日不开放游览。11 月至次年 3 月周一至周六 10:00–18:00；其余月份常规时段为 09:30–19:00。官网对 4 月及部分周三、周六的时段有两种说明，建议这几天按 10:00–18:00 安排，至少提前半小时入场。',
    fee: '旅游参观票成人 7 欧元，持 Lisboa Card 或 7–12 岁儿童 5 欧元，6 岁及以下免费。数字导览另加 3 欧元。',
    refs: [
      ['里斯本主教座堂', '旅游参观时段与节假日说明', 'https://www.sedelisboa.pt/visitasturisticas/'],
      ['里斯本主教座堂', '旅游参观票及附加项目', 'https://www.sedelisboa.pt/bilheteira/'],
    ],
  },
  Q886946: {
    checked,
    hours: '蓝潟湖通常每天开放。1–5 月 08:00–20:00，6 月 1–14 日及 8 月 21 日至 12 月 31 日 08:00–22:00，6 月 15 日至 8 月 20 日 07:00–23:00。12 月 24 日 16:00 关闭，31 日 18:00 关闭。关门前 30 分钟须离开水池。',
    booking: '须提前预约。请选 Blue Lagoon 日间入场项目，Retreat Spa 是另一个单独计费的项目。',
    fee: '日间票随日期和时段浮动。核对时日间票页面列出的 Comfort 票为每人 12,990 冰岛克朗起，含毛巾、硅泥面膜和一杯指定无酒精饮料。',
    address: 'Norðurljósavegur 9, 240 Grindavík',
    access: 'Destination Blue Lagoon 提供市区多处上车点的直达接送。自驾到场停车免费。',
    refs: [
      ['冰岛蓝潟湖', '温泉分季开放日历与节日安排', 'https://www.bluelagoon.com/en/opening-hours'],
      ['冰岛蓝潟湖', '日间预约、票种与起价', 'https://www.bluelagoon.com/day-visit/the-blue-lagoon'],
      ['冰岛蓝潟湖', '动态计价、接送与停车', 'https://www.bluelagoon.com/travel-professionals/blue-lagoon-factsheet'],
    ],
  },
  Q945753: {
    checked,
    access: '湖的南段是 Hljómskálagarðurinn 公园。环湖途中留意长椅之间的小雕塑，观鸟时请勿投喂野鸭。',
    fee: '沿托宁湖畔步行、观鸟免费。',
    refs: [
      ['雷克雅未克市政府', '托宁湖、公园与保护区小径的季节限制', 'https://reykjavik.is/en/hljomskalagardurinn-tjornin-and-vatnsmyri'],
      ['雷克雅未克旅游局', '免费游览项目 · 托宁湖环湖步道', 'https://visitreykjavik.is/free-things-to-do-in-reykjavik'],
      ['雷克雅未克旅游局', '托宁湖 · 观鸟提示', 'https://visitreykjavik.is/top-free-things-do-reykjavik'],
    ],
  },
  Q107370: {
    checked,
    hours: '道路畅通时公园本身全天开放。Leirar 服务中心 4–10 月 09:00–18:00，11 月至次年 3 月 09:00–17:00，圣诞和元旦期间另有安排。',
    duration: '从游客中心旁的观景台下到阿尔曼纳峡谷，按地图上的红线走议会旧址主步道，约 3–4 公里、1–2 小时。另看游客中心的互动展需约 40 分钟。',
    access: '前往游客中心可停在 Hakið 的 P1 停车场；去 Öxarárfoss 瀑布可选下方的 P2。',
    fee: '公园指定停车场按车收取当日停车服务费：5 座及以下乘用车 1,000 冰岛克朗，6–9 座 1,200 冰岛克朗。缴费后当天可在 P1、P2、P5 使用，并非按人收取的门票。',
    refs: [
      ['辛格韦德利国家公园', '主步道地图、距离和游览时长（PDF）', 'https://www.thingvellir.is/media/yn1lbq12/thinghelgi_en_gun_min.pdf'],
      ['辛格韦德利国家公园', '游客中心位置与互动展时长', 'https://www.thingvellir.is/en/things-to-do/visitor-centre/'],
      ['辛格韦德利国家公园', '公园开放与冬季道路条件', 'https://www.thingvellir.is/en/education/news/general-news/opening-during-christmas', '2022-12-19'],
      ['辛格韦德利国家公园', 'Leirar 服务中心分季开放时间', 'https://www.thingvellir.is/en/service/service-centre/'],
      ['辛格韦德利国家公园', '停车场位置与服务费', 'https://www.thingvellir.is/en/service/parking-service/'],
    ],
  },
  Q271466: {
    checked,
    hours: '冬季（9 月 1 日至次年 5 月中旬）通常 10:00–17:00，16:45 停止登塔。礼拜、音乐会和其他仪式可能提前结束参观。',
    booking: '登塔票仅在教堂门厅左手边的商店现场购买，不能提前预约。票限购买当日使用一次。',
    fee: '登塔成人票 1,500 冰岛克朗，7–16 岁 200 冰岛克朗。学生持有效学生证可买 1,000 冰岛克朗的优惠票。',
    refs: [['哈尔格林姆教堂', '教堂与钟塔开放日历、登塔票', 'https://www.hallgrimskirkja.is/en-gb/opnunartimar']],
  },
  Q177174: {
    checked,
    hours: '每日 10:00–19:00。',
    fee: '普通门票 3,900 冰岛克朗。',
    refs: [['冰岛阴茎博物馆', '开放时间、地址与门票', 'https://www.phallus.is/']],
  },
  Q38577: {
    checked,
    duration: '从步道起点徒步往返约 4 小时，途中要过河并经过高处。',
    access: '沿 47 号公路到鲸湾的 Botnsdalur 山谷，从 Botnsá 河边的步道起点出发。冬季步道危险，旅游局建议具备徒步经验并备齐装备。',
    refs: [['冰岛西部旅游局', '格利穆尔瀑布 · 公路、徒步起点、往返时长与冬季路况', 'https://www.west.is/en/place/glymur']],
  },
  Q505950: {
    checked,
    duration: '宫内免费多媒体导览约 1 小时，可按自己的节奏参观。另有适合 7–11 岁儿童的家庭多媒体导览，可以在宫里寻找独角兽和狮子图案。',
    luggage: { storage: false, text: '宫内没有衣帽间，个人物品须随身携带。可带手提包和小背包，超过 45 × 20 × 30 厘米的包不得带入。附近的 Waverley 火车站提供行李寄存。' },
    mobility: { nursing: 'allowed', text: '婴儿车通常可入内，繁忙时须停在入口内的指定区域。可向工作人员索取婴儿背带或腰凳。宫内各处均可哺乳，Mews Courtyard 内有婴儿护理设施，建议参观前先使用。' },
    hours: '全年均有公众参观日。这里也是英国王室在苏格兰的官邸，6 月底至 7 月初通常举行王室活动，请按日期核对开放安排。',
    temporary: [
      {
        from: '2026-11-01', until: '2026-12-31', timeZone: 'Europe/London',
        hours: '2026 年 11–12 月周四至周一 09:30–16:30，15:15 停止入场。12 月 22、29 日两个周二加开，12 月 23–26 日闭馆。',
        fee: '2026 年标准票提前购买和当日购买分别为：成人 22、26 英镑，18–24 岁 14、17 英镑，5–17 岁及残障人士 11、13 英镑。未满 5 岁及无障碍陪同人员免费。' + holyroodFees,
      },
      {
        from: '2027-01-01', until: '2027-12-31', timeZone: 'Europe/London',
        hours: '2027 年通常周四至周一开放，5 月 27 日至 6 月 23 日、7 月 5 日至 9 月 6 日每天开放。4–10 月 09:30–18:00，16:30 停止入场；其余月份 09:30–16:30，15:15 停止入场。元旦 11:00 开馆。5 月 18–26 日、6 月 24 日至 7 月 4 日、12 月 24–26 日闭馆。',
        fee: holyroodFees,
      },
    ],
    refs: [
      ['王室收藏信托', '霍利鲁德宫 · 2026、2027 年标准票价与购票', 'https://www.rct.uk/visit/palace-of-holyroodhouse'],
      ['王室收藏信托', '霍利鲁德宫 · 多媒体导览时长、行李、婴儿车、哺乳与婴儿护理', 'https://www.rct.uk/visit/palace-of-holyroodhouse/practical-information'],
      royalCalendar,
      ['英国王室', '霍利鲁德宫 · 公众参观和王室活动', 'https://www.royal.uk/royal-residences-the-palace-of-holyroodhouse'],
    ],
  },
  Q942713: {
    checked,
    mobility: { changing: true, text: 'The Mound 的 National 馆主入口有坡道，馆内可使用轮椅，设有无障碍卫生间和换尿片设施。' },
    hours: '位于 The Mound 的 National 馆通常每天 10:00–17:00 开放。',
    fee: '普通入馆免费。',
    luggage: withLockers('可使用寄存柜存放随身物品。展厅内可带小背包，超过 55 × 40 × 20 厘米的包不得带入。'),
    refs: [
      ['爱丁堡官方旅游指南', '苏格兰国家画廊 · 开放时间、入馆、无障碍设施与换尿片', 'https://edinburgh.org/point-of-interest/national-galleries-of-scotland-national/'],
      ['苏格兰国家美术馆', '展厅参观规则 · 行李尺寸与寄存柜', 'https://www.nationalgalleries.org/visit/visitor-guidelines'],
    ],
  },
  Q233737: {
    checked,
    access: '缆车南站位于海洋馆旁的 Passeio de Neptuno，北站在旧达伽马塔旁的 Passeio das Tágides。单程约 8–12 分钟，缆车沿岸行驶，不跨河。',
    refs: [['里斯本旅游局', '万国公园河岸缆车 · 南北两个观景起点和乘车时长', 'https://www.visitlisboa.com/en/places/telecabine-lisboa']],
  },
  Q212065: {
    checked,
    duration: '游览城堡的主要景点，管理方建议至少预留 2 小时。',
    access: '从爱丁堡 Waverley 火车站步行至城堡，沿途一直上坡。城堡没有普通公共停车场。',
    mobility: { wheelchair: 'available', text: '城堡入口有不平的石路和陡坡，可请入口工作人员安排接驳车前往皇冠广场。车上可容纳 1 位轮椅使用者和另外 3 位乘客。现场另有少量手动轮椅，先到先借。' },
    hours: '4–9 月 09:30–18:00，10 月至次年 3 月通常 09:30–17:00，提前 1 小时停止入场。12 月 25、26 日关闭，圣诞前夕及元旦另有安排。',
    fee: '16–64 岁普通成人票线上 23.50 英镑，现场 26 英镑。',
    refs: [
      ['苏格兰历史环境局', '城堡开放时间和建议游览时长', 'https://www.edinburghcastle.scot/plan-your-visit/opening-times/'],
      ['苏格兰历史环境局', '票种与在线价格', 'https://www.edinburghcastle.scot/plan-your-visit/tickets/'],
      ['苏格兰历史环境局', '火车站步行路线和停车安排', 'https://www.edinburghcastle.scot/plan-your-visit/getting-here/'],
      ['苏格兰历史环境局', '城堡无障碍路线、接驳车和手动轮椅', 'https://www.edinburghcastle.scot/plan-your-visit/access-guide/'],
    ],
  },
  Q1633842: {
    checked,
    luggage: withLockers('0 层入口大厅设有自助寄存柜，最大柜的高、宽、深为 58 × 44 × 66 厘米。全天寄存 3 英镑起，需用智能手机配合移动支付或信用卡。用现金可先去馆内商店买兑换券。'),
    mobility: { wheelchair: 'free', changing: true, text: '到馆后可在咨询台免费借轮椅，不能提前预约。婴儿车可停放在苏格兰展区 1 层的“苏格兰王国”展厅后方。多数楼层设有换尿片设施。' },
    hours: '每日 10:00–17:00，12 月 25 日闭馆。12 月 26 日和 1 月 1 日中午 12:00 开馆。',
    fee: '入馆免费，部分特展收费。到馆后可扫码使用免费的 Smartify 语音导览，馆藏精选路线也提供英国手语版本。',
    refs: [
      ['苏格兰国立博物馆', '参观实用信息、寄存柜尺寸与换尿片设施', 'https://www.nms.ac.uk/national-museum-of-scotland/plan-your-visit'],
      ['苏格兰国立博物馆', '免费语音导览与亲子探索路线', 'https://www.nms.ac.uk/national-museum-of-scotland/see-and-do/tours-and-trails'],
      ['苏格兰国立博物馆', '无障碍服务 · 轮椅、婴儿车与寄存柜收费', 'https://www.nms.ac.uk/national-museum-of-scotland/plan-your-visit/accessibility'],
    ],
  },
  Q712311: {
    checked,
    hours: '亚瑟王座所在的荷里路德公园全年全天开放，部分道路和步道可能临时封闭。',
    fee: '进入荷里路德公园免费。',
    access: '管理方目前禁止机动车进入 High Road 和 Dunsapie Loch 停车场，行人仍可通行。Radical Road 北段因落石风险关闭。',
    refs: [['苏格兰历史环境管理机构', '荷里路德公园 · 开放、步道和交通限制', 'https://www.historicenvironment.scot/visit/all/holyrood-park/plan-your-visit/']],
  },
  Q1547466: {
    checked,
    duration: '手机语音导览约 25 分钟，可自行暂停和继续播放。建议自备耳机。',
    hours: stGilesHours,
    temporary: {
      from: '2026-12-13', until: '2026-12-15', timeZone: 'Europe/London',
      hours: '2026 年 12 月 15 日暂停游客参观。其他日期：' + stGilesHours,
    },
    fee: '年满 16 岁的非苏格兰居民普通参观票 12 英镑，有无障碍需求的游客可购 10 英镑通行票，含一张免费陪同票。随行的未满 16 岁游客可加订免费票。苏格兰居民可申请免费年证。',
    booking: '普通票含教堂主厅、蓟花礼拜堂和导览，有效期 12 个月。提前购票可走快速入场通道。居民年证须先网上申请，再带住址证明到场激活。',
    mobility: { wheelchair: 'available', text: '轮椅可从西侧正门经坡道进入。现场有两辆手动轮椅可借，请询问工作人员。蓟花礼拜堂和部分侧廊仍有台阶，改造完成前轮椅无法进入。' },
    luggage: { storage: false, text: '教堂没有衣帽间或寄存处，行李须随身保管。' },
    refs: [
      ['圣吉尔斯大教堂', '参观安排、语音导览时长与票种范围', 'https://www.stgilescathedral.org.uk/visit-us'],
      ['圣吉尔斯大教堂', '临时闭馆、票价、无障碍通行、安静时段与最后入场', 'https://www.stgilescathedral.org.uk/faq'],
      ['圣吉尔斯大教堂', '无障碍通行、手动轮椅借用与行李寄存规定', 'https://www.stgilescathedral.org.uk/access'],
    ],
  },
  Q1049562: {
    checked,
    duration: '管理方建议留出 1.5–3 小时，参加导览或参观多个展览时可多留些时间。',
    hours: '一般每天 09:00–16:00。好望堡官网提示不同页面的停止售票时间及节日安排有出入，节假日或临近闭馆前到访请先确认。',
    fee: '标准成人票 50 南非兰特，符合条件的儿童和退休人士 25 南非兰特。',
    refs: [['好望堡', '开放时间、建议时长、标准票价与假日说明', 'https://castleofgoodhope.co.za/index.php/plan-your-visit']],
  },
  Q201219: {
    checked,
    luggage: { storage: true, text: '大包、大背包、行李及超过 40 × 40 厘米的包裹不能带入展厅，可以放在寄存处。' },
    hours: '馆方列出常规开馆时间为 08:00，官方票务页列为 09:00。建议按 09:00 安排，16:00 停止入场，17:00 闭馆。斋月 09:00–16:00，15:00 停止入场。',
    fee: '开罗解放广场的埃及古物博物馆：外国游客成人 550 埃及镑，学生 275 埃及镑。' + egyptDiscount + '与吉萨的大埃及博物馆是两处场馆。',
    booking: egyptBooking,
    refs: [
      ['埃及旅游与文物部', '埃及古物博物馆 · 普通及斋月时间、票价与行李寄存', 'https://egymonuments.gov.eg/museums/egyptian-museum/'],
      ['埃及旅游与文物部', '埃及古物博物馆 · 票务平台入场时段及优惠', 'https://egymonuments.com/en/locations/details/EgyptianMuseum'],
      egyptFAQ,
    ],
  },
  Q192418: {
    checked,
    hours: '萨卡拉遗址区每日 08:00–16:00，斋月 15:30 最后入场。金字塔内部的参观安排另查。',
    fee: '外国游客参观萨卡拉遗址区，成人 600 埃及镑、学生 300 埃及镑。' + egyptDiscount + '左塞尔金字塔单列票价为成人 280 埃及镑、学生 140 埃及镑，南墓另计。',
    booking: egyptBooking,
    refs: [
      ['埃及旅游与文物部', '萨卡拉遗址区与左塞尔金字塔分项票价', 'https://egymonuments.gov.eg/archaeological-sites/saqqara/'],
      ['埃及旅游与文物部', '萨卡拉遗址区 · 最后入场时间及优惠', 'https://egymonuments.com/en/locations/details/SaqqaraMonuments'],
      egyptFAQ,
    ],
  },
  Q191687: {
    checked,
    access: '在埃及文物部门的地图上，古城遗址列在 Ayn Shams City 名下。定位时找辛努塞尔特一世方尖碑（Obelisk of Senwosret I），可以避开同名的现代城区。',
    refs: [
      ['埃及旅游与文物部', '艾因夏姆斯 · 古城遗址与原址方尖碑', 'https://egymonuments.gov.eg/en/archaeological-sites/ayn-shams-city/'],
      ['埃及旅游与文物部', '现代赫里奥波里斯街区的位置及沿革', 'https://egymonuments.gov.eg/en/archaeological-sites/heliopolis/'],
    ],
  },
  Q101583: {
    checked,
    duration: '旅游局建议为东岸的卢克索神庙和卡纳克神庙合计留出 4–5 小时，不含西岸遗址。',
    access: '东岸的卢克索神庙和卡纳克神庙相距约 2.5 公里。想看帝王谷和王后谷，可乘渡船到西岸，再换乘出租车或巴士。',
    refs: [
      ['埃及旅游局', '古底比斯东岸 · 神庙间距与建议游览时间', 'https://www.experienceegypt.eg/en/attraction-details/299/east-bank'],
      luxorGuide,
    ],
  },
  Q750209: {
    checked,
    access: '从东岸可乘客渡过河，再换车沿主路到巨像前。问路时可用西岸文物管理部门的售票处作地标，两座石像就在附近。',
    refs: [luxorGuide],
  },
  Q13217298: gizaPlateau, Q37200: gizaPlateau, Q130958: gizaPlateau,
  Q133423: {
    checked,
    hours: westBankHours + '计划看某座王陵时请再核对该墓室的开放安排。',
    fee: '帝王谷外国游客普通票成人 750 埃及镑、学生 375 埃及镑。' + egyptDiscount + '具体可进入的墓室以所购票种为准。',
    booking: egyptBooking,
    refs: [
      ['埃及旅游与文物部', '帝王谷 · 开放和票价', 'https://egymonuments.gov.eg/archaeological-sites/valley-of-the-kings/'],
      ['埃及旅游与文物部', '帝王谷 · 最后入场时间及优惠', 'https://egymonuments.com/en/locations/details/ValleyOfKings'],
      egyptFAQ,
    ],
  },
  Q260386: {
    checked,
    hours: westBankHours,
    fee: '王后谷遗址区外国游客成人 220 埃及镑，学生 110 埃及镑。' + egyptDiscount,
    booking: egyptBooking,
    refs: [['埃及旅游与文物部', '王后谷 · 入场时段、票价与适用条件', 'https://egymonuments.com/en/locations/details/ValleyOfTheQueens'], egyptFAQ],
  },
  Q373909: {
    checked,
    hours: '哈特谢普苏特祭庙' + westBankHours,
    fee: '哈特谢普苏特祭庙外国游客成人 440 埃及镑，学生 220 埃及镑。' + egyptDiscount + '此票只适用于这座祭庙。',
    booking: egyptBooking,
    refs: [['埃及旅游与文物部', '哈特谢普苏特祭庙 · 入场时段、票价与适用条件', 'https://egymonuments.com/en/locations/details/HatshepsutTemple'], egyptFAQ],
  },
  Q835309: {
    checked,
    hours: '墓室通常每天 06:00–17:00 开放。',
    fee: '图坦卡蒙墓单列外国游客票价：成人 700 埃及镑、学生 350 埃及镑。帝王谷遗址区另有票价。',
    refs: [['埃及旅游与文物部', '图坦卡蒙墓 · 开放和单项票价', 'https://egymonuments.gov.eg/monuments/tomb-of-tutankhamun/']],
  },
  Q739993: {
    checked,
    hours: '日间游客 06:00–18:00 进出园。园内过夜另有安排。',
    booking: '可在肯尼亚野生动物管理局的 eCitizen 平台购买单园入场票。园内仅可在指定区域下车，请勿携带一次性塑料制品。',
    fee: '内罗毕国家公园单园保护费：一般非居民游客成人 80 美元，5–17 岁儿童 40 美元。东非公民、肯尼亚居民及其他非洲国家公民另有费率。车辆和导览另计。',
    access: '自驾可从 Nyayo 国家体育场沿 Lang’ata Road 前往。',
    refs: [
      ['肯尼亚野生动物管理局', '内罗毕国家公园 · 园门时间、票价和入园须知', 'https://www.kws.go.ke/nairobi-national-park'],
      ['肯尼亚野生动物管理局', '保护费 · 单园票和联票价目表（PDF）', 'https://kws.go.ke/wp-content/uploads/2026/05/KWS-Conservation-Fee-October-2025.pdf'],
      ['肯尼亚野生动物管理局', '内罗毕国家公园 · 公路路线及车辆费', 'https://kws.go.ke/node/427'],
    ],
  },
  Q1137533: {
    checked,
    access: '在 Rue Ibn Khaldoun 一带找方形石塔，塔身上部有白色和绿色瓷砖装饰。',
    address: 'Rue Ibn Khaldoun, Marrakech',
    refs: [['马拉喀什地区旅游局', '库图比亚清真寺 · 街道、地图与宣礼塔', 'https://visitmarrakech.com/fr/lieux/mosquee-koutoubia']],
  },
  Q258348: {
    checked,
    access: '想了解广场上的说唱和围观表演，可步行至 Rue Ibn Marine 一侧的原银行大楼，现为杰马夫纳非物质文化遗产博物馆。',
    hours: '广场旁的非物质文化遗产博物馆 10:00–18:00 开放，周二闭馆。广场本身不适用该时段。',
    refs: [['马拉喀什地区旅游局', '杰马夫纳广场 · 非物质文化遗产博物馆地址、展览与开馆时间', 'https://visitmarrakech.com/fr/lieux/musee-du-patrimoine-immateriel-jamaa-el-fna']],
  },
  Q4837210: {
    checked,
    access: '从铁匠广场（Place des Ferblantiers）方向过来，穿过小巷就能找到通往王城的石门。穿门后可以把卡斯巴清真寺和萨阿德王朝陵墓连着看。',
    refs: [['马拉喀什地区旅游局', '卡斯巴街区 · 阿格瑙门与附近的古迹', 'https://visitmarrakech.com/en/places/the-kasbah'], marrakechWalk],
  },
  Q1277747: {
    checked,
    access: '从杰马夫纳广场沿 Rue des Banques 走，左转进入 Rue Arset Lam’ache，前往铁匠广场（Place des Ferblantiers）。到广场后右转，沿途留意 Palais El Badii 的标识。',
    refs: [
      ['马拉喀什地区旅游局', '巴迪王宫 · 地图与地址', 'https://visitmarrakech.com/fr/lieux/palais-el-badii'],
      marrakechWalk,
    ],
  },
  Q1920259: {
    checked,
    hours: '马拉喀什地区旅游局列出的花园开放时间为每天 08:00–17:00。',
    access: '从王宫方向沿城墙步行至 Bab Jdid 喷泉后左转，可远望梅纳拉亭，再步行约 15 分钟抵达。',
    refs: [
      ['马拉喀什地区旅游局', '梅纳拉花园 · 地址及开放时间', 'https://visitmarrakech.com/fr/lieux/les-jardins-de-la-menara'],
      marrakechWalk,
    ],
  },
  Q1395431: {
    checked,
    hours: '花园每天 08:00–17:30，17:00 最后入园。柏柏尔艺术博物馆 08:30–17:00，16:30 最后入馆。绿洲别墅私人花园另有时间表。',
    booking: '网上购票请使用花园官网指向的 tickets.jardinmajorelle.com，入园时出示有效二维码。购票前先确认所选票种包括哪些场馆。',
    refs: [
      ['马若雷勒花园', '花园开放时间和官方售票渠道', 'https://www.jardinmajorelle.com/en/'],
      ['马若雷勒花园', '分馆选票、开闭时间和最后入场', 'https://tickets.jardinmajorelle.com/Visite'],
    ],
  },
  Q82059: {
    checked,
    address: 'Nasdaq MarketSite：4 Times Square, New York（第 43 街与百老汇交叉口）',
    access: '从宾夕法尼亚车站（Penn Station）出发，乘地铁 1、2 或 3 号线往上城方向坐一站即到。',
    refs: [['纳斯达克', '时代广场 MarketSite · 街角位置和公共交通', 'https://www.nasdaq.com/marketsite/welcome-to-times-square']],
  },
  Q13677: {
    checked,
    address: '总部：11 Wall Street, New York；建筑正面朝向宽街（Broad Street）。',
    booking: '游客进入交易大厅必须事先获得交易所许可。普通街区游览可在宽街看建筑外观。',
    refs: [
      ['纽约证券交易所', '华尔街总部与宽街大厅', 'https://www.nyse.com/nyse-events'],
      ['纽约证券交易所', '规则第 37 条 · 访客入场许可（PDF）', 'https://www.nyse.com/publicdocs/nyse/markets/nyse/rule-interpretations/2026/STANDARDS_OF_CONDUCT_ON_THE_NYSE_FLOOR_AND_TRADING_FLOOR_Reg_Memo_%286.29.2026%29.pdf', '2026-06-29'],
    ],
  },
  Q9188: {
    checked,
    luggage: { storage: false, text: '观景台禁止携带大包、行李箱、登机行李和超大件包裹。现场没有寄存柜或代存服务。' },
    duration: '参观 86 层观景台通常至少需要 1 小时。连同 102 层一起参观，一般共需 1.5–2 小时，高峰期另留等电梯的时间。',
    hours: '观景台全年每天开放，开门、停止入场和关闭时间随日期变化。请查官网的分日时间表，留意入口会先于观景台关闭。',
    fee: '86 层露天观景台 46 美元起，86 层与 102 层联票 81 美元起，均含馆内展览。未满 6 岁免费，6–12 岁和 62 岁及以上可享优惠。价格随场次变化。',
    booking: '参观观景台须预约，馆方建议提前在网上购票，现场不保证有合适时段。',
    address: '观景台入口：20 West 34th Street, New York',
    access: '地铁 34 St–Herald Square 或 34 St–Penn Station 下车后步行约 5 分钟。观景台入口在西 34 街 20 号，现场售票处在同一条街的 12 号。',
    refs: [
      ['帝国大厦', '观景台预约、参观时长、行李规定、儿童与长者优惠', 'https://www.esbnyc.com/visit/faq'],
      ['帝国大厦', '观景台楼层、联票与起价', 'https://www.esbnyc.com/buy-tickets'],
      ['帝国大厦', '观景台开放日历与入口、地铁路线', 'https://www.esbnyc.com/visit/hours-of-operation'],
    ],
  },
  Q576856: {
    checked,
    access: '想停下来从岸上看湖，可以去湖畔的 Berges du Lac 街区，在临水的餐馆旁寻找视野开阔的位置。',
    refs: [tunisGuide],
  },
  Q1291779: {
    checked,
    access: '法国门又叫 Bab Bhar。进城后沿拱廊下的市集往里走，清真寺和贝伊陵墓（Tourbet el-Bey）是两处不同的古迹。',
    refs: [tunisGuide, ['联合国教科文组织世界遗产中心', '突尼斯老城 · 宰图纳清真寺、城门与市集', 'https://whc.unesco.org/en/list/36/']],
  },
  Q2296514: {
    checked,
    access: '想多看一些新城建筑，可把主教座堂和市立剧院排在同一段步行路线上。教堂带有拜占庭和摩尔建筑的特征，剧院则以雕饰丰富的立面见长。',
    refs: [tunisGuide],
  },
  Q1429003: {
    checked,
    hours: '周一闭馆。冬季和斋月 09:30–16:30，夏季 09:00–17:00。',
    fee: '非居民票 13 突尼斯第纳尔，居民票 8 突尼斯第纳尔。',
    booking: '馆方为盲人及低视力参观者制作了可触摸的马赛克与雕塑复制品。',
    refs: [['突尼斯文化遗产开发与推广署', '巴尔杜国家博物馆 · 参观时段、居民票和无障碍展品', 'https://www.patrimoinedetunisie.com.tn/en/museums/the-national-bardo-museum/overview/']],
  },
  Q1018648: {
    checked,
    booking: '比尔萨山上的迦太基博物馆与山坡遗址是不同的参观区域。管理机构在博物馆页面注明展馆改造中，计划参观室内展厅时请先确认开放情况。',
    access: '博物馆紧邻圣路易大教堂。迦太基的遗迹还分布在安东尼浴场、罗马剧场等处，可分站游览。',
    refs: [['突尼斯文化遗产开发与推广署', '迦太基博物馆 · 位置、改造说明及周边遗址', 'https://www.patrimoinedetunisie.com.tn/en/museums/the-carthage-museum/overview/']],
  },
  Q160409: {
    checked,
    hours: '全年每日 06:00 至次日 01:00 开放。园内各场馆有各自的开放安排。',
    duration: '管理协会的经典景观步行导览约 2.09 公里，塞内卡村历史导览约 1.25 公里，两条路线各需 90 分钟。沿途都有坡道和台阶。',
    access: '经典景观导览在东 60 街与第五大道交会处的 Doris C. Freedman 广场集合。塞内卡村历史导览则在西 85 街的 Mariner’s Gate 集合。',
    refs: [
      ['中央公园管理协会', '公园开放与访客服务', 'https://www.centralparknyc.org/visit'],
      ['中央公园管理协会', '经典景观步行导览 · 起点、时长与路线', 'https://www.centralparknyc.org/activities/tours/iconic-views-of-central-park-tour'],
      ['中央公园管理协会', '塞内卡村历史导览 · 起点、时长与路线', 'https://www.centralparknyc.org/activities/tours/seneca-village-tour'],
    ],
  },
  Q9202: {
    checked,
    luggage: withLockers('持基座票或皇冠票可使用寄存柜，只游览岛上户外区域的游客须随身保管物品。登皇冠不能带任何包，寄存柜需用一枚 25 美分硬币作押金。'),
    duration: '自由岛旗杆旁出发的免费英语步行导览约 35 分钟，限户外区域。也可用船票所含的中文语音导览自行参观。持皇冠票登顶后，在皇冠内最多停留 10 分钟。',
    address: '渡轮出发地导航：纽约 1 Battery Place, New York, NY 10004；新泽西 1 Audrey Zapp Drive, Jersey City, NJ 07305',
    hours: '登岛渡轮通常每天运营，感恩节和圣诞节停航。班次随季节和码头变化。想同一天游览自由岛和埃利斯岛，船方提醒 14:00 后入场就来不及走完两岛。',
    fee: '自由岛与埃利斯岛的博物馆不收入场费，乘渡轮需购票。普通成人船票 26 美元，4–12 岁 17 美元，62 岁起 23 美元。',
    booking: '普通船票不含基座或皇冠。船票上的时间是可以开始排队的时间，并非开船时间。登皇冠须提前在 Statue City Cruises 网上预约，每单最多 4 张。登顶需走 162 级螺旋楼梯，没有电梯；儿童须身高至少 42 英寸（约 1.1 米），能自行登梯并有成人陪同。',
    access: '前往自由岛的渡轮有两处出发点：纽约曼哈顿南端的炮台公园（The Battery），以及新泽西州泽西市的自由州立公园（Liberty State Park）。购票时先确认从哪一岸上船。',
    refs: [
      ['美国国家公园管理局', '自由岛渡轮与参观票种', 'https://www.nps.gov/stli/planyourvisit/fees.htm'],
      ['美国国家公园管理局', '纽约与新泽西两处渡轮码头及导航地址', 'https://www.nps.gov/stli/planyourvisit/directions.htm'],
      ['美国国家公园管理局', '皇冠票预约、登顶条件、停留时长、寄存柜与船票时间说明', 'https://www.nps.gov/stli/planyourvisit/visit-the-crown.htm', '2026-03-30'],
      ['美国国家公园管理局', '自由岛 · 不同票种的行李寄存资格', 'https://www.nps.gov/stli/faqs.htm'],
      ['美国国家公园管理局', '自由岛 · 步行导览时长与语音导览语言', 'https://www.nps.gov/stli/planyourvisit/things2do.htm'],
      ['Statue City Cruises', '两岸渡轮日历、停航日与双岛参观时间提示', 'https://statuecitycruises.com/plan-your-visit/schedule/'],
    ],
  },
  Q160236: {
    checked,
    luggage: { text: '大包和行李箱不能入馆，衣帽间也不接收。小背包可随身携带，须背在身前或提在手中。婴儿车可进入大多数展厅，部分展览除外；不接待跑步型婴儿车或拖车。' },
    mobility: { wheelchair: 'available', text: '第五大道主馆的无障碍入口在第 81 街与第五大道交叉口，也可从第 80 街停车库进入。第 81 街入口衣帽间可借手动轮椅，先到先得。' },
    hours: '第五大道主馆周日、周一、周二、周四 10:00–17:00，周五、周六 10:00–21:00。周三、感恩节、12 月 25 日、1 月 1 日和 5 月的第一个周一闭馆。修道院分馆周五、周六也在 17:00 闭馆。',
    address: '第五大道主馆：1000 Fifth Avenue, New York, NY 10028',
    fee: '普通成人票 30 美元，长者 22 美元，学生 17 美元，12 岁及以下免费。纽约州居民和纽约、新泽西、康涅狄格三州的学生可自定付款金额，但需支付一定费用。',
    booking: '散客无需提前购票。普通票含票面当天两个馆区和展览的入场资格。在线购买自定金额票须有纽约州账单地址，新泽西州和康涅狄格州学生须持有效学生证现场购买。',
    refs: [
      ['大都会艺术博物馆', '第五大道主馆 · 参观时间、闭馆日与入场', 'https://www.metmuseum.org/plan-your-visit/met-fifth-avenue'],
      ['大都会艺术博物馆', '两馆开放时段与节日安排', 'https://www.metmuseum.org/press-releases/holidays-2026', '2026-12-07'],
      ['大都会艺术博物馆', '入馆票、适用馆区和自定金额政策', 'https://engage.metmuseum.org/admission'],
      ['大都会艺术博物馆', '参观规定 · 行李、背包和婴儿车', 'https://www.metmuseum.org/policies/visitor-guidelines'],
      ['大都会艺术博物馆', '第五大道主馆 · 无障碍入口与轮椅借用', 'https://www.metmuseum.org/en/visit-guides/accessibility'],
    ],
  },
  Q1141355: {
    checked,
    hours: '阿拉米达海事博物馆周五至周一 10:00–17:00，16:00 最后入场。周二至周四、元旦、感恩节和圣诞节闭馆。',
    duration: '馆方建议至少预留 2–3 小时。',
    booking: '可在线或现场购票。',
    mobility: { text: '轮椅和婴儿车可到达的区域有限。' },
    fee: '博物馆普通票成人 25 美元，长者和学生 18 美元，7–17 岁 12 美元，6 岁及以下免费。每日讲解导览另加 12 美元。',
    access: '工作日可从旧金山 Ferry Building 乘渡轮到 Seaplane Lagoon，下船步行约 10 分钟到博物馆。也可从奥克兰市中心的 BART 车站换乘 96 路公交，到 W. Atlantic 与 Orion 街口后步行约 1.6 公里。',
    address: '707 West Hornet Ave, Alameda, CA 94501',
    refs: [
      ['USS Hornet 海空与航天博物馆', '公众开放与最后入场时间', 'https://www.uss-hornet.org/'],
      ['USS Hornet 海空与航天博物馆', '渡轮、巴士和步行路线', 'https://uss-hornet.org/directions/'],
      ['USS Hornet 海空与航天博物馆', '普通票与导览费用', 'https://uss-hornet.org/tickets/'],
      ['USS Hornet 海空与航天博物馆', '参观时长与无障碍说明', 'https://uss-hornet.org/visitor-tips/'],
    ],
  },
  Q930276: {
    checked,
    access: '坐旧金山 Powell / Hyde 线有轨缆车，在 Hyde St & Lombard St 站下车就是弯道上端。缆车单程普通票 9 美元，不含换乘，4 岁及以下免费。',
    refs: [
      ['旧金山市交通局', 'Powell / Hyde 缆车 · 双向站点', 'https://www.sfmta.com/routes/powell-hyde-cable-car'],
      ['旧金山市交通局', '有轨缆车 · 单程车费与换乘限制', 'https://www.sfmta.com/fares/cable-car-single-ride'],
    ],
  },
  Q635559: {
    checked,
    access: '可乘 Muni 5、5R 或 28 路至 Fulton / Park Presidio，再步行约 240 米到玫瑰园站换乘园内免费接驳车。接驳车主要服务公园东部，途经博物馆和花园。',
    hours: '东部接驳车周一至周五 12:00–18:00，约每 25 分钟一班；周末及节假日 09:00–18:00，约每 15 分钟一班。园内各场馆另有开放时间。',
    fee: '公园接驳车免费。参观沿途的博物馆或专类花园，请分别核对各场馆票价。',
    refs: [['旧金山市公园与康乐局', '金门公园 · 免费接驳车班次、站点与换乘', 'https://recpark.sf.gov/1617/Golden-Gate-Park-Free-Shuttle']],
  },
  Q44440: {
    checked,
    hours: '行人东侧步道在太平洋标准时间为 05:00–18:30，夏令时为 05:00–21:00，施工时可能提前关闭。游客中心每天 09:00–18:00。',
    fee: '自行车可免费过桥。旧金山城市导览组织通常在周三和周六提供免费步行讲解，场次请查当周安排。机动车通行费另计。',
    access: '行人仅可走朝向旧金山市区的东侧步道。骑车过桥请按日期和时段选择东侧或西侧步道。',
    mobility: { text: '使用轮椅过桥仅可走东侧步道，朝向旧金山市区。' },
    refs: [
      ['金门大桥管理机构', '步行时段及自行车免费通行规定', 'https://www.goldengate.org/bridge/visiting-the-bridge/bikes-pedestrians/'],
      ['金门大桥管理机构', '游客中心开放时间与免费步行导览', 'https://www.goldengate.org/bridge/visiting-the-bridge/'],
    ],
  },
  Q913672: {
    checked,
    address: '151 Third Street, San Francisco',
    hours: '周一、二、五、六、日 10:00–17:00，周四 12:00–20:00，通常周三闭馆。感恩节与圣诞节闭馆。',
    duration: '馆方的建筑主题私人导览约 60 分钟，从马里奥·博塔和斯诺赫塔事务所的设计看美术馆与街区的关系。私人导览通常面向 10–20 人团体，结束后可自行参观至闭馆。',
    fee: '成人 30 美元，65 岁起 25 美元，全日制学生凭证 23 美元，18 岁及以下免费。建筑主题私人导览另收每组 250 美元，不含门票。',
    booking: '所有观众都须持票，包括享受免费入场的观众。普通票当天有效。分时特展至少提前 15 分钟到达，迟到能否入场视现场人数和余票而定。已预约私人导览的团体请至少提前 30 分钟到二楼取票。',
    luggage: { storage: true, text: '展厅内的背包须提在腰部以下、背在身前或交衣帽间寄存。寄存先到先得，不收超过 22 × 14 × 9 英寸的物品。大行李箱不能带进展厅。' },
    access: '可乘 BART 到 Montgomery St 站，步行几个街区到第三街入口。',
    mobility: { wheelchair: 'free', stroller: 'available', text: '第三街和霍华德街入口附近有电梯通往二楼售票处和展厅。一楼衣帽间可凭证件免费借用手动轮椅，数量有限。衣帽间还可借用单人婴儿车。' },
    refs: [
      ['旧金山现代艺术博物馆', '门票与开放安排', 'https://www.sfmoma.org/visit/'],
      ['旧金山现代艺术博物馆', '入场规定、迟到、背包与行李寄存、婴儿车借用', 'https://www.sfmoma.org/visit/visitor-guidelines/'],
      ['旧金山现代艺术博物馆', '无障碍入口、电梯和轮椅借用', 'https://www.sfmoma.org/visit/accessibility/'],
      ['旧金山现代艺术博物馆', '建筑主题等私人导览的时长、人数与费用', 'https://www.sfmoma.org/visit/group-visits/'],
      ['旧金山现代艺术博物馆', '团体私人导览 · 到场时间、取票与导览后参观', 'https://www.sfmoma.org/visit/group-visits/private-tours-faq/'],
    ],
  },
  Q845846: {
    checked,
    hours: 'The STRAT 的 108、109 层观景台周四至周一 10:00 至次日 01:00，周二和周三 16:00 至次日 01:00。塔上游乐项目、餐厅另有开放时段。',
    refs: [['The STRAT', '塔楼观景台及各层项目开放时间', 'https://thestrat.com/attractions/tower']],
  },
  Q180615: {
    checked,
    fee: '杜比剧院导览成人 25 美元，65 岁起及 3–17 岁 19 美元，未满 3 岁免费。两位成人和两名青少年的家庭票 80 美元。',
    duration: '剧院步行导览约 30 分钟。',
    booking: '可在线或在剧院窗口购票，通常提前约一个月公布场次。未满 12 岁须由父母或监护人陪同。导览途经多段楼梯，需要协助可在购票时告知。',
    access: '按票面时间提前 10 分钟到剧院二层入口集合。',
    refs: [
      ['杜比剧院', '导览日历和票价', 'https://dolbytheatre.com/tours/schedule-and-tickets/'],
      ['杜比剧院', '导览集合点、时长和陪同要求', 'https://dolbytheatre.com/tours/tour-policies/'],
    ],
  },
  Q71719: {
    checked,
    access: '星章分布在好莱坞大道的 Gower 至 La Brea 路段，以及藤街的 Sunset 至 Yucca 路段。出发前可用官网名录查具体位置。',
    refs: [['好莱坞星光大道', '星章位置与街道范围', 'https://walkoffame.com/generalfaqs/']],
  },
  Q180376: {
    checked,
    hours: '格里菲斯公园内通往观景处的正式步道全年从日出开放到日落。',
    access: '可沿 Mt. Hollywood 或 Brush Canyon 步道前往观景处。Cahuenga Peak 步道里程更短，但管理方标注的难度更高。',
    refs: [['好莱坞标志信托基金', '观景步道、难度与开放时间', 'https://www.hollywoodsign.org/hiking']],
  },
  Q29247: {
    checked,
    address: '1200 Getty Center Dr, Los Angeles, CA 90049',
    temporary: gettySchedule(false),
    refs: [gettyNotice, gettyCenter],
  },
  Q731126: {
    checked,
    address: '盖蒂中心：1200 Getty Center Dr, Los Angeles, CA 90049；盖蒂别墅：17985 Pacific Coast Highway, Pacific Palisades, CA 90272',
    hours: villaHours + gettyHolidays,
    fee: '盖蒂别墅免入馆费。',
    booking: '盖蒂别墅需要预约免费分时入场券，请选择 Getty Villa Museum。' + villaGroups,
    mobility: { wheelchair: 'free', text: villaWheelchairs },
    luggage: { storage: true, text: '盖蒂别墅的寄存处在中庭。' + gettyBagRule },
    temporary: gettySchedule(true),
    access: villaAccess,
    refs: [
      ['盖蒂博物馆', '两处馆区位置与分时预约', 'https://www.getty.edu/visit/'],
      ['盖蒂中心', '中心馆区开放和节假日安排', 'https://www.getty.edu/visit/center/'],
      gettyNotice,
      ['盖蒂别墅博物馆', '别墅馆区开放和节假日安排', 'https://www.getty.edu/visit/villa/'],
      gettyBags,
      ['盖蒂别墅博物馆', '别墅馆区 · 行李尺寸与中庭寄存处', 'https://www.getty.edu/visit/villa/faqs'],
      gettyAccess,
      gettyGroups,
      ['盖蒂别墅博物馆', '别墅馆区 · 15 人起的团体预约与入场', 'https://www.getty.edu/visit/villa/group-visits/'],
      ['盖蒂中心', '中心馆区的公交和入口', 'https://www.getty.edu/visit/center/parking-and-transportation/'],
      ['盖蒂别墅博物馆', '别墅馆区的公交与步行限制', 'https://www.getty.edu/visit/villa/parking-and-transportation/'],
    ],
  },
  Q216865: {
    checked,
    address: '600 Montgomery Street, San Francisco, CA 94111',
    hours: '楼下的红杉公园每天日出至日落开放。这个时段仅适用于公园，楼内展览另有安排。',
    access: '想近看建筑基座，可以走到楼下的 Transamerica Redwood Park。园中有从圣克鲁斯移植来的海岸红杉。',
    refs: [['泛美金字塔中心', '红杉公园 · 地址与开放时间', 'https://transamericapyramid.com/redwood-park']],
  },
  Q57900: {
    checked,
    address: '633 West Fifth Street, Los Angeles, CA 90071',
    booking: '54 层的 The Vista 只对楼内租户开放，不是公众观景台。',
    refs: [['Silverstein Properties', '洛杉矶联邦银行大厦 · 地址与 54 层使用范围', 'https://www.silversteinproperties.com/portfolio-properties/us-bank-tower']],
  },
  Q637389: {
    checked,
    address: '3900 S Las Vegas Blvd, Las Vegas, NV 89119',
    access: '乘网约车时，抵达在正门下车；离开时到 Reno Drive 一侧的北门上车。出租车在正门候客。',
    refs: [['卢克索酒店', '酒店交通 · 有轨电车、出租车和网约车上下客点', 'https://luxor.mgmresorts.com/en/amenities/transportation.html']],
  },
  Q25007: {
    checked,
    address: '3600 S Las Vegas Blvd, Las Vegas, NV 89109',
    hours: '湖面音乐喷泉一般工作日 15:00、周末 12:00 开始。下午约每 30 分钟一场，20:00 起约每 15 分钟一场。末场时间以当天安排为准。',
    fee: '在湖边看音乐喷泉免费，酒店内的温室植物园也免费开放。其他演出另计。',
    access: '可在拉斯维加斯大道沿湖的人行道上观看，也可从俯瞰湖面的行人桥上看。',
    refs: [
      ['拉斯维加斯会展与旅游局', '百乐宫 · 免费喷泉、温室植物园与观看位置', 'https://www.visitlasvegas.com/experience/post/free-things-to-do-in-las-vegas/'],
      ['拉斯维加斯会展与旅游局', '周中和周末的喷泉首场时间', 'https://www.visitlasvegas.com/experience/post/no-plans-no-problem-48-hours-in-las-vegas-guide/'],
      ['美高梅度假酒店集团', '百乐宫酒店 · 地址', 'https://www.mgmresorts.com/en/company/contact-us.html'],
    ],
  },
  Q745608: {
    checked,
    access: '沿大道南北游览，可搭乘单轨列车，在 MGM Grand 和 SAHARA 之间共设 7 站。通常每 4–8 分钟一班，全程车上约 15 分钟。',
    refs: [['拉斯维加斯单轨列车', '赌城大道沿线七站和车程', 'https://www.lvmonorail.com/route-map/']],
  },
  Q713960: {
    checked,
    address: 'MGM Grand 单轨列车站：3799 S Las Vegas Blvd, Las Vegas, NV 89109',
    access: '从酒店大堂旁的扶梯下到 The Underground，按 Monorail 指示可返回车站。另一处入口在 Grand Garden Arena 附近的 The District。',
    mobility: { text: '美高梅大酒店旁的单轨列车站设有无障碍入口。' },
    refs: [['拉斯维加斯单轨列车', '美高梅站 · 两个入口、站址与无障碍通行', 'https://www.lvmonorail.com/stations/mgm-grand/']],
  },
  Q1126258: {
    checked,
    hours: stanleyHours,
    temporary: {
      from: '2026-12-13', until: '2027-05-31', timeZone: 'America/Vancouver',
      hours: stanleyHours + '市政府提示，2027 年春部分海堤可能间歇封闭。',
    },
    duration: '环园海堤长约 9 公里，步行一圈约 2–3 小时，骑车约 1 小时。行人走靠水的一侧，骑车走内侧。',
    access: '可从市中心搭 19 路公交进公园。从加拿大广场沿煤港海堤到公园入口，步行约 30 分钟，骑车约 10 分钟。',
    refs: [
      ['温哥华市政府', '斯坦利公园开放时间和海堤施工提示', 'https://vancouver.ca/parks-recreation-culture/stanley-park.aspx'],
      ['温哥华市政府', '环园海堤 · 步行和骑行时长、分道规则', 'https://vancouver.ca/parks-recreation-culture/stanley-park-seawall.aspx'],
      ['温哥华旅游局', '斯坦利公园 · 公交、骑行与步行路线', 'https://www.destinationvancouver.com/things-to-do/stanley-park'],
    ],
  },
  Q371960: {
    checked,
    address: '750 Hornby Street, Vancouver, BC V6Z 2H7',
    luggage: withLockers('会员和持票观众可免费使用自助寄存柜，存放外套、背包和不能带入展厅的较大物品。', { free: 'lockers' }),
    hours: '10:00–17:00，周五延长至 20:00，周二闭馆。',
    duration: '私人导览约 1 小时，可自选一个展览，由艺术教育人员带领参观，每组最多 30 人。',
    fee: '非不列颠哥伦比亚省居民普通票 35 加元，省内居民 29 加元，18 岁及以下免费。每月第一个周五 16:00–20:00 免费开放。私人导览每组 180 加元，另付商品及服务税和团体门票。',
    booking: '免费夜场可提前预约，现场名额有限。私人导览须通过馆方公布的邮箱预约。馆内不收现金。',
    mobility: { wheelchair: 'available', text: 'Hornby 街和 Robson 街都有与街面齐平的无障碍入口。轮椅可现场先到先借，也可提前致电 604-662-4700 预留。' },
    refs: [['温哥华美术馆', '开放、票价、寄存柜、免费夜场、私人导览和无障碍入口', 'https://www.vanartgallery.bc.ca/visit/']],
  },
  Q607810: {
    checked,
    address: 'Yonge Street 与 Dundas Street 交叉口，Toronto',
    refs: [['桑科法广场', '广场位置、旧名与公共空间', 'https://www.sankofasquare.ca/about-us']],
  },
  Q649250: {
    checked,
    duration: '馆方统计的平均参观时间为 2.5–3 小时。',
    luggage: { storage: true, text: '衣帽间可以寄存行李或婴儿车，每件 4 加元。背包可带入，建议提在身侧。客流较大时，超大婴儿车可能无法入馆。' },
    address: '100 Queen’s Park, Toronto, ON M5S 2C6',
    hours: torontoMuseumHours,
    temporary: {
      from: '2026-12-01', until: '2026-12-28', timeZone: 'America/Toronto',
      hours: torontoMuseumHours + '2026 年 12 月 25 日闭馆，28 日（周一）10:00–17:30 开馆。',
    },
    fee: '普通票按参观日期和购票时间浮动。每月第三个周二 16:00–20:30，大部分展厅免费开放，须预约，特展另收费。在加拿大高校全日制就读的学生周二可凭学生证免费入馆。',
    booking: '免费夜场提前两周放票。请在官网日历选当月第三个周二，再选“3rd Tuesday Nights Free”预约时段，不接受现场直接入场。',
    access: '开车可在附近的 Yorkville Village 或 Cumberland Parkade 寻找收费车位。',
    mobility: { wheelchair: 'free', text: '需要电梯可在 St. George 站下车，走 Bedford Rd 出口。衣帽间可凭带照片的证件免费借用手动轮椅，无需预约，数量有限。馆方不提供推轮椅服务，可由一名协助者免费陪同。' },
    refs: [
      ['皇家安大略博物馆', '购票、学生优惠与无障碍路线', 'https://www.rom.on.ca/visit/visitor-information'],
      ['皇家安大略博物馆', '平均游览时长、行李和婴儿车寄存费用', 'https://www.rom.on.ca/faq'],
      ['皇家安大略博物馆', '无障碍通行、衣帽间位置和轮椅借用', 'https://www.rom.on.ca/visit/accessibility'],
      ['皇家安大略博物馆', '每月第三个周二免费夜场 · 开放范围及预约', 'https://www.rom.on.ca/whats-on/special-programs/third-tuesday-nights-free'],
      ['皇家安大略博物馆', '开放日历和节假日安排', 'https://www.rom.on.ca/operating-hours?month=2026-12'],
      ['安大略省旅游局', '皇家安大略博物馆 · 交通、停车和提前购票', 'https://www.destinationontario.com/en-ca/attractions/royal-ontario-museum'],
    ],
  },
  Q20725: {
    checked,
    access: '在央街与登打士街交叉口，可按 Sankofa Square 定位。旧地图上的 Yonge-Dundas Square 也指这座广场。',
    refs: [['多伦多 Sankofa 广场', '广场原名与央街交叉口位置', 'https://www.sankofasquare.ca/about-us']],
  },
  Q670250: {
    checked,
    address: '317 Dundas Street West, Toronto, Ontario, M5T 1G4, Canada',
    luggage: { storage: true, text: '超过 18 × 16 × 6 英寸的包袋须交衣帽间寄存。每月首个周三的免费夜场只能随身带小手袋，背包和托特包等须付费寄存。' },
    hours: agoHours,
    temporary: {
      until: '2027-01-01', timeZone: 'America/Toronto',
      hours: agoHours + '2026 年 12 月 25 日闭馆；12 月 24、26、28、31 日和 2027 年 1 月 1 日改为 10:30–16:00。',
    },
    fee: '单日票成人 30 加元，10–17 岁 15 加元，9 岁及以下免费。未满 25 岁的安大略省居民免费，18–24 岁须出示有效证件领取通行证。每月首个周三 18:00–21:00 免费开放。',
    booking: '免费夜场在当周周一 10:00 放票。需用电子邮箱提前在线预约，每次最多 2 张，婴儿车里的儿童也需要票。',
    access: '也可乘 505 路有轨电车，在美术馆门前下车。',
    refs: [
      ['安大略美术馆', '参观时间、地址、节日安排和单日票种', 'https://ago.ca/visit/hours-location-admission'],
      ['安大略美术馆', '每月首个周三 · 免费夜场预约', 'https://ago.ca/visit/free-wednesday-nights'],
      ['安大略美术馆', '包袋尺寸、衣帽间寄存和免费夜场限制', 'https://ago.ca/visit/gallery-guidelines'],
      ['安大略省旅游局', '安大略美术馆 · 电车及到访提示', 'https://www.destinationontario.com/en-ca/attractions/art-gallery-of-ontario'],
    ],
  },
  Q134883: {
    checked,
    hours: '观景层通常 10:00–23:00，21:00 最后入场。圣诞和新年期间另有安排，户外 EdgeWalk 项目使用独立时间表。',
    fee: '分时普通票含主观景层和下层观景区，税前票价为 14–64 岁 47 加元、65 岁起及 6–13 岁 34 加元、3–5 岁 18 加元，2 岁及以下免费。加看更高的 The Top 每张另加 12 加元，视余票而定。',
    duration: '普通票按时入场后，当天开放时间内不限参观时长。',
    booking: '最多提前 30 天购票。普通票须按选定日期和时段入场。弹性票（Flex）只需选日期。',
    access: '到多伦多 Union Station 后可循站内标识走 SkyWalk 通道，或从地面沿 Bremner Boulevard 向西步行。',
    refs: [
      ['加拿大国家电视塔', '观景层与各项目开放日历', 'https://www.cntower.ca/plan-your-visit/tickets-and-hours/hours'],
      ['加拿大国家电视塔', '分时普通票、参观时长、弹性票、顶层加购与税前票价表', 'https://www.cntower.ca/plan-your-visit/tickets-and-hours/tickets'],
      ['加拿大国家电视塔', '联合车站步行路线', 'https://www.cntower.ca/plan-your-visit/getting-here'],
    ],
  },
  Q1052475: {
    checked,
    address: '100 King Street West, Toronto, Ontario M5X 1C9',
    access: '从机场乘 UP Express 到联合车站（Union Station）后也可步行前往。大厦与多伦多的 PATH 地下步行网络相连。',
    refs: [['Brookfield Properties', '第一加拿大广场 · 地址、PATH 步行通道与车站', 'https://www.brookfieldproperties.com/en/our-properties/first-canadian-place-284/contacts']],
  },
  Q15043487: {
    checked,
    access: '主教座堂广场在 Empedrado 街上，位于 San Ignacio 街和 Mercaderes 街之间。找路时可用广场的西班牙语名 Plaza de la Catedral。',
    refs: [havanaCity],
  },
  Q1781364: {
    checked,
    address: 'Calle Refugio 1, La Habana（Zulueta 街与 Monserrate 街之间）',
    refs: [havanaMuseums],
  },
  Q1757628: {
    checked,
    access: '城堡在哈瓦那湾入口航道东岸。这里和旧城一侧的皇家军事城堡隔水相望，安排行程时请分清两岸。',
    refs: [havanaCity],
  },
  Q1049302: {
    checked,
    address: 'O’Reilly 2, Plaza de Armas, Habana Vieja（Avenida del Puerto 与 Tacón 街之间）',
    refs: [havanaMuseums],
  },
  Q12597: {
    checked,
    access: '中途和同伴会合，哈瓦那中心区可选 Galiano 街与海滨大道的路口；韦达多区可选 Línea 街或 Paseo 大道与海滨大道的交叉口。',
    refs: [['古巴旅游部', '哈瓦那交通指南 · 马雷贡大道沿线的街道路口', 'https://www.cuba.travel/destinos/la-habana/transporte']],
  },
  Q13700: {
    checked,
    access: '想了解历史上的湖区，可前往特斯科科湖生态公园（Parque Ecológico Lago de Texcoco）。从墨西哥城沿 Peñón–Texcoco 高速找 Acceso CDMX 01，反向从特斯科科出发则找 Acceso Texcoco 01。',
    hours: '生态公园及园内遗址博物馆周二至周日 07:00–19:00。这个时段只适用于公园和博物馆。',
    fee: '园内介绍湖泊历史的遗址博物馆免费参观。自然保护区其他区域有各自的准入规定。',
    refs: [
      ['墨西哥国家水务委员会', '特斯科科湖生态公园 · 入口和园内服务', 'https://parquelagotexcoco.conagua.gob.mx/'],
      ['墨西哥国家水务委员会', '2026 年起的公园开放时间（PDF）', 'https://www.gob.mx/cms/uploads/attachment/file/1045063/Comunicado_de_Prensa_155-25.pdf', '2025-12-28'],
      ['墨西哥文化部', '特斯科科湖生态公园遗址博物馆 · 时间、展览与免费入场', 'https://sic.gob.mx/ficha.php?table=museo&table_id=2463', '2026-04-24'],
    ],
  },
  Q610961: {
    checked,
    hours: '教堂通常每日 09:00–17:30 开放。礼仪活动期间部分区域可能暂停参观。',
    fee: '普通入堂免费。地下墓室和唱诗班席等区域的专门导览另有安排。',
    access: '地铁 2 号线 Zócalo/Tenochtitlan 站就在教堂对面。也可在同线 Allende 站下车，步行到宪法广场。',
    address: 'Plaza de la Constitución s/n, Ciudad de México',
    refs: [['墨西哥城市政府旅游指南', '主教座堂 · 时段、免费范围、地铁及快速公交', 'https://mexicocity.cdmx.gob.mx/venues/metropolitan-cathedral/']],
  },
  Q1517884: {
    checked,
    address: 'Plaza de la Constitución s/n, Centro Histórico, Cuauhtémoc, 06066 CDMX',
    booking: '国家宫只接待有导览的参观。可提前写信至 visitas_guiadas@hacienda.gob.mx，或到财政与公共信贷部博物馆入口申请预约。',
    refs: [['墨西哥城市政府旅游指南', '国家宫 · 导览预约邮箱与现场申请地点', 'https://mexicocity.cdmx.gob.mx/venues/national-palace/']],
  },
  Q1139081: {
    checked,
    address: 'Av. Juárez s/n, Centro Histórico, Cuauhtémoc, 06050 CDMX',
    hours: '艺术宫内的美术馆周二至周日 10:00–18:00，售票处 17:30 关闭。剧场演出另有时间表。',
    fee: '区政府旅游指南列出的美术馆普通票为 90 墨西哥比索，周日免费。此为展览参观票，不含剧场演出。',
    access: '看壁画可到一、二层展厅。三层另设国家建筑博物馆。',
    refs: [
      ['墨西哥城市政府旅游指南', '艺术宫 · 美术馆、壁画及剧场分布', 'https://mexicocity.cdmx.gob.mx/venues/bellas-artes/'],
      ['墨西哥城夸乌特莫克区政府', '2026 年旅游指南 · 博物馆篇第 1 项（PDF）', 'https://cuauhtemoc.cdmx.gob.mx/wp-content/uploads/2026/06/18_GUIA-TURISTICA.pdf'],
    ],
  },
  Q29238: {
    checked,
    hours: '太阳金字塔所在的特奥蒂瓦坎遗址区每天 08:00–17:00 开放，16:30 停止入场。',
    fee: '遗址区标准票 210 墨西哥比索，墨西哥公民及在墨西哥居住的外国人 105 比索。此为遗址区门票，不代表可以攀登金字塔。',
    refs: [['墨西哥国家人类学与历史研究所', '特奥蒂瓦坎遗址区 · 开放时间和入场票', 'https://www.inah.gob.mx/zonas/23-zona-arqueologica-de-teotihuacan']],
  },
  Q524249: {
    checked,
    address: 'Av. Paseo de la Reforma y Calzada Gandhi s/n, Chapultepec Polanco, Ciudad de México 11560',
    hours: '周二至周日 09:00–18:00，周一闭馆。',
    fee: '管理机构页面顶部标注标准票 210 墨西哥比索，墨西哥公民及当地外籍居民有优惠。同页地址栏另列 100 比索，购票前请核对实际票价。',
    refs: [['墨西哥国家人类学与历史研究所', '国立人类学博物馆 · 地址、开放与门票', 'https://www.inah.gob.mx/museos/museo-nacional-de-antropologia']],
  },
  Q105037: {
    checked,
    access: '从格劳广场（Plaza Grau）走到皇家费利佩城堡约 500 米。独立广场在 Sáenz Peña 大道第一街区，广场上的青铜喷泉可作集合点。',
    fee: '独立广场可免费进入。皇家费利佩城堡内的博物馆单独售票。',
    refs: [
      ['秘鲁外贸与旅游部', '卡亚俄独立广场 · 位置与免费开放范围', 'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=1310', '2025-05-29'],
      ['秘鲁外贸与旅游部', '皇家费利佩城堡 · 步行路线与参观范围', 'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=1307', '2024-12-20'],
      ['秘鲁旅游推广委员会', '利马与卡亚俄旅行手册 · 城堡博物馆入场（PDF）', 'https://cdn.www.gob.pe/uploads/document/file/5567275/4951594-lima-y-callao-gppv-espanol_web_2023_compressed.pdf'],
    ],
  },
  Q817594: {
    checked,
    booking: '库斯科旅游通票的项目清单列的是太阳神殿遗址博物馆（Museo de Sitio Qorikancha），展厅内有考古出土物和复原模型。想进神殿和修道院建筑群，请另行确认入场凭证。',
    refs: [
      cuscoTariff,
      ['库斯科旅游通票管理机构', '太阳神殿遗址博物馆 · 展览范围', 'https://cosituc.gob.pe/museo-de-sitio-qorikancha/'],
    ],
  },
  Q828336: {
    checked,
    fee: '外国游客可选库斯科第 I 线路通票，70 秘鲁索尔，1 天有效，含萨克塞华曼等 4 处遗址。覆盖全部 16 处的通票 130 索尔，10 天有效；学生全程通票 70 索尔。此处 9 岁及以下免票。',
    booking: '不单卖本遗址门票。通票只在线下出售，可在遗址或库斯科太阳大道 103 号总售票处购买。10–17 岁凭身份证件可买学生票，18–25 岁需出示有效学生证或国际学生证。通票不含导游和交通。',
    access: '遗址距库斯科约 2 公里，海拔约 3,500 米。除折线形石墙外，遗址内还有水渠、隧道和举行太阳节表演的广场。',
    refs: [
      cuscoTariff,
      ['库斯科旅游通票管理机构', '线下售票点、儿童优惠与使用范围', 'https://cosituc.gob.pe/preguntas-frecuentes/'],
      ['库斯科旅游通票管理机构', '萨克塞华曼 · 距离、海拔与遗址范围', 'https://cosituc.gob.pe/sacsayhuaman/'],
    ],
  },
  Q777052: {
    checked,
    access: '方尖碑所在的路口也是科连特斯大道（Av. Corrientes）与七月九日大道的交会处，可用这两个路名定位。',
    refs: [['布宜诺斯艾利斯市旅游局', '共和国广场 · 七月九日大道与科连特斯大道交会处', 'https://turismo.buenosaires.gob.ar/es/otros-establecimientos/obelisco']],
  },
  Q1126357: {
    checked,
    access: '可用广场东侧的玫瑰宫（Casa Rosada）定位，再从广场步行到主教座堂和旧市政厅（Cabildo）。',
    refs: [['布宜诺斯艾利斯市旅游局', '五月广场 · 五月大道与周围地标', 'https://turismo.buenosaires.gob.ar/en/otros-establecimientos/plaza-de-mayo']],
  },
  Q831389: {
    checked,
    hours: '方尖碑内部观景台周日至周三 09:00–21:00，周四至周六 09:00–23:45。',
    duration: '登碑参观观景台约 20 分钟。',
    booking: '通过 Mirador Obelisco 网站购票，年满 4 岁方可入内。',
    mobility: { text: '乘电梯前要上 8 级台阶，出电梯后还有 35 级旋转楼梯，观景台无法使用轮椅抵达。' },
    fee: '登碑观景非居民普通票 36,000 阿根廷比索，4–11 岁 29,000 比索。居民凭证普通票 22,500 比索。只在广场看外观不需要登碑票。',
    access: '沿七月九日大道或科连特斯大道步行，到两条大道交汇处的共和国广场。',
    refs: [
      ['布宜诺斯艾利斯市旅游局', '方尖碑观景台 · 开放时段、参观时长、票价及登顶方式', 'https://turismo.buenosaires.gob.ar/es/article/mirador-obelisco'],
      ['布宜诺斯艾利斯市旅游局', '方尖碑及相交的两条大道', 'https://turismo.buenosaires.gob.ar/es/otros-establecimientos/obelisco'],
    ],
  },
  Q781553: {
    checked,
    access: '步行可从 Alicia Moreau de Justo 大道上女人桥，横穿 3 号船坞，到对岸的 Olga Cossettini 街。桥身会转动让帆船通过。',
    refs: [['布宜诺斯艾利斯市旅游局', '马德罗港 · 女人桥两端步行路线', 'https://turismo.buenosaires.gob.ar/es/otros-establecimientos/puente-de-la-mujer']],
  },
  Q571763: {
    checked,
    hours: 'Palacio Barolo Tours 的日间导览安排在周三至周一，周二休息。具体时间按预约日历选择。',
    duration: 'Palacio Barolo Tours 日间导览每场最长约 90 分钟。',
    fee: '日间西班牙语和英语双语导览：普通票 16,800 阿根廷比索，非居民学生和退休人员凭证 12,700 比索，阿根廷居民凭 DNI 购普通票 9,600 比索。夜间导览另计。',
    access: '前往五月大道 1370 号，进楼后在底层问讯处报到。',
    booking: '提前 15 分钟出示预约确认和身份证件。乘电梯上 14 层后，最后 8 层只能走狭窄楼梯。未成年人须由成人陪同，雷雨天气可能取消登灯塔环节。',
    refs: [
      ['巴罗洛宫', '各日期的导览机构和地址', 'https://palaciobarolo.com.ar/visitas-guiadas/'],
      ['Palacio Barolo Tours', '日间导览 · 票价、时长、报到和楼梯说明', 'https://palaciobarolotours.com.ar/visitas-guiadas-diurnas/'],
    ],
  },
  Q827401: {
    checked,
    hours: '剧院导览通常每日 10:00–16:45 发团。英语场通常为 11:00、12:00、13:00、15:00。1 月 1 日、5 月 1 日及 12 月 24、25、31 日暂停，冬假另有安排。',
    duration: '剧院导览约 50 分钟。',
    fee: '普通导览 37,000 阿根廷比索，阿根廷居民持本国身份证 18,000 比索，未满 7 岁免费。演出票另计。',
    booking: '可在线购票，或到 Tucumán 1171 的剧院售票处购买。每团限 40 人，迟到宽限 5 分钟。',
    refs: [['哥伦布剧院', '剧院导览 · 语言、时长、票价与参观场次', 'https://teatrocolon.org.ar/visitas-guiadas/']],
  },
  Q1542408: {
    checked,
    hours: 'Sky Costanera 观景台通常每日 10:00–22:00，最后一班上行电梯和售票截止时间均为 21:00。节日另查。',
    fee: '13 岁及以上平时段 25,000 智利比索，日落时段（18:00–21:00 入场）30,000 智利比索。5–12 岁儿童两种时段均为 10,000 智利比索。',
    access: '从 Cenco Costanera 购物中心的 PB 层前往观景台售票处和入口。',
    refs: [
      ['Sky Costanera 观景台', '开放时间与分时票价', 'https://www.skycostanera.cl/en/rates-and-schedules'],
      ['Sky Costanera 观景台', '商场内入口和电梯时刻', 'https://www.skycostanera.cl/en'],
    ],
  },
  Q775376: {
    checked,
    luggage: withLockers('手提包、背包和雨伞不能带入展厅。免费寄存柜仅供存放中小件物品。', { free: 'lockers' }),
    address: 'José Miguel de la Barra 650, Santiago',
    hours: '周二至周日 10:00–18:30，18:20 停止入场。周一及部分节假日闭馆。',
    fee: '所有观众免费入馆。',
    access: '地铁 5 号线 Bellas Artes 站下车。',
    mobility: { text: '无障碍入口在建筑侧面的 Ismael Valdés Vergara 街。' },
    refs: [
      ['智利国家美术博物馆', '门票、开放时间、交通及无障碍入口', 'https://www.mnba.gob.cl/planifica-tu-visita'],
      ['智利国家美术博物馆', '入馆须知与寄存柜使用条件', 'https://www.mnba.gob.cl/servicios/visita-el-museo'],
    ],
  },
  Q202730: {
    checked,
    address: '海滨步道：Avenida Atlântica, Copacabana, Rio de Janeiro',
    access: '沿海的 Atlântica 大道设有自行车道和停车架，黑白波纹铺地的步道就在沙滩旁。',
    refs: [['里约市旅游局', '科帕卡瓦纳海滩 · 海滨大道与骑行设施', 'https://riotur.rio/que_fazer/copacabana-e-leme/']],
  },
  Q468540: {
    checked,
    address: '海滩：Avenida Vieira Souto, Ipanema, Rio de Janeiro',
    hours: '区内奥索里奥将军广场（Praça General Osório）的伊帕内玛手工艺集市每周日 09:00–18:00 开市。此时间只适用于集市。',
    access: '沿 Vieira Souto 大道可进入海滩。沙滩从阿波阿多尔延伸到 Jardim de Alah，长约 2 公里，9 号岗亭附近是常见的会合点。',
    refs: [
      ['里约市旅游局', '伊帕内玛海滩 · 海滨大道、两端地标与 9 号岗亭', 'https://riotur.rio/que_fazer/ipanema/'],
      ['里约市旅游局', '伊帕内玛手工艺集市 · 地点与开放时间', 'https://riotur.rio/que_fazer/feira-hippie-de-ipanema/'],
    ],
  },
  Q210722: {
    checked,
    hours: '缆车公园周一至周四 09:00–20:00，18:30 末班上山；周五至周日 08:30–20:30，19:00 末班上山。强风或雷电可能影响运营。',
    fee: '普通缆车票（Bilhete Bondinho）210 巴西雷亚尔起，含红滩至乌尔卡山、乌尔卡山至糖面包山两段缆车及公园入场。2 岁及以下凭证免费，3–12 岁和年满 60 岁的游客凭证半价。',
    booking: '儿童请带出生证明或带照片的官方身份证件，长者使用半价票须出示带照片的官方身份证件。',
    access: '去红滩站可从地铁 Botafogo 站 E 口出站，在 Rua Voluntários da Pátria 换乘 513 路公交，到 UNIRIO 下车后步行约 260 米。',
    refs: [
      ['糖面包山缆车公园', '普通缆车票 · 两段线路、优惠条件和公共交通', 'https://www.bondinho.com.br/en/ingresso-bondinho'],
      ['糖面包山缆车公园', '运营时段、停止登车时间和适用票种', 'https://www.bondinho.com.br/en/perguntas-frequentes'],
    ],
  },
  Q224101: {
    checked,
    access: '想俯瞰海湾，可以乘缆车上糖面包山，从高处辨认博塔弗戈湾（Botafogo）和远处的山脉。缆车是独立的游览项目。',
    refs: [['糖面包山缆车公园', '缆车沿途视野 · 瓜纳巴拉湾与博塔弗戈湾', 'https://www.bondinho.com.br/ingresso-bondinho']],
  },
  Q79961: corcovadoTrain, Q506938: corcovadoTrain,
  Q827268: {
    checked,
    mobility: { wheelchair: 'available', changing: true, text: '室内观景台可推婴儿车或使用轮椅，设有无障碍卫生间和换尿片设施。入口处有少量轮椅可借，需留下证件，先到先得，不可预订。大型电动轮椅可能无法进入电梯，请先向入口处工作人员确认。' },
    temporary: {
      from: '2026-12-13', until: '2026-12-14', timeZone: 'Australia/Sydney',
      hours: '2026 年 12 月 13、14 日室内观景台 11:00–21:00，20:00 最后入场。其他日期及户外 SKYWALK 场次请查参观日历。',
    },
    fee: 'Sydney Tower Eye 室内观景台普通成人票网上预订 29 澳元起，当日购买参考价 39 澳元。价格随日期和余票浮动，户外 SKYWALK 需另选票种。',
    booking: '未满 16 岁的儿童须由年满 18 岁的成人陪同。场馆不收现金。按官网假期入场指引，联票和第三方票须预约时段，可在指定时间前后各 30 分钟内到 Westfield 五层入口报到。预约时间是进入排队区的时间，登上观景台仍需等候。',
    refs: [
      ['悉尼塔观景台', '普通观景票、户外体验与陪同规定', 'https://www.sydneytowereye.com.au/tickets-passes/'],
      ['悉尼塔观景台', '开放日历、最后入场时间与假期分时预约', 'https://www.sydneytowereye.com.au/plan-your-day/before-you-visit/opening-hours/'],
      ['悉尼塔观景台', '无障碍指南 · 轮椅借用、婴儿车、换尿片与电梯限制', 'https://www.sydneytowereye.com.au/plan-your-day/before-you-visit/accessibility-guide/'],
    ],
  },
  Q54504: {
    checked,
    access: '想从水上看港湾，可从环形码头（Circular Quay）乘渡轮到塔龙加动物园或曼利，途中可眺望歌剧院和海港大桥。',
    refs: [['新南威尔士州旅游局', '悉尼港 · 渡轮与海港路线', 'https://www.sydney.com/destinations/sydney/sydney-city/sydney-harbour']],
  },
  Q54495: {
    checked,
    access: '步道在桥东侧。从岩石区 Cumberland Street 的 Australian Heritage Hotel 附近过街，沿楼梯上桥。自行车道在桥西侧。',
    refs: [['新南威尔士州旅游局', '海港大桥步道和自行车道入口', 'https://www.sydney.com/destinations/sydney/sydney-city/sydney-harbour/sydney-harbour-bridge']],
  },
  Q769416: {
    checked,
    luggage: { text: '行李和大包不能带入馆内。地下层（LG）有衣帽间，请在闭馆前 10 分钟取回寄放的物品。' },
    mobility: { wheelchair: 'available', changing: true, text: '展厅有坡道，两部电梯连通各楼层。可在入馆服务台询问借用轮椅，也可提前发邮件至 visit@australian.museum 预约。地下层衣帽间旁和二层家长室均有婴儿换尿片设施。' },
    duration: '多数游客在馆内停留 2–4 小时。选择精华展品并看一个特展，约需 2 小时。',
    hours: '每日 10:00–17:00，圣诞节闭馆。',
    fee: '常设展免费，部分特展和活动另收费。',
    booking: '普通参观无需门票，参加特展或活动请查看对应场次。',
    refs: [
      ['澳大利亚博物馆', '入馆、展览、游览时长、衣帽间、行李、换尿片与交通', 'https://australian.museum/visit/'],
      ['澳大利亚博物馆', '无障碍通行、轮椅预约与感官友好服务', 'https://australian.museum/visit/accessibility-and-inclusion/'],
    ],
  },
  Q894682: {
    checked,
    hours: '卡迈植物湾国家公园北岸 La Perouse 片区 11 月至次年 3 月 07:00–20:30，其余月份 07:00–19:30，车辆入口全年 19:00 关闭。南岸 Kurnell 片区全年 07:00–19:30。',
    fee: '国家公园北岸 La Perouse 片区免费，Bare Island 导览另收费。南岸 Kurnell 片区车辆入园费为每车每天 8 澳元，Potter Point 段除外。',
    access: '若去南岸的 Kurnell 片区，请走 Captain Cook Drive。导航时先选好海湾的哪一侧。',
    refs: [
      ['新南威尔士州国家公园与野生动物管理局', '卡迈植物湾国家公园 · 南北两岸时间、交通与分区收费', 'https://www.nationalparks.nsw.gov.au/visit-a-park/parks/kamay-botany-bay-national-park/visitor-info'],
      ['新南威尔士州国家公园与野生动物管理局', 'Kurnell 片区 · 按车计收的每日入园费', 'https://www.nationalparks.nsw.gov.au/visit-a-park/parks/kurnell-area/visitor-info'],
    ],
  },
  Q172402: {
    checked,
    address: '120 Collins Street, Melbourne VIC 3000',
    access: '大楼在 Collins Street、Little Collins Street 和 Russell Street 三侧都设有入口，约人会合时先确认街名。',
    refs: [['Investa 物业管理公司', '科林斯街 120 号 · 大楼地址与临街入口', 'https://www.investa.com.au/properties/120-collins-street-melbourne-vic-3000']],
  },
  Q829338: {
    checked,
    address: '1–111 Carlton St, Carlton VIC 3053',
    access: '可从 Carlton 街一侧走进花园，沿林荫道找皇家展览馆、霍赫居特尔喷泉（Hochgurtel Fountain）和圆形的法式喷泉。墨尔本博物馆也在园内。',
    refs: [['墨尔本市政府', '卡尔顿花园 · 地址、林荫道和园内地标', 'https://whatson.melbourne.vic.gov.au/things-to-do/carlton-gardens']],
  },
  Q1138670: {
    checked,
    hours: '墨尔本圣巴特利爵主教座堂周一至周五 06:30–17:30，有晚间礼仪时可能延长；周六、周日 07:30–19:30。',
    booking: '婚礼、朝拜及特别活动期间可能限制参观。进入教堂请脱帽，衣服需遮住膝盖和肩部，弥撒期间请勿拍照。',
    access: '也可乘 12 或 109 路电车，在 Albert 街与 Gisborne 街交叉口的 11 号站下车。',
    mobility: { text: '各入口有坡道，使用助行设备可优先选靠近教堂商店的侧门。' },
    refs: [['天主教墨尔本总教区', '圣巴特利爵主教座堂 · 开放时间、交通和参观须知', 'https://melbournecatholic.org/st-patricks-cathedral']],
  },
  Q1464509: {
    checked,
    hours: 'NGV International 和联邦广场的澳大利亚艺术馆通常每日 10:00–17:00 开放。4 月 25 日 13:00 开馆，12 月 25 日闭馆。',
    duration: '付费的 Best of NGV 馆藏导览每场 1 小时，国际馆和澳大利亚艺术馆分开进行。请提前 10 分钟到相应馆区的咨询台集合、领取耳机。',
    booking: '志愿者带领的常规公共导览免费、无需预约，名额有限，当天可在咨询台确认场次。多数区域可拍照，请勿使用闪光灯、三脚架或自拍杆。',
    luggage: { storage: true, free: 'storage', text: '背包、大件行李和雨伞进入展厅前须免费寄存。' },
    fee: '两个馆区均可免费入馆。Best of NGV 馆藏导览定期开设的场次每人 35 澳元，不含特展门票。',
    access: '国际馆在 St Kilda Road 180 号，澳大利亚艺术馆在联邦广场。',
    mobility: { wheelchair: 'free', text: '两馆咨询台都可免费借用轮椅，建议提前在线或电话预约。' },
    refs: [
      ['维多利亚国立美术馆', '两馆参观指南与行李寄存', 'https://www.ngv.vic.gov.au/plan-your-visit/'],
      ['维多利亚国立美术馆', '免费公共导览与预约方式', 'https://www.ngv.vic.gov.au/whats-on/tours-and-experiences/'],
      ['维多利亚国立美术馆', '国际馆藏精选导览 · 集合地点和名额', 'https://www.ngv.vic.gov.au/program/ngv-international-collection-highlights-tour/'],
      ['维多利亚国立美术馆', 'Best of NGV · 两馆付费导览时长、价格和到场时间', 'https://www.ngv.vic.gov.au/whats-on/tours-and-experiences/best-of-ngv/'],
      ['维多利亚国立美术馆', '无障碍设施和轮椅预约', 'https://www.ngv.vic.gov.au/plan-your-visit/access/'],
    ],
  },
  Q578027: {
    checked,
    hours: '每天 09:00–17:00 开放。饲养员讲解等活动按当天场次安排。',
    fee: '成人 58 澳元起。0–3 岁免费，4–15 岁平日 29 澳元起，周末、维多利亚州公立学校假期和公共假日免费。儿童须由年满 16 岁的人陪同。',
    mobility: { wheelchair: 'available', stroller: 'paid', changing: true, text: '借轮椅须出示带照片的身份证件，建议提前预约。租婴儿车还需信用卡。单人车和双人车非会员分别为 20 和 35 澳元，会员分别为 17 和 29.75 澳元，数量有限。湖畔咖啡馆旁的 Eat & Play 区设有家长室，园内多处设有换尿片设施。' },
    luggage: withLockers('正门右侧经过商店、狐獴展区对面有寄存柜，须用信用卡租用。小、中、大柜前 4 小时分别收 5、7、10 澳元，之后每小时分别加收 1、2、3 澳元。柜满可到接待处询问其他寄存安排。'),
    access: '从 Flinders Street 站出发可选 Upfield 线，出站后过马路就是 Rail Gate 入口。也可乘 505 路公交在动物园外下车。线路施工时先查替代班次。',
    refs: [
      ['维多利亚州动物园', '墨尔本动物园 · 开放时间和日程', 'https://www.zoo.org.au/melbourne/'],
      ['维多利亚州动物园', '墨尔本动物园 · 普通票与儿童假期免费条件', 'https://www.zoo.org.au/melbourne/whats-on/events/entry/'],
      ['维多利亚州动物园', '墨尔本动物园 · 公共交通和临时改道', 'https://www.zoo.org.au/melbourne/getting-here'],
      ['维多利亚州动物园', '墨尔本动物园 · 无障碍路线、轮椅预约和婴儿车租金', 'https://www.zoo.org.au/melbourne/accessibility/'],
      ['维多利亚州动物园', '墨尔本动物园 · 家长室、换尿片设施、寄存柜位置与收费', 'https://www.zoo.org.au/melbourne/food-and-facilities/'],
    ],
  },
  Q1353869: {
    checked,
    address: '11 Nicholson Street, Carlton, Victoria 3053',
    hours: '通常每天 09:00–17:00，耶稣受难日和圣诞节闭馆。',
    duration: '馆方为成人和带青少年的家庭设计了一条约 2 小时 30 分钟的路线，从楼上的“墨尔本故事”展开始。',
    fee: '一般入场成人 18 澳元，16 岁及以下免费。部分临展和特别活动另收费。',
    access: '博物馆正门在皇家展览馆与博物馆之间的庭院内。',
    mobility: { text: '正门入口没有台阶。地下停车场有电梯通往地面。' },
    refs: [
      ['维多利亚州博物馆', '墨尔本博物馆 · 到访、开放和普通票价', 'https://museumsvictoria.com.au/melbournemuseum/plan-your-visit/'],
      ['维多利亚州博物馆', '墨尔本博物馆 · 成人与青少年家庭路线和建议游览时长', 'https://museumsvictoria.com.au/melbournemuseum/plan-your-visit/melbourne-museum-itineraries/plan-a-visit-for-adults'],
      ['维多利亚州博物馆', '墨尔本博物馆 · 地址、开放时间和停车场', 'https://museumsvictoria.com.au/melbournemuseum/plan-your-visit/getting-here-and-parking'],
      ['维多利亚州博物馆', '墨尔本博物馆 · 无障碍入口与电梯', 'https://museumsvictoria.com.au/melbournemuseum/plan-your-visit/accessibility/'],
    ],
  },
  Q758638: {
    checked,
    luggage: withLockers('参加大桥攀登导览时，可使用寄存柜存放包和贵重物品。'),
    duration: '参加 Bridge Climb 大桥攀登导览建议预留 2 小时。',
    hours: '大桥攀登导览（Bridge Climb）通常每日 09:30–16:30，最后一场 16:00 出发。圣诞节暂停。这是导览时段。',
    fee: '大桥攀登导览成人 165 新西兰元起，儿童 125 新西兰元起。沿岸看桥无需购买攀登票。',
    booking: '桥上没有供公众过桥的人行道。参加攀登导览需提前至少 15 分钟报到，带预约确认和有效带照片证件，穿平底包脚鞋。',
    access: '从市中心沿 Westhaven Promenade 步行或骑行约 20 分钟可到桥下。导览报到处位于 Westhaven Marina 的 105 Curran Street Extension。',
    refs: [['AJ Hackett Bungy New Zealand', '奥克兰海湾大桥 · 攀登导览时段、时长、费用、报到、寄存与交通', 'https://www.bungy.co.nz/auckland/auckland-bridge/auckland-bridge-climb/']],
  },
  Q722125: {
    checked,
    hours: '每天 09:30 开放。12 月至次年 1 月 21:30 关闭。其余月份周一至周四 20:00 关闭；周五至周日，2–3 月和 10–11 月 21:30 关闭，4–9 月 20:30 关闭。提前 45 分钟停止入场，恶劣天气或包场时可能关闭。',
    fee: '普通观景票含 186 米和 194 米观景层。15 岁起 47 新西兰元，10–14 岁 32 新西兰元，3–9 岁 25 新西兰元。两名成人带最多两名儿童的家庭票 140 新西兰元。加看 220 米的 Sky Deck 另付每人 2 新西兰元，家庭票加 6 新西兰元。',
    booking: '观景票自购买起 6 个月内有效，儿童须由成人陪同。SkyBar 仅限年满 18 岁者进入。',
    refs: [['奥克兰 SkyCity', '天空塔 · 分季开放时间、观景层、票种与儿童陪同要求', 'https://skycityauckland.co.nz/sky-tower/']],
  },
  Q127469: {
    checked,
    duration: '湖边的 Frankton Track 步道约 8.5 公里，从皇后镇花园旁走到卡瓦劳瀑布老桥约需 1.5–2 小时。',
    access: '想沿湖走得更远，可从皇后镇花园旁的 Marine Parade 走上 Frankton Track，沿途经过游艇码头。',
    refs: [['皇后镇步道信托基金', 'Frankton Track · 湖岸步道起点、里程与步行时间', 'https://www.queenstowntrails.org.nz/trails/frankton-track']],
  },
  Q1422715: {
    checked,
    duration: '从 Rangitoto Wharf 沿 Summit Track 登顶，往返约 7 公里、2 小时。加走火山口环线约 850 米，另需约 20 分钟。请留足休息和赶船时间。',
    access: '从 Queens Wharf 到岛上的 Rangitoto Wharf 船程约 25 分钟，从 Devonport 出发约 20 分钟。Islington Bay Wharf 主要供私人船只使用。岛上没有商店，出发前带足饮水和食物，确认返程渡轮时间。',
    booking: '岛上禁止露营、生火和使用便携烧烤炉。没有垃圾桶，请把垃圾带回。未经许可不可使用无人机。',
    refs: [
      ['新西兰自然保护部', '朗伊托托岛 · 码头、登岛准备与游览规定', 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/auckland/places/rangitoto-island/'],
      ['新西兰自然保护部', '登顶步道、火山口环线时长与渡轮船程', 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/auckland/places/rangitoto-island/tracks/rangitoto-summit-track/'],
    ],
  },
}

const localCalendars = new Map<string, Intl.DateTimeFormat>()
function today(timeZone: string) {
  let calendar = localCalendars.get(timeZone)
  if (!calendar) {
    calendar = new Intl.DateTimeFormat('sv-SE', { timeZone })
    localCalendars.set(timeZone, calendar)
  }
  return calendar.format(new Date())
}

export function visitFor(qid: string, localDate?: string): Visit | undefined {
  const record = visits[qid]
  if (!record) return
  if (!record.temporary) return record
  const { temporary, ...visit } = record
  for (const period of [temporary].flat()) {
    const { from, until, timeZone, ...fields } = period
    const date = localDate ?? today(timeZone)
    if ((!from || date >= from) && date <= until) Object.assign(visit, fields)
  }
  if (visit.hours || visit.duration || visit.booking || visit.luggage || visit.mobility || visit.fee || visit.access || visit.address) return visit
}
