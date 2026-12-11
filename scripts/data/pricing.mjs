// 从 Wikivoyage listing 的 price 字段解析原文价格，并按 World Bank 官方汇率（PA.NUS.FCRF）换算为人民币。
// 规则（写入 DATA_REPORT）：
//   1. 只解析能识别币种的价格：显式币种符号/代码，或仅含数字且出现在该国本币常用写法中（不猜测无符号金额）。
//   2. 只换算“目的地所在国本币”或“美元”，其余币种跳过。
//   3. 价格区间取下限与上限；单个金额上下限相同。
//   4. 换算：人民币 = 金额 ÷（该币种每美元汇率）×（人民币每美元汇率），汇率取 2015 年以来最新年份年均值。

/** 国家 ISO3 → 本币 ISO 代码（仅本站种子城市所在国家；新增国家时补充） */
export const COUNTRY_CURRENCY = {
  CHN: 'CNY', HKG: 'HKD', JPN: 'JPY', KOR: 'KRW', SGP: 'SGD', THA: 'THB', VNM: 'VND', KHM: 'KHR', MYS: 'MYR', IND: 'INR', NPL: 'NPR',
  ARE: 'AED', TUR: 'TRY', JOR: 'JOD', ITA: 'EUR', FRA: 'EUR', GBR: 'GBP', ESP: 'EUR', NLD: 'EUR', CZE: 'CZK', AUT: 'EUR', DEU: 'EUR',
  GRC: 'EUR', PRT: 'EUR', ISL: 'ISK', EGY: 'EGP', MAR: 'MAD', ZAF: 'ZAR', KEN: 'KES', TUN: 'TND', TZA: 'TZS', USA: 'USD', CAN: 'CAD',
  MEX: 'MXN', CUB: 'CUP', BRA: 'BRL', ARG: 'ARS', PER: 'PEN', CHL: 'CLP', AUS: 'AUD', NZL: 'NZD', IDN: 'IDR', PHL: 'PHP', TWN: 'TWD',
}
const DOLLAR_COUNTRIES = { USD: 'USD', AUD: 'AUD', NZD: 'NZD', CAD: 'CAD', HKD: 'HKD', SGD: 'SGD', MXN: 'MXN', ARS: 'ARS', CLP: 'CLP', CUP: 'CUP', TWD: 'TWD' }

/** 识别一个价格字符串的币种（结合国家本币消歧 $ 与 ¥） */
export function detectCurrency(s, local) {
  const t = s.replace(/\s+/g, ' ')
  if (/US\$|USD|美元/i.test(t)) return 'USD'
  const code = t.match(/\b(EUR|GBP|JPY|CNY|RMB|AED|THB|MXN|ARS|PEN|CLP|BRL|ZAR|KES|TND|EGP|MAD|JOD|NPR|INR|MYR|ISK|CZK|TRY|VND|KRW|HKD|SGD|AUD|NZD|CAD|CUP|TZS|KHR|IDR|PHP)\b/i)
  if (code) return code[1].toUpperCase() === 'RMB' ? 'CNY' : code[1].toUpperCase()
  if (/€|euros?\b|欧元/i.test(t)) return 'EUR'
  if (/£|英镑/.test(t)) return 'GBP'
  if (/R\$/.test(t)) return 'BRL'
  if (/A\$/.test(t)) return 'AUD'
  if (/NZ\$/.test(t)) return 'NZD'
  if (/C\$/.test(t)) return 'CAD'
  if (/HK\$|港元|港币/.test(t)) return 'HKD'
  if (/S\$/.test(t)) return local === 'SGD' ? 'SGD' : null
  if (/S\/\.?/.test(t)) return 'PEN'
  if (/[¥￥]|円|日元|元|人民币|yen\b|yuan\b/i.test(t)) {
    if (/円|日元|yen\b/i.test(t)) return 'JPY'
    if (/元|人民币|yuan\b/i.test(t)) return local === 'HKD' ? null : 'CNY'
    return local === 'JPY' ? 'JPY' : local === 'CNY' ? 'CNY' : null
  }
  if (/₩|won\b|韩元/i.test(t)) return 'KRW'
  if (/฿|baht|泰铢/i.test(t)) return 'THB'
  if (/₹|Rs\.?\s?\d|rupees?/i.test(t)) return local === 'NPR' ? 'NPR' : 'INR'
  if (/₫|dong\b/i.test(t)) return 'VND'
  if (/Kč/.test(t)) return 'CZK'
  if (/₺|lira/i.test(t)) return 'TRY'
  if (/dirhams?|dh\b/i.test(t)) return local === 'MAD' ? 'MAD' : local === 'AED' ? 'AED' : null
  if (/\bkr\b|krónur/i.test(t)) return local === 'ISK' ? 'ISK' : null
  if (/\bR\s?\d/.test(t)) return local === 'ZAR' ? 'ZAR' : null
  if (/KSh|shillings?/i.test(t)) return local === 'KES' ? 'KES' : local === 'TZS' ? 'TZS' : null
  if (/dinars?|DT\b/i.test(t)) return local === 'TND' ? 'TND' : local === 'JOD' ? 'JOD' : null
  if (/pesos?/i.test(t)) return DOLLAR_COUNTRIES[local] && local !== 'USD' ? local : null
  if (/soles?/i.test(t)) return 'PEN'
  if (/\$/.test(t)) return DOLLAR_COUNTRIES[local] || 'USD'
  return null
}

/** 解析金额：返回 [low, high]（原币种），解析不了返回 null。忽略明显不是房价/餐价的极端值。 */
export function parseAmounts(s) {
  const nums = [...s.replace(/(\d)[,，](\d{3})/g, '$1$2').replace(/(\d)[,，](\d{3})/g, '$1$2').matchAll(/(\d+(?:\.\d+)?)\s*((?:k|K)(?![a-zA-Z])|千|万)?/g)]
    .map((m) => Number(m[1]) * (m[2] === 'k' || m[2] === 'K' || m[2] === '千' ? 1000 : m[2] === '万' ? 10000 : 1))
    .filter((n) => n > 0 && n < 1e8)
  // 去掉像 “2 人”“24 小时”“3 晚” 这样紧跟单位的非价格数字的简单启发：只取前两个数字
  if (!nums.length) return null
  const two = nums.slice(0, 2)
  return [Math.min(...two), Math.max(...two)]
}

/** 本币 → 人民币 换算函数；缺汇率返回 null */
export function makeConverter(fx, iso3) {
  const local = COUNTRY_CURRENCY[iso3]
  const cny = fx.CHN?.value
  // 欧元区国家在 World Bank 中各自给出以欧元计的汇率；美元固定 1
  const perUsd = (cur) => (cur === 'USD' ? { value: 1, year: null } : cur === local ? fx[iso3] : null)
  return {
    local,
    toCNY(amount, cur) {
      const r = perUsd(cur)
      if (!r || !cny) return null
      return (amount / r.value) * cny
    },
    rateNote: local && fx[iso3] ? (local === 'CNY' ? `CNY/USD ${cny.toPrecision(5)}（${fx.CHN.year} 年；本币即人民币，美元价格按此换算）` : `${local}/USD ${fx[iso3].value.toPrecision(5)}（${fx[iso3].year} 年）；CNY/USD ${cny.toPrecision(5)}（${fx.CHN.year} 年）`) : null,
  }
}

export function median(arr) {
  if (!arr.length) return null
  const a = [...arr].sort((x, y) => x - y)
  const m = Math.floor(a.length / 2)
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}
