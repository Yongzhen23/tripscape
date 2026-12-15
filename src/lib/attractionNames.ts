import { attractions } from '../data/attractions'
import { notVariantNotes } from '../data/vocabulary'
import type { Attraction } from '../data/types'

// 范围词和常用提问用字做简繁归一，避免“臺北故宮”命中北京的“故宮”别名。
const simplified: Record<string, string> = {
  臺: '台', 宮: '宫', 國: '国', 陽: '阳', 黃: '黄', 長: '长', 吳: '吴', 園: '园', 蘇: '苏', 衛: '卫',
  門: '门', 價: '价', 費: '费', 預: '预', 約: '约', 訂: '订', 開: '开', 時: '时', 間: '间', 館: '馆', 錢: '钱', 點: '点', 幾: '几',
  樂: '乐', 雙: '双', 鐵: '铁', 纜: '缆', 車: '车', 橋: '桥', 達: '达', 蓋: '盖', 倫: '伦', 購: '购', 閉: '闭', 參: '参', 觀: '观',
  學: '学', 優: '优', 歲: '岁', 兒: '儿', 週: '周', 處: '处', 講: '讲', 說: '说', 歷: '历', 號: '号',
  奧: '奥', 賽: '赛', 盧: '卢', 鐘: '钟', 廣: '广', 場: '场', 東: '东', 爾: '尔', 證: '证', 體: '体', 讀: '读', 際: '际',
  資: '资', 來: '来', 裡: '里', 訊: '讯', 對: '对', 雲: '云', 噴: '喷', 銀: '银', 餘: '余',
  節: '节', 啟: '启', 於: '于', 獻: '献', 興: '兴', 復: '复', 眾: '众', 蓮: '莲', 聖: '圣', 營: '营',
  電: '电', 視: '视', 亞: '亚', 歐: '欧', 樓: '楼', 廳: '厅', 劇: '剧', 業: '业',
  麼: '么', 動: '动', 頂: '顶', 儀: '仪', 辦: '办', 紀: '纪', 記: '记',
  須: '须', 驗: '验', 護: '护', 檢: '检', 遲: '迟', 輪: '轮', 礙: '碍', 獲: '获', 檔: '档',
  遊: '游', 覽: '览', 導: '导', 峽: '峡', 駁: '驳', 擺: '摆', 騎: '骑', 線: '线', 緣: '缘', 環: '环',
  馬: '马', 羅: '罗', 張: '张', 魯: '鲁', 轉: '转', 運: '运', 過: '过', 遞: '递', 製: '制',
  個: '个', 鬥: '斗', 獸: '兽', 溝: '沟', 瀋: '沈', 帶: '带', 選: '选', 無: '无', 攝: '摄',
  滿: '满', 單: '单', 種: '种', 則: '则', 靜: '静', 鄉: '乡', 銅: '铜', 獨: '独',
  遺: '遗', 產: '产', 錄: '录', 軸: '轴', 納: '纳', 範: '范', 圍: '围', 擴: '扩', 聯: '联',
  韓: '韩', 義: '义', 蘭: '兰', 紐: '纽', 們: '们', 關: '关', 進: '进', 屬: '属', 嶼: '屿',
  藝: '艺', 總: '总', 類: '类', 漢: '汉', 與: '与', 連: '连', 議: '议', 應: '应', 龍: '龙',
  這: '这', 該: '该', 讓: '让', 幫: '帮', 請: '请', 問: '问', 嗎: '吗', 薦: '荐',
  發: '发', 現: '现', 稱: '称', 為: '为', 還: '还', 額: '额', 嬰: '婴', 識: '识',
  項: '项', 質: '质', 據: '据', 數: '数', 內: '内', 當: '当', 輛: '辆', 變: '变', 灣: '湾',
  儲: '储', 櫃: '柜', 規: '规', 攜: '携', 設: '设', 術: '术', 畫: '画', 沒: '没', 話: '话',
  階: '阶', 親: '亲', 臨: '临', 齡: '龄', 譯: '译', 貸: '贷', 許: '许', 換: '换', 餵: '喂', 實: '实', 褲: '裤', 紙: '纸', 媽: '妈',
}
const traditional = new RegExp(`[${Object.keys(simplified).join('')}]`, 'g')
export const normalizeName = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'")
  .replace(traditional, (ch) => simplified[ch])

const names = attractions.flatMap((item) =>
  [item.name, ...item.variants, ...(item.nameEn ? [item.nameEn] : [])].map((input) => ({ item, input, term: normalizeName(input) })),
).sort((a, b) => b.term.length - a.term.length)

/** 优先完整地名；“伦敦塔桥”不应同时命中“伦敦塔”。 */
export function matchPlaces(query: string) {
  const q = normalizeName(query)
    .replace(/(?:台北(?:市)?\s*的?\s*(?:国立)?|国立)\s*故宫/g, '台北故宫')
    .replace(/沈阳(?:市)?\s*的?\s*故宫/g, '沈阳故宫')
    .replace(/巴西(?:一?侧|境内)?的?伊瓜苏(?:国家公园|瀑布)|伊瓜苏(?:国家公园|瀑布)(?:的|（|\()?巴西(?:一?侧|段|境内)?/g, '巴西侧伊瓜苏瀑布')
    .replace(/(八达岭|居庸关|金山岭|司马台)(?:的)?(?:长城)?/g, '$1长城')
    .replace(/西海\s*(?:大)?峡谷/g, '西海大峡谷')
    .replace(/大峡谷(?:的)?西(?:缘|峡谷?|区|线|侧|部)/g, '大峡谷西缘')
  // 先遮掉未收录的整个地名，保留位置。比较“台北故宫和故宫”时，第二个故宫仍可检索。
  let available = q
  for (const { term, targets } of notVariantNotes) {
    if (!targets.length) available = available.replaceAll(term, ' '.repeat(term.length))
  }
  const matches: { item: Attraction; input: string; start: number; end: number }[] = []
  for (const { item, input, term } of names) {
    const latin = !/[\u3400-\u9fff]/.test(term)
    if (!term || (term !== q && term.length < (latin ? 4 : 2))) continue
    // 同一个全称出现多次时全部遮掉，避免第二次的短词又匹配到另一处景点。
    for (let start = available.indexOf(term); start >= 0; start = available.indexOf(term, start + term.length)) {
      const end = start + term.length
      if (term === '大峡谷' && q.slice(start - 2, start) === '西海') continue
      // “英国博物馆”中的“国博”横跨国名和类别，不能当作中国国家博物馆的简称。
      if (term === '国博' && (q.startsWith('物馆', end) || q.startsWith('物院', end))) continue
      if (latin && /[a-z]/.test((q[start - 1] ?? '') + (q[end] ?? ''))) continue
      available = available.slice(0, start) + ' '.repeat(term.length) + available.slice(end)
      if (!matches.some((m) => m.item === item)) matches.push({ item, input, start, end })
    }
  }
  const scopes = notVariantNotes.filter(({ term, area }) => {
    if (!q.includes(term)) return false
    if (term === '大峡谷玻璃桥' && q.includes('张家界大峡谷')) return false
    if (term === '吴哥' && q.includes('吴哥考古公园')) return false
    // 命中“小吴哥”“吴哥城”或“慕田峪长城”本身时无需再提示上位词。
    return (!area && term !== '长城' && term !== '伊瓜苏瀑布') || available.includes(term)
  })
  return { named: matches.sort((a, b) => a.start - b.start), scopes, remaining: available.trim(), query: q }
}

export function namedAttractions(query: string) {
  return matchPlaces(query).named
}
