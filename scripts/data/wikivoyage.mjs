// Wikivoyage wikitext 解析：抵达 / 市内交通 / 住宿（分档）/ 餐饮 / 购物 章节 + listing 模板。
// 只抽取原文已有的信息（保留原语言与原币种），不做翻译、不推断价格。

const SECTION_ALIASES = {
  getIn: [/^get in$/i, /^(抵达|到达|前往|进入|如何到达)$/],
  getAround: [/^get around$/i, /^(周游|交通|出行|市内交通|当地交通|游览交通|在市内)$/],
  sleep: [/^sleep$/i, /^(住宿|住)$/],
  eat: [/^eat$/i, /^(饮食|餐饮|美食|吃|食)$/],
  buy: [/^buy$/i, /^(购物|购买|买)$/],
}
const TIER_ALIASES = {
  budget: [/^(budget|cheap|inexpensive|low[- ]cost)/i, /^(经济|便宜|平价|廉价|预算)/],
  mid: [/^(mid[- ]?range|moderate|medium|mid-priced)/i, /^(中档|中等|中价|中级)/],
  splurge: [/^(splurge|luxury|expensive|high[- ]end|upscale)/i, /^(高档|豪华|奢华|高级|昂贵)/],
}
const LISTING_TYPES = { sleep: 'sleep', eat: 'eat', buy: 'buy', drink: 'drink', see: 'see', do: 'do', go: 'go' }

/** 货币金额：符号前缀或单位后缀 */
const MONEY_RE =
  /((US|A|C|NZ|HK|S|NT|R)?\$|€|£|¥|￥|₩|฿|₹|₫|₱|₺|₪|₦|R\$|S\/\.?|CHF|EUR|USD|GBP|JPY|CNY|RMB|AED|THB|MXN|ARS|PEN|CLP|BRL|ZAR|KES|TND|EGP|MAD|JOD|NPR|INR|IDR|MYR|ISK|CZK|DKK|NOK|SEK|HUF|PLN|TRY)\s?\d[\d,.]*|\d[\d,.]*\s?(元|人民币|円|日元|韩元|泰铢|港元|港币|欧元|美元|英镑|baht|bahts|euros?|dollars?|yen|won|dirhams?|dh|pesos?|soles?|rand|rupees?|Rs\.?|kr|krónur|Kč|zł|lira|dinars?|shillings?|KSh|forint|EUR|USD|GBP|JPY|CNY|RMB|AED|THB|CZK|ISK|HKD|SGD|AUD|NZD|CAD|MXN|ARS|PEN|CLP|BRL|ZAR|KES|TND|EGP|MAD|JOD|NPR|INR|MYR|TRY|VND|KRW|CUP)\b/i

const DAILY_RE = /(per day|a day|per person per day|daily budget|每天|每日|一天|每人每天)/i
const BUDGETISH_RE = /(budget|backpack|spend|cost|expens|cheap|預算|预算|花费|开销|开支|费用)/i

export function hasMoney(s) {
  return MONEY_RE.test(s)
}

/** 切分标题树：返回 [{ level, title, start, end, body }]（body 不含子节标题之后的内容） */
function splitSections(text) {
  const re = /^(={2,6})\s*(.+?)\s*\1\s*$/gm
  const heads = []
  let m
  while ((m = re.exec(text))) heads.push({ level: m[1].length, title: clean(m[2]).trim(), idx: m.index, after: m.index + m[0].length })
  const secs = heads.map((h, i) => {
    // 本节全文：直到下一个同级或更高级标题
    let end = text.length
    for (let j = i + 1; j < heads.length; j++)
      if (heads[j].level <= h.level) {
        end = heads[j].idx
        break
      }
    const ownEnd = i + 1 < heads.length ? heads[i + 1].idx : text.length
    return { level: h.level, title: h.title, full: text.slice(h.after, end), own: text.slice(h.after, ownEnd), children: [] }
  })
  // 建立父子关系
  const stack = []
  const roots = []
  for (const s of secs) {
    while (stack.length && stack[stack.length - 1].level >= s.level) stack.pop()
    if (stack.length) stack[stack.length - 1].children.push(s)
    else roots.push(s)
    stack.push(s)
  }
  return { secs, roots }
}

