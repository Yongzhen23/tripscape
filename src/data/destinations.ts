// P2.1 目的地详情的 5 个实例（P2.1-01 至 P2.1-05）
// overview = R0046–R0050 正文；transport = R0051–R0055 正文；food = R0056–R0060 正文。
// 旅行主题逐条附依据（素材编号 + 原文摘句），推荐结果页把它作为“推荐依据”展示。
// 适宜月份、参考费用：五个目的地的素材里都没有季节/气候或费用信息，记为 null，按小组原则在详情页隐藏（见 docs/CONTENT_NOTES.md）。
import type { Destination } from './types'

export const destinations: Destination[] = [
  {
    code: 'P2.1-01',
    slug: 'beijing',
    name: '北京',
    latin: 'Beijing',
    country: '中国',
    continent: '亚洲',
    overviewId: 'R0046',
    overview: [
      '初到北京，可以沿中轴线理解老城布局。钟鼓楼、宫城和天坛分别对应不同的城市功能，放在同一条线上看，更容易理解北京的历史格局。偏爱古建筑的游客可以优先安排宫殿和坛庙，想体会老城尺度的人可以把一段步行留给周边街巷。',
    ],
    summary: '沿中轴线理解老城布局：钟鼓楼、宫城和天坛分别对应不同的城市功能。',
    themes: [
      { theme: '历史文化', sourceId: 'R0046', quote: '钟鼓楼、宫城和天坛……更容易理解北京的历史格局' },
      { theme: '城市漫步', sourceId: 'R0046', quote: '想体会老城尺度的人可以把一段步行留给周边街巷' },
      { theme: '美食', sourceId: 'R0056', quote: '烤鸭是北京有代表性的菜式' },
    ],
    suitableMonths: null,
    referenceCost: null,
    coverPhotoId: 'R0017',
    attractions: ['mutianyu', 'palace-museum'],
    transport: {
      id: 'R0051',
      title: '北京市内地铁乘车指南',
      paragraphs: [
        '游览北京的市区景点时，可先查景点最近的地铁站及出口，再把出发站和目标站输入路线工具。换乘时注意线路方向，跨多个城区时预留换乘和站外步行时间。第一次乘车可通过来源页了解购票和移动支付方式，出发当天再检查首末班或临时调整。',
      ],
    },
    food: {
      id: 'R0056',
      name: '北京烤鸭',
      kind: '特色美食',
      destination: 'beijing',
      paragraphs: [
        '烤鸭是北京有代表性的菜式。体验的重点之一是鸭皮与鸭肉的口感差别，也可留意搭配的薄饼、葱和酱。几个人同行时，可先看菜单上有没有半只、整只或套餐，再决定如何分点其他菜式。喜欢了解地方饮食的人，可以把这顿饭安排在老城游览之后。',
      ],
    },
  },
  {
    code: 'P2.1-02',
    slug: 'rome',
    name: '罗马',
    latin: 'Rome',
    country: '意大利',
    continent: '欧洲',
    overviewId: 'R0047',
    overview: [
      '罗马历史城区能同时看到多个时期的城市遗迹。喜欢古罗马历史的游客可围绕考古区展开行程，关注建筑与艺术的人可以按广场、教堂和街道来安排步行游览。把这些地点放在城市尺度上了解，更容易看出古代遗存与后来的城市空间如何共存。',
    ],
    summary: '历史城区能同时看到多个时期的城市遗迹，古代遗存与后来的城市空间共存。',
    themes: [
      { theme: '历史文化', sourceId: 'R0047', quote: '喜欢古罗马历史的游客可围绕考古区展开行程' },
      { theme: '城市漫步', sourceId: 'R0047', quote: '可以按广场、教堂和街道来安排步行游览' },
      { theme: '美食', sourceId: 'R0057', quote: '卡邦尼（Carbonara）是罗马常见的传统意面' },
    ],
    suitableMonths: null,
    referenceCost: null,
    coverPhotoId: 'R0005',
    attractions: ['colosseum'],
    transport: {
      id: 'R0052',
      title: '罗马公交、地铁和电车指南',
      paragraphs: [
        '罗马历史中心内有些地点适合步行，横跨城区或需要减少步行时可以组合地铁、公交和电车。先把明确的景点和住处按城区分组，再用运营方 ATAC 的线路信息查询换乘。若同时考虑交通票和景点套票，可以先比较票面涵盖的服务及适用条件。',
      ],
    },
    food: {
      id: 'R0057',
      name: '卡邦尼意面',
      kind: '特色美食',
      destination: 'rome',
      paragraphs: [
        '卡邦尼（Carbonara）是罗马常见的传统意面。罗马旅游局列出的做法以鸡蛋、罗马羊奶酪、猪脸颊肉和黑胡椒调味，酱汁的浓稠感主要来自蛋和奶酪。看菜单时认准 Carbonara，并可根据饮食习惯确认是否含猪肉或奶制品。',
      ],
    },
  },
  {
    code: 'P2.1-03',
    slug: 'sydney',
    name: '悉尼',
    latin: 'Sydney',
    country: '澳大利亚',
    continent: '大洋洲',
    overviewId: 'R0048',
    overview: [
      '悉尼适合按港湾、市区和海滩分开探索。第一次来可以沿环形码头一带认识港湾，想看海岸线则可以留出时间去邦迪海滩。港湾游览可以结合轮渡，城区行程也可以留给博物馆或街区。只有短假时，把主要活动安排在相近的区域会更从容。',
    ],
    summary: '按港湾、市区和海滩分开探索：环形码头认识港湾，邦迪海滩看海岸线。',
    themes: [
      { theme: '自然风光', sourceId: 'R0048', quote: '想看海岸线则可以留出时间去邦迪海滩' },
      { theme: '城市漫步', sourceId: 'R0048', quote: '城区行程也可以留给博物馆或街区' },
      { theme: '休闲度假', sourceId: 'R0048', quote: '悉尼适合按港湾、市区和海滩分开探索' },
      { theme: '美食', sourceId: 'R0058', quote: '悉尼鱼市场适合把地方饮食和城市游览安排在一起' },
    ],
    suitableMonths: null,
    referenceCost: null,
    coverPhotoId: 'R0014',
    attractions: ['sydney-opera-house'],
    transport: {
      id: 'R0053',
      title: '悉尼市内公共交通与渡轮指南',
      paragraphs: [
        '悉尼市内可在公交、火车、地铁、轻轨和渡轮之间组合出行。去港湾一带时，可以把环形码头作为换乘点考虑。使用官方 Trip Planner 时输入起点、终点和出发时间，并留意换乘步行距离。想把轮渡本身作为观景体验，可以在同一工具中另查返程。',
      ],
    },
    food: {
      id: 'R0058',
      name: '悉尼鱼市场与海鲜体验',
      kind: '饮食街区',
      destination: 'sydney',
      paragraphs: [
        '悉尼鱼市场适合把地方饮食和城市游览安排在一起。到访时可以先看海鲜零售区，再决定是现场品尝还是选择市场里的餐饮摊位。短暂停留可以把它当作午餐地点，想进一步了解海鲜供应与料理的人也可以关注市场的导览或课程。出发前核对市场地址和营业时间。',
      ],
    },
  },
  {
    code: 'P2.1-04',
    slug: 'paris',
    name: '巴黎',
    latin: 'Paris',
    country: '法国',
    continent: '欧洲',
    overviewId: 'R0049',
    overview: [
      '对第一次访问巴黎的人来说，巴黎圣母院、卢浮宫和玛黑区可作为认识历史城区的几个锚点。想看另一种巴黎，可以把时间分给蒙马特街区，或选择一段有公园和文化场馆的路线。先决定更想看建筑、艺术还是街区日常，再按地点串联，会比单纯罗列地标更容易安排行程。',
    ],
    summary: '巴黎圣母院、卢浮宫和玛黑区是认识历史城区的锚点，蒙马特街区展示另一种巴黎。',
    themes: [
      { theme: '历史文化', sourceId: 'R0049', quote: '巴黎圣母院、卢浮宫和玛黑区可作为认识历史城区的几个锚点' },
      { theme: '城市漫步', sourceId: 'R0049', quote: '可以把时间分给蒙马特街区……再按地点串联' },
      { theme: '美食', sourceId: 'R0059', quote: '法棍是了解法国日常饮食的一个入口' },
    ],
    suitableMonths: null,
    referenceCost: null,
    coverPhotoId: null,
    attractions: [],
    transport: {
      id: 'R0054',
      title: '巴黎地铁、区域快线与公交指南',
      paragraphs: [
        '巴黎市内短距离出行通常可以比较地铁与公交，去较远的郊区时也可查看区域快线 RER。规划路线时把起终点、运营时间和站间步行纳入考虑。行李较多或对无障碍设施有要求时，可在官方出行应用里先查拟经过车站的通行条件。',
      ],
    },
    food: {
      id: 'R0059',
      name: '法棍与面包店文化',
      kind: '特色美食',
      destination: 'paris',
      paragraphs: [
        '法棍是了解法国日常饮食的一个入口。在巴黎街区散步时，可以逛一家面包店，留意法棍的外皮、内部气孔和不同门店的做法。联合国教科文组织列入非遗代表作名录的是法棍相关的手工技艺与文化。游览时可以把购买面包看成一次观察街坊生活的机会。',
      ],
    },
  },
  {
    code: 'P2.1-05',
    slug: 'singapore',
    name: '新加坡',
    latin: 'Singapore',
    country: '新加坡',
    continent: '亚洲',
    overviewId: 'R0050',
    overview: [
      '新加坡可以从不同文化街区入手。牛车水、小印度和甘榜格南在店屋、宗教建筑和饮食上各有特点。喜欢城市漫步的游客可以选一两个街区，沿主街走进市场或小巷，观察不同生活场景。对博物馆或现代景观更感兴趣的人，也可以把街区游览安排在另一半天。',
    ],
    summary: '从文化街区入手：牛车水、小印度和甘榜格南在店屋、宗教建筑和饮食上各有特点。',
    themes: [
      { theme: '历史文化', sourceId: 'R0050', quote: '牛车水、小印度和甘榜格南在店屋、宗教建筑和饮食上各有特点' },
      { theme: '城市漫步', sourceId: 'R0050', quote: '喜欢城市漫步的游客可以选一两个街区，沿主街走进市场或小巷' },
      { theme: '美食', sourceId: 'R0060', quote: '小贩中心把不同饮食传统汇集在同一个公共就餐空间里' },
    ],
    suitableMonths: null,
    referenceCost: null,
    coverPhotoId: null,
    attractions: [],
    transport: {
      id: 'R0055',
      title: '新加坡地铁与巴士出行指南',
      paragraphs: [
        '访新加坡可用 MRT 连接不同街区，再用巴士或步行完成最后一段。使用陆路交通管理局的查询工具时，输入起终点并比较行驶时间、步行距离及费用。还可以在 MyTransport.SG 查站口、巴士到站和运营信息。是否购买通票可依据实际乘车频率决定。',
      ],
    },
    food: {
      id: 'R0060',
      name: '小贩中心饮食文化',
      kind: '饮食文化',
      destination: 'singapore',
      paragraphs: [
        '新加坡的小贩中心把不同饮食传统汇集在同一个公共就餐空间里。游客可以各自向不同摊位点餐，再聚在同一张桌边分享体验。这里既适合简单解决一餐，也适合观察当地人如何在公共空间吃饭与交流。选哪一处可结合所处街区、想尝试的菜品以及营业安排。',
      ],
    },
  },
]

export const destinationBySlug = Object.fromEntries(destinations.map((d) => [d.slug, d]))
export const foods = destinations.map((d) => d.food)
export const foodById = Object.fromEntries(foods.map((f) => [f.id, f]))
