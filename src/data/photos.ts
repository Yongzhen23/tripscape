// 景观图片（C016）：15 张 Wikimedia Commons 照片，作者与使用许可见 sources.ts / 素材/图片署名与许可.txt
// alt 文字取自素材交接清单“描述”列；宽高为原图比例。
import type { Photo } from './types'
import { sources } from './sources'

const raw: [id: string, alt: string, w: number, h: number][] = [
  ['R0002', '慕田峪段长城城墙与山地实景', 1024, 768],
  ['R0005', '罗马斗兽场外立面与拱廊，黄昏全景', 1280, 751],
  ['R0008', '泰姬陵正面及其前方的水池和轴线', 3144, 2173],
  ['R0011', '马丘比丘遗址与周边山地全景', 1280, 854],
  ['R0014', '从悉尼海港大桥一侧拍摄的悉尼歌剧院外观', 2544, 1406],
  ['R0017', '北京故宫宫殿建筑实景', 1280, 959],
  ['R0020', '秦始皇陵兵马俑坑中的俑像阵列', 1280, 853],
  ['R0023', '九寨沟五花海湖景', 1280, 960],
  ['R0026', '黄山的山峰和山地景观', 4096, 2396],
  ['R0029', '从园林方向拍摄的凡尔赛宫外立面', 1280, 853],
  ['R0032', '吴哥寺日出时的外观', 1280, 638],
  ['R0035', '佩特拉卡兹尼神殿岩凿立面', 1280, 853],
  ['R0038', '美国大峡谷马瑟观景点附近的峡谷全景', 1280, 780],
  ['R0041', '阿根廷侧伊瓜苏瀑布实景', 1280, 853],
  ['R0044', '开普敦桌山及周边景观', 1280, 864],
]

export const photos: Record<string, Photo> = Object.fromEntries(
  raw.map(([id, alt, width, height]) => {
    const s = sources[id]
    return [
      id,
      {
        id,
        src: `/images/${id}.webp`,
        thumb: `/images/${id}-800.webp`,
        alt,
        work: s.sourceTitle,
        author: s.author ?? '',
        license: s.license,
        licenseUrl: s.licenseUrl ?? '',
        pageUrl: s.url,
        width,
        height,
      } satisfies Photo,
    ]
  }),
)
