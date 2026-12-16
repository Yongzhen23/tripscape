// P0-B1 首页十景轮播数据。标题、地点与说明逐字取自小组「十景高清预览」HTML；
// 署名与许可以 public/media/motion/sources.txt 为准。
// 只有站内有对应城市或景点的场景才带 to 链接（巴厘岛暂无站内数据，不链接）。

export interface HeroSlide {
  id: string
  title: string
  en: string
  place: string
  line: string
  /** 站内链接；缺数据时省略 */
  to?: string
  action?: '探索景点' | '探索城市'
  image: string
  video: string
  focus: string
  /** 原片作品名 */
  work: string
  creditAuthor: string
  creditUrl: string
  license: string
  licenseUrl: string
}

const MIXKIT = { license: 'Mixkit Free', licenseUrl: 'https://mixkit.co/license/modal/videoFree/' } as const

const clip = (id: string) => ({ image: `/media/motion/${id}.avif`, video: `/media/motion/${id}.mp4` })

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'london',
    title: '伦敦',
    en: 'London',
    place: '英国 · 泰晤士河',
    line: '从罗马渡口到维多利亚铁桥，两千年世界史沿着泰晤士河一路铺开。',
    to: '/attractions/tower-bridge',
    action: '探索景点',
    ...clip('london'),
    focus: '56% 58%',
    work: 'Tower Bridge in London during sunset',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/tower-bridge-in-london-during-sunset-4457/',
    ...MIXKIT,
  },
  {
    id: 'canyon',
    title: '大峡谷',
    en: 'Grand Canyon',
    place: '美国 · 亚利桑那州',
    line: '科罗拉多河切开近二十亿年赤红岩层，把整部北美地质史剖给你看。',
    to: '/attractions/grand-canyon',
    action: '探索景点',
    ...clip('canyon'),
    focus: '60% 50%',
    work: 'Over the Rim, Into the Eastern End of Grand Canyon — B-roll Video',
    creditAuthor: 'Richard Burton / NPS',
    creditUrl: 'https://www.nps.gov/media/video/view.htm?id=C2A43648-155D-451F-6722A3EAFE93E679',
    license: 'Public Domain',
    licenseUrl: 'https://www.nps.gov/grca/learn/photosmultimedia/b-roll_hd_index.htm',
  },
  {
    id: 'paris',
    title: '巴黎',
    en: 'Paris',
    place: '法国 · 塞纳河畔',
    line: '从奥斯曼林荫道到百年铁塔，塞纳河畔浓缩了欧洲近代艺术与革命的记忆。',
    to: '/destinations/paris',
    action: '探索城市',
    ...clip('paris'),
    focus: '88% 24%',
    work: 'The Eiffel Tower and the buildings near it',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/the-eiffel-tower-and-the-buildings-near-it-4145/',
    ...MIXKIT,
  },
  {
    id: 'huangshan',
    title: '黄山',
    en: 'Huangshan',
    place: '中国 · 安徽',
    line: '奇松破岩而生，云海随山势翻涌——中国山水画里的气象，在这里全是实景。',
    to: '/attractions/huangshan',
    action: '探索景点',
    ...clip('huangshan'),
    focus: '53% 64%',
    work: 'Green mountain valley in Huangshan, China',
    creditAuthor: 'HealingNatureRetreat / Pixabay',
    creditUrl: 'https://pixabay.com/videos/mountain-cloud-forest-tree-foliage-236366/',
    license: 'Pixabay Content License',
    licenseUrl: 'https://pixabay.com/service/license-summary/',
  },
  {
    id: 'tokyo',
    title: '东京',
    en: 'Tokyo',
    place: '日本 · 东京湾',
    line: '四百年从江户长成东亚第一都会，湾区跨海灯火里，至今留着泡沫时代的钢铁遗产。',
    to: '/destinations/tokyo',
    action: '探索城市',
    ...clip('tokyo'),
    focus: '34% 53%',
    work: 'City of Tokyo at night',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/city-of-tokyo-at-night-4383/',
    ...MIXKIT,
  },
  {
    id: 'sydney',
    title: '悉尼',
    en: 'Sydney',
    place: '澳大利亚 · 悉尼港',
    line: '两百年前的南半球流放港，如今把二十世纪最具胆识的白色壳体，立在了蔚蓝湾口。',
    to: '/attractions/sydney-opera-house',
    action: '探索景点',
    ...clip('sydney'),
    focus: '48% 76%',
    work: 'Sydney Opera House from Ferry video #1',
    creditAuthor: 'SandwichCafe',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Sydney_Opera_House_from_Ferry_video_-1.webm',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  },
  {
    id: 'nyc',
    title: '纽约',
    en: 'New York',
    place: '美国 · 曼哈顿',
    line: '从渡口贸易岛到摩天钢铁森林，百年移民与资本浪潮把曼哈顿推成世界的十字路口。',
    to: '/destinations/new-york-city',
    action: '探索城市',
    ...clip('nyc'),
    focus: '55% 62%',
    work: 'Manhattan city, time-lapse',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/manhattan-city-time-lapse-4341/',
    ...MIXKIT,
  },
  {
    id: 'capetown',
    title: '开普敦',
    en: 'Cape Town',
    place: '南非 · 桌山',
    line: '印度洋与大西洋在非洲南端相逢，亿年平顶桌山俯瞰着大航海时代留下的古老补给港。',
    to: '/attractions/table-mountain',
    action: '探索景点',
    ...clip('capetown'),
    focus: '61% 34%',
    work: 'Cape Town under the clouds',
    creditAuthor: 'Jan.niederhumer',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Cape_Town_under_the_clouds.webm',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  {
    id: 'venice',
    title: '威尼斯',
    en: 'Venice',
    place: '意大利 · 大运河',
    line: '木桩撑起的千年海上共和国，大运河的石桥与宫殿，至今仍随亚得里亚海潮水起伏。',
    to: '/destinations/venice',
    action: '探索城市',
    ...clip('venice'),
    focus: '43% 58%',
    work: 'Venice central canal at night',
    creditAuthor: 'Mixkit',
    creditUrl: 'https://mixkit.co/free-stock-video/venice-central-canal-at-night-4646/',
    ...MIXKIT,
  },
  {
    id: 'bali',
    title: '巴厘岛',
    en: 'Bali',
    place: '印度尼西亚 · 洛维纳海滩',
    line: '火山、梯田与海神庙共生的印度教海岛，清晨离岸的传统渔船，仍按古老潮汐起落。',
    ...clip('bali'),
    focus: '64% 73%',
    work: 'Aerial views of Lovina Beach, Bali, Indonesia',
    creditAuthor: 'GG DuaBelas',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:Aerial_views_of_Lovina_Beach,_Bali,_Indonesia.webm',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
]

/** 指南页与首页短片封面配图说明，以 public/media/editorial/credits.txt 为准 */
export const EDITORIAL_CREDITS = [
  {
    name: '指南页配图 · 希腊蓝白海岸',
    note: '圣托里尼意象，由 AI 辅助生成，不作实景记录。',
    license: '课程项目 AI 辅助生成',
  },
  {
    name: '首页短片封面 · 平板界面（巴黎 · 埃菲尔铁塔）',
    note: '本站界面截图，按设备比例缩放呈现。屏幕内画面：The Eiffel Tower and the buildings near it / Mixkit，实拍选段静帧与站内文字叠加。',
    url: 'https://mixkit.co/free-stock-video/the-eiffel-tower-and-the-buildings-near-it-4145/',
    license: 'Mixkit Free',
    licenseUrl: 'https://mixkit.co/license/modal/videoFree/',
  },
  {
    name: '首页短片封面 · 手机界面（圣托里尼 · 伊亚小镇）',
    note: '本站界面截图，按设备比例缩放呈现。屏幕内画面：Oia sunset - panoramio (2).jpg / TomasEE，经裁切、缩放并叠加页面文字。',
    url: 'https://commons.wikimedia.org/wiki/File:Oia_sunset_-_panoramio_(2).jpg',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
] as const