/** 解析平衡的 {{...}}，返回 [{ name, params, raw, start, end }] */
export function parseTemplates(text) {
  const out = []
  let i = 0
  while ((i = text.indexOf('{{', i)) !== -1) {
    let depth = 0
    let j = i
    for (; j < text.length - 1; j++) {
      if (text[j] === '{' && text[j + 1] === '{') {
        depth++
        j++
      } else if (text[j] === '}' && text[j + 1] === '}') {
        depth--
        j++
        if (depth === 0) break
      }
    }
    if (depth !== 0) break
    const raw = text.slice(i, j + 1)
    const inner = raw.slice(2, -2)
    // 按顶层 | 切分（忽略嵌套模板与链接里的 |）
    const parts = []
    let buf = ''
    let d = 0
    for (let k = 0; k < inner.length; k++) {
      const two = inner.slice(k, k + 2)
      if (two === '{{' || two === '[[') {
        d++
        buf += two
        k++
        continue
      }
      if ((two === '}}' || two === ']]') && d > 0) {
        d--
        buf += two
        k++
        continue
      }
      if (inner[k] === '|' && d === 0) {
        parts.push(buf)
        buf = ''
        continue
      }
      buf += inner[k]
    }
    parts.push(buf)
    const name = parts.shift().trim().toLowerCase()
    const params = {}
    for (const p of parts) {
      const eq = p.indexOf('=')
      if (eq > 0) params[p.slice(0, eq).trim().toLowerCase()] = p.slice(eq + 1).trim()
    }
    out.push({ name, params, raw, start: i, end: j + 1 })
    i = j + 1
  }
  return out
}

