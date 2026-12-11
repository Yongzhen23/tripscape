// 3D 模型、地图、字体与品牌素材的署名清单（P7 关于此程 · 致谢；README 同步）
// 下载 / 检索日期：2026-12-11。模型全部为 CC0（公有领域贡献），署名非强制，本站仍逐项注明。

export interface ModelCredit {
  pack: string
  author: string
  license: string
  licenseUrl: string
  url: string
  downloaded: string
  models: string[]
  use: string
}

export const modelCredits: ModelCredit[] = [
  {
    pack: 'Nature Kit (2.1)',
    author: 'Kenney (kenney.nl)',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    url: 'https://kenney.nl/assets/nature-kit',
    downloaded: '2026-12-11',
    models: [
      'tree_default', 'tree_oak', 'tree_detailed', 'tree_fat', 'tree_plateau', 'tree_cone', 'tree_thin', 'tree_tall', 'tree_small', 'tree_simple',
      'tree_pineTallA_detailed', 'tree_pineRoundC', 'tree_pineDefaultA', 'tree_palmTall', 'tree_palmDetailedShort', 'tree_palmBend',
      'plant_bush', 'plant_bushLarge', 'plant_bushDetailed', 'grass', 'grass_large', 'flower_redA', 'flower_yellowA', 'flower_purpleA', 'lily_large',
      'rock_largeA', 'rock_largeC', 'rock_tallB', 'rock_smallA', 'rock_smallFlatA', 'stone_largeB', 'stone_tallA',
    ],
    use: '阔叶树、伞松（tree_plateau）、柏树（tree_cone 压窄）、松树、棕榈、橄榄（tree_small 着灰绿）、樱花（tree_fat 叶片着粉色）、桉树（tree_tall 着蓝绿）、灌木、草丛、花、礁石',
  },
  {
    pack: 'Pirate Kit',
    author: 'Kenney (kenney.nl)',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    url: 'https://kenney.nl/assets/pirate-kit',
    downloaded: '2026-12-11',
    models: ['ship-small', 'boat-row-small', 'rocks-a', 'rocks-sand-b', 'palm-detailed-straight'],
    use: '帆船、划艇、海岸礁石',
  },
  {
    pack: 'Holiday Kit',
    author: 'Kenney (kenney.nl)',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    url: 'https://kenney.nl/assets/holiday-kit',
    downloaded: '2026-12-11',
    models: ['tree-snow-a', 'lantern', 'bench', 'rocks-medium'],
    use: '寒冷气候城市的积雪松树等',
  },
]

export const otherCredits = [
  { name: '地球仪贴图与迷你地图底图', by: 'Natural Earth（1:50m 陆地、国界、湖泊；1:10m 海岸线用于判断海滨）', license: '公有领域', url: 'https://www.naturalearthdata.com/' },
  { name: '品牌 Logo', by: '第五小组（小组作业 1《第五小组-作业1.docx》“名称、logo 与设计说明”，图表 1）', license: '小组原创', url: '' },
  { name: '字体 Playfair Display、Manrope', by: 'Claus Eggers Sørensen；Mikhail Sharanda（经 Fontsource 自托管）', license: 'SIL Open Font License 1.1', url: 'https://fontsource.org/' },
  { name: '字体 Noto Serif SC 思源宋体、Noto Sans SC 思源黑体', by: 'Google / Adobe（经 Fontsource 自托管，按 unicode-range 分片）', license: 'SIL Open Font License 1.1', url: 'https://fontsource.org/' },
  { name: '3D 渲染', by: 'three.js、@react-three/fiber、@react-three/drei', license: 'MIT', url: 'https://threejs.org/' },
]
