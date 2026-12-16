// P7 关于此程 · 地图、多媒体、字体与品牌素材署名
export const credits = [
  { name: '地球仪国家轮廓与首页地球仪静态图', by: 'Natural Earth（1:50m 陆地、国界、湖泊；1:110m 国家边界）', license: '公有领域', url: 'https://www.naturalearthdata.com/' },
  { name: '地球仪真彩地球、云层与太阳系贴图', by: 'Solar System Scope（经 Wikimedia Commons 获取，检索日期 2026-12-16）', license: 'CC BY 4.0', url: '/textures/solar/credits.txt' },
  { name: '地球仪地形起伏（bump）贴图', by: 'NASA Visible Earth「Topography」（经 Wikimedia Commons 获取，检索日期 2026-12-16）', license: '公共领域', url: '/textures/solar/credits.txt' },
  { name: '品牌 Logo', by: '第五小组（小组作业 1《第五小组-作业1.docx》“名称、logo 与设计说明”，图表 1）', license: '小组原创', url: '' },
  { name: '首页十景实拍轮播片段', by: 'Mixkit（伦敦、巴黎、东京、纽约、威尼斯）；Richard Burton / NPS（大峡谷）；SandwichCafe / Wikimedia Commons（悉尼）；HealingNatureRetreat / Pixabay（黄山）；Jan.niederhumer / Wikimedia Commons（开普敦）；GG DuaBelas / Wikimedia Commons（巴厘岛）', license: 'Mixkit Free / Public Domain / CC BY 2.0 / Pixabay Content License / CC BY-SA 4.0 / CC BY 3.0', url: '/media/motion/sources.txt' },
  { name: '36 秒品牌短片与随行音乐《沿海慢行》', by: '本地脚本合成编曲与动态排版（未使用第三方商业录音采样）；实拍与摄影片段逐项署名', license: '课程项目原创 / CC BY-SA 4.0', url: '/media/film/launch-credits.txt' },
  { name: '画册插画（圣托里尼意象、短片内黄山意象、水彩四门）', by: '课程项目 AI 辅助创作示意插画（已标明非实景记录）', license: '课程项目自制素材', url: '/media/editorial/credits.txt' },
  { name: '画册标题与斜体字体 Ma Shan Zheng、Cormorant Garamond', by: 'Ma Shan Zheng Project Authors；Catharsis Fonts（Christian Thalmann）', license: 'SIL Open Font License 1.1', url: 'https://scripts.sil.org/OFL' },
  { name: '字体 Playfair Display、Manrope', by: 'Claus Eggers Sørensen；Mikhail Sharanda（经 Fontsource 自托管）', license: 'SIL Open Font License 1.1', url: 'https://fontsource.org/' },
  { name: '字体 Noto Serif SC 思源宋体、Noto Sans SC 思源黑体', by: 'Google / Adobe（经 Fontsource 自托管，按 unicode-range 分片）', license: 'SIL Open Font License 1.1', url: 'https://fontsource.org/' },
  { name: '地球仪渲染', by: 'three.js、@react-three/fiber、@react-three/drei', license: 'MIT', url: 'https://threejs.org/' },
]

/** P8 地球仪贴图（以 public/textures/solar/credits.txt 为准；检索日期 2026-12-16） */
const SSS = 'https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_'
export const GLOBE_TEXTURE_CREDITS = [
  {
    name: '地球仪 · 地球日间、云层、海面高光、夜灯',
    note: 'Solar System Scope：8k earth daymap、8k earth clouds、2k earth specular map、2k earth nightmap，经 Wikimedia Commons 获取；本站缩放、转码（WebP/JPEG）及灰度化处理，未改动内容。',
    url: SSS + '8k_earth_daymap.jpg',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    name: '地球仪 · 太阳、月球与行星、土星光环、银河星空',
    note: 'Solar System Scope：2k sun、mercury、venus atmosphere、moon、mars、jupiter、saturn、saturn ring alpha、uranus、neptune，8k stars milky way，经 Wikimedia Commons 获取并缩放。',
    url: SSS + '8k_stars_milky_way.jpg',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    name: '地球仪 · 地形起伏（bump）',
    note: 'NASA Visible Earth「Topography」（Srtm ramp2.world.21600x10800.jpg），经 Wikimedia Commons 获取，缩放为 4096×2048 / 2048×1024 灰度 JPEG。',
    url: 'https://commons.wikimedia.org/wiki/File:Srtm_ramp2.world.21600x10800.jpg',
    license: '公共领域',
  },
] as const