/** wikitext → 纯文本（足够用于短摘录） */
export function clean(s) {
  if (!s) return ''
  let t = s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<ref[\s\S]*?<\/ref>/gi, '')
    .replace(/\{\|[\s\S]*?\|\}/g, '') // 表格
  // listing 模板 → 名称；其余模板：少数保留参数，其他删除
  for (let guard = 0; guard < 5 && t.includes('{{'); guard++) {
    const tpls = parseTemplates(t)
    if (!tpls.length) break
    let out = ''
    let last = 0
    for (const tp of tpls) {
      out += t.slice(last, tp.start)
      const pos = Object.values(tp.raw.slice(2, -2).split('|').slice(1)).filter((x) => !x.includes('='))
      if (LISTING_TYPES[tp.name] || tp.name === 'listing' || tp.name === 'marker') out += tp.params.name || ''
      else if (['km', 'mi', 'c', 'f', 'm', 'ft'].includes(tp.name)) out += `${pos[0] || ''} ${tp.name}`
      else if (['lang', 'lang-zh', 'nowrap', 'ruby'].includes(tp.name)) out += pos[pos.length - 1] || ''
      else if (tp.name === 'iata') out += pos[0] || ''
      else if (tp.name === 'station') out += pos[0] || ''
      last = tp.end
    }
    t = out + t.slice(last)
  }
  return t
    // 繁简转换标记：-{zh-hans:简;zh-hant:繁;}- 取简体，-{文字}- 取文字
    .replace(/-\{([^{}]*)\}-/g, (_, inner) => {
      const m = inner.match(/zh-(?:hans|cn)\s*:\s*([^;]*)/)
      return m ? m[1].trim() : inner.includes(':') ? '' : inner
    })
    .replace(/\[\[(?:file|image|文件|图像|檔案):[^\]]*\]\]/gi, '')
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1')
    .replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/\S+\s+([^\]]+)\]/g, '$1')
    .replace(/\[https?:\/\/[^\]]+\]/g, '')
    .replace(/'{2,}/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&ndash;/g, '–')
    .replace(/&amp;/g, '&')
    .replace(/^[*#:;]+\s*/gm, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim()
}

function sentences(text) {
  return text
    .split(/\n+/)
    .flatMap((p) => p.split(/(?<=[.!?。！？])\s+|(?<=[。！？])/))
    .map((s) => s.trim())
    .filter((s) => s.length > 8)
}
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s)

function matchAny(title, list) {
  return list.some((re) => re.test(title))
}
function findSection(roots, key) {
  return roots.find((s) => s.level === 2 && matchAny(s.title, SECTION_ALIASES[key]))
}
function tierOf(title) {
  for (const [k, list] of Object.entries(TIER_ALIASES)) if (matchAny(title, list)) return k
  return null
}
function anchor(title) {
  return encodeURIComponent(title.replace(/ /g, '_')).replace(/%/g, '.')
}

function cleanPrice(p) {
  const c = clean(p || '')
    .replace(/\s+/g, ' ')
    .trim()
  return c && c.length <= 120 && /\d/.test(c) ? c : null
}

function listingsIn(text, defaultType) {
  const out = []
  for (const tp of parseTemplates(text)) {
    let type = LISTING_TYPES[tp.name] || null
    if (tp.name === 'listing' || tp.name === 'vcard') type = LISTING_TYPES[(tp.params.type || '').toLowerCase()] || defaultType
    if (!type || type !== defaultType) continue
    const name = clean(tp.params.name || '')
    if (!name) continue
    out.push({
      name: cut(name, 80),
      alt: clean(tp.params.alt || '') || null,
      price: cleanPrice(tp.params.price),
      url: /^https?:\/\//.test(tp.params.url || '') ? tp.params.url.trim() : null,
      address: clean(tp.params.address || '') || null,
      lat: Number(tp.params.lat) || null,
      lon: Number(tp.params.long || tp.params.lon) || null,
      wikidata: /^Q\d+$/.test(tp.params.wikidata || '') ? tp.params.wikidata : null,
    })
  }
  return out
}

function moneySnippets(text, max = 3) {
  const out = []
  for (const s of sentences(clean(text))) {
    if (out.length >= max) break
    if (MONEY_RE.test(s)) out.push(cut(s, 260))
  }
  return out
}

/** 一个“交通”章节：导语首段 + 各子节标题（交通方式）与首句 */
function transportSection(sec, base) {
  if (!sec) return null
  const intro = sentences(clean(sec.own)).slice(0, 2).join(' ')
  const modes = sec.children
    .filter((c) => c.level === sec.level + 1 && c.title)
    .map((c) => ({ title: c.title, text: cut(sentences(clean(c.own))[0] || '', 220) || null, url: `${base}#${anchor(c.title)}` }))
    .slice(0, 8)
  if (!intro && !modes.length) return null
  return { title: sec.title, intro: intro ? cut(intro, 360) : null, modes, url: `${base}#${anchor(sec.title)}` }
}

/** 住宿 / 餐饮 章节：分档 + listing + 含金额的原文片段 */
function tieredSection(sec, base, type) {
  if (!sec) return null
  const tiers = []
  const seen = new Set()
  for (const c of sec.children) {
    const tier = tierOf(c.title)
    if (!tier || seen.has(tier)) continue
    seen.add(tier)
    tiers.push({
      tier,
      title: c.title,
      url: `${base}#${anchor(c.title)}`,
      summary: cut(sentences(clean(c.own)).find((s) => !/^\W*$/.test(s)) || '', 240) || null,
      priceSnippets: moneySnippets(c.own, 3),
      listings: listingsIn(c.full, type).slice(0, 6),
    })
  }
  const listingsAll = listingsIn(sec.full, type)
  const intro = sentences(clean(sec.own)).slice(0, 2).join(' ')
  const priceSnippets = moneySnippets(sec.own, 4)
  if (!tiers.length && !listingsAll.length && !intro && !priceSnippets.length) return null
  return {
    title: sec.title,
    url: `${base}#${anchor(sec.title)}`,
    intro: intro ? cut(intro, 360) : null,
    priceSnippets,
    tiers,
    listingCount: listingsAll.length,
    listingsWithPrice: listingsAll.filter((l) => l.price && hasMoney(l.price)).length,
    // 未分档的条目（取前若干个有价格的优先）
    listings: tiers.length ? [] : [...listingsAll].sort((a, b) => (b.price ? 1 : 0) - (a.price ? 1 : 0)).slice(0, 8),
  }
}

/** 全文中“每天花费”的原文句子（需同时含金额、每日字样与花费类词） */
function dailyBudgetSnippets(text, base, roots) {
  const out = []
  for (const sec of roots) {
    for (const s of sentences(clean(sec.full))) {
      if (out.length >= 3) return out
      if (MONEY_RE.test(s) && DAILY_RE.test(s) && BUDGETISH_RE.test(s)) out.push({ text: cut(s, 280), section: sec.title, url: `${base}#${anchor(sec.title)}` })
    }
  }
  return out
}

/**
 * 解析一篇 Wikivoyage 条目
 * @param {string} wikitext
 * @param {{ lang: 'zh'|'en', title: string, revid?: number }} page
 */
export function parseWikivoyage(wikitext, page) {
  const base = `https://${page.lang}.wikivoyage.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`
  const { roots } = splitSections(wikitext)
  const getIn = transportSection(findSection(roots, 'getIn'), base)
  const getAround = transportSection(findSection(roots, 'getAround'), base)
  const sleep = tieredSection(findSection(roots, 'sleep'), base, 'sleep')
  const eat = tieredSection(findSection(roots, 'eat'), base, 'eat')
  const buySec = findSection(roots, 'buy')
  const buy = buySec ? { title: buySec.title, url: `${base}#${anchor(buySec.title)}`, intro: cut(sentences(clean(buySec.own)).slice(0, 2).join(' '), 300) || null } : null
  return {
    lang: page.lang,
    title: page.title,
    url: base,
    revid: page.revid || null,
    sectionTitles: roots.filter((r) => r.level === 2).map((r) => r.title),
    getIn,
    getAround,
    sleep,
    eat,
    buy: buy?.intro ? buy : null,
    dailyBudget: dailyBudgetSnippets(wikitext, base, roots),
  }
}
