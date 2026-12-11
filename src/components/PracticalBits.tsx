// P2.1-B7 旅行费用与预算 / P2.1-B8 交通与住宿信息 的爬取数据展示。
// 所有内容来自 Wikivoyage（原文摘录，保留原语言与原币种）、Wikidata、OpenStreetMap、World Bank；
// 缺失的子项显示“未收录”，不编造价格。
import { ExternalLink, Plane, TrainFront, BedDouble, Utensils, Bus, Star } from 'lucide-react'
import type { PricedSection, Practical, TransportSection, VoyagePage } from '../data/types'
import { LangBadge } from './DataBits'

const fmt = (n: number) => n.toLocaleString('zh-CN')

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-0.5">
      {children}
      <ExternalLink size={11} aria-label="（站外链接）" />
    </a>
  )
}

export function VoyageCredit({ page, section, url }: { page: VoyagePage; section?: string; url?: string }) {
  return (
    <p className="meta mt-2">
      来源：<Ext href={url ?? page.url}>维基导游 Wikivoyage（{page.lang === 'zh' ? '中文' : '英文'}）《{page.title}》{section ? ` · ${section}` : ''}</Ext>
      {' · '}
      <a href={page.licenseUrl} target="_blank" rel="noreferrer" className="link">
        {page.license}
      </a>
      {' · '}检索于 {page.retrievedAt}
    </p>
  )
}

export function Missing({ children = '未收录' }: { children?: React.ReactNode }) {
  return <span className="text-[14px] text-ink-3">{children}</span>
}

function SubHead({ icon, title, extra }: { icon: React.ReactNode; title: string; extra?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-md bg-mint text-brand">{icon}</span>
      <h3 className="text-[16px] font-bold">{title}</h3>
      {extra}
    </div>
  )
}

function TransportPart({ t, title, icon }: { t: TransportSection | null; title: string; icon: React.ReactNode }) {
  return (
    <div>
      <SubHead icon={icon} title={title} extra={t && <LangBadge lang={t.lang} />} />
      {t ? (
        <div lang={t.lang === 'en' ? 'en' : 'zh-CN'} className="mt-3">
          {t.intro && <p className="text-[15px] leading-[1.8]">{t.intro}</p>}
          {t.modes.length > 0 && (
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {t.modes.map((m, i) => (
                <li key={`${i}-${m.url}`} className="grid gap-1 py-2.5 sm:grid-cols-[180px_1fr]">
                  <a href={m.url} target="_blank" rel="noreferrer" className="link text-[14px] font-semibold">
                    {m.title}
                  </a>
                  <span className="text-[14px] leading-relaxed text-ink-2">{m.text ?? ''}</span>
                </li>
              ))}
            </ul>
          )}
          <VoyageCredit page={t.page} section={t.title} url={t.url} />
        </div>
      ) : (
        <p className="mt-2">
          <Missing />
        </p>
      )}
    </div>
  )
}

/** 价格分档表（住宿 / 餐饮共用） */
function PriceTiers({ s, unit }: { s: PricedSection; unit: string }) {
  const tiers = s.tiers.filter((t) => t.medianCNY || t.examples.length || t.priceSnippets.length || t.summary)
  return (
    <div lang={s.lang === 'en' ? 'en' : 'zh-CN'}>
      {s.intro && <p className="text-[15px] leading-[1.8]">{s.intro}</p>}
      {tiers.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-line text-ink-3">
                <th className="py-2 pr-3 font-medium" lang="zh-CN">分档</th>
                <th className="py-2 pr-3 font-medium" lang="zh-CN">参考价（{unit}，换算）</th>
                <th className="py-2 font-medium" lang="zh-CN">原文价格示例</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((t) => (
                <tr key={t.key} className="border-b border-line align-top">
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <span lang="zh-CN" className="font-semibold">{t.label}</span>
                    <a href={t.url} target="_blank" rel="noreferrer" className="link ml-1.5 text-[12.5px]">
                      {t.title}
                    </a>
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums whitespace-nowrap" lang="zh-CN">
                    {t.medianCNY ? (
                      <>
                        约 {fmt(t.medianCNY)} 元<span className="meta block">{t.n} 个条目下限的中位数</span>
                      </>
                    ) : (
                      <Missing />
                    )}
                  </td>
                  <td className="py-2.5 text-ink-2">
                    {t.examples.length ? (
                      <ul className="space-y-0.5">
                        {t.examples.slice(0, 3).map((e, i) => (
                          <li key={i}>
                            {e.name}：<span className="tabular-nums">{e.price}</span>
                          </li>
                        ))}
                      </ul>
                    ) : t.priceSnippets[0] ? (
                      <q>{t.priceSnippets[0]}</q>
                    ) : t.summary ? (
                      t.summary
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!tiers.length && s.untiered && (
        <div className="mt-3 text-[14px]">
          <p lang="zh-CN">
            原文未分档。可换算价格的条目 {s.untiered.n} 个：下限中位数约 <strong className="tabular-nums">{fmt(s.untiered.medianCNY)}</strong> 元，范围约 {fmt(s.untiered.minCNY)}–{fmt(s.untiered.maxCNY)} 元（{unit}，换算）。
          </p>
          <ul className="mt-1.5 space-y-0.5 text-ink-2">
            {s.untiered.examples.map((e, i) => (
              <li key={i}>
                {e.name}：<span className="tabular-nums">{e.price}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!tiers.length && !s.untiered && s.listings.length > 0 && (
        <ul className="mt-3 space-y-0.5 text-[14px] text-ink-2">
          {s.listings.map((l, i) => (
            <li key={i}>
              {l.url ? <Ext href={l.url}>{l.name}</Ext> : l.name}
              {l.price ? `：${l.price}` : ''}
            </li>
          ))}
        </ul>
      )}
      {s.priceSnippets.length > 0 && !tiers.some((t) => t.priceSnippets.length) && (
        <ul className="mt-3 space-y-1 text-[14px] text-ink-2">
          {s.priceSnippets.slice(0, 2).map((p) => (
            <li key={p}>
              <q>{p}</q>
            </li>
          ))}
        </ul>
      )}
      <VoyageCredit page={s.page} section={s.title} url={s.url} />
    </div>
  )
}

/** P2.1-B7 中的预算分档（Wikivoyage 原文价格）与原文提到的每日花费 */
export function BudgetTiers({ p }: { p: Practical }) {
  const hasSleepPrice = p.sleep && (p.sleep.tiers.some((t) => t.medianCNY) || p.sleep.untiered)
  const hasEatPrice = p.eat && (p.eat.tiers.some((t) => t.medianCNY) || p.eat.untiered)
  return (
    <div className="space-y-5">
      <div>
        <p className="meta mb-1">住宿价格分档（Wikivoyage 原文价格）</p>
        {p.sleep && (hasSleepPrice || p.sleep.tiers.length) ? <PriceTiers s={p.sleep} unit="每晚，多为每间房" /> : <Missing>未收录（原文没有可识别币种的住宿价格）</Missing>}
      </div>
      <div>
        <p className="meta mb-1">餐饮价格分档（Wikivoyage 原文价格）</p>
        {p.eat && (hasEatPrice || p.eat.tiers.length) ? <PriceTiers s={p.eat} unit="每餐或每人" /> : <Missing>未收录（原文没有可识别币种的餐饮价格）</Missing>}
      </div>
      {p.dailyBudget.length > 0 && (
        <div>
          <p className="meta mb-1">原文提到的每日花费</p>
          <ul className="space-y-1.5 text-[14px]">
            {p.dailyBudget.map((d, i) => (
              <li key={i} lang={d.lang === 'en' ? 'en' : 'zh-CN'}>
                <q>{d.text}</q>
                <a href={d.url} target="_blank" rel="noreferrer" className="link ml-1.5 text-[12.5px]">
                  Wikivoyage · {d.section}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(hasSleepPrice || hasEatPrice) && p.fx && (
        <p className="meta">
          换算：{p.fx.note}，来源 <Ext href={p.fx.source.url}>World Bank PA.NUS.FCRF</Ext>（{p.fx.source.license}）。{p.priceRule}
        </p>
      )}
      <p className="meta">“经济 / 舒适 / 高端”每人每天总预算：未收录（没有找到可再发布的开放数据集，本站不以假设数字代替）。</p>
    </div>
  )
}

const LODGING_TYPE = { hotel: '酒店', guest_house: '民宿/旅馆', hostel: '青年旅舍' } as const

/** P2.1-B8 交通与住宿：抵达方式、机场车站、市内交通、住宿区域说明与 OSM 住宿点 */
export function TransportLodging({ p }: { p: Practical }) {
  const { airports, stations } = p.hubs
  return (
    <div className="space-y-8">
      <TransportPart t={p.getIn} title="抵达方式" icon={<Plane size={16} aria-hidden="true" />} />

      <div>
        <SubHead icon={<TrainFront size={16} aria-hidden="true" />} title="机场与火车站" />
        {airports.length || stations.length ? (
          <>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-[14px] sm:grid-cols-[90px_1fr]">
              <dt className="font-semibold">机场</dt>
              <dd>
                {airports.length ? (
                  airports.map((a, i) => (
                    <span key={a.qid}>
                      {i > 0 && '；'}
                      <Ext href={a.url}>{a.name}</Ext>
                      {a.iata && <span className="ml-1 font-mono text-[13px] text-ink-2">{a.iata}</span>}
                    </span>
                  ))
                ) : (
                  <Missing />
                )}
              </dd>
              <dt className="font-semibold">火车站</dt>
              <dd>
                {stations.length ? (
                  stations.map((s, i) => (
                    <span key={s.qid}>
                      {i > 0 && '；'}
                      <Ext href={s.url}>{s.name}</Ext>
                    </span>
                  ))
                ) : (
                  <Missing />
                )}
              </dd>
            </dl>
            <p className="meta mt-2">
              来源：Wikidata（{p.hubs.source.license}）· {p.hubs.source.note} · 检索于 {p.hubs.source.retrievedAt}
            </p>
          </>
        ) : (
          <p className="mt-2">
            <Missing />
          </p>
        )}
      </div>

      <TransportPart t={p.getAround} title="市内交通" icon={<Bus size={16} aria-hidden="true" />} />

      <div>
        <SubHead icon={<BedDouble size={16} aria-hidden="true" />} title="住宿" extra={p.sleep && <LangBadge lang={p.sleep.lang} />} />
        {p.sleep?.intro && (
          <div className="mt-3" lang={p.sleep.lang === 'en' ? 'en' : 'zh-CN'}>
            <p className="text-[15px] leading-[1.8]">{p.sleep.intro}</p>
            <VoyageCredit page={p.sleep.page} section={p.sleep.title} url={p.sleep.url} />
          </div>
        )}
        {p.lodging && p.lodging.items.length > 0 ? (
          <div className="mt-4">
            <p className="text-[14px] text-ink-2">
              城市中心 {p.lodging.radiusM / 1000} 公里内，OpenStreetMap 标注的住宿点共 {p.lodging.total} 个（酒店 {p.lodging.counts.hotel}、民宿/旅馆 {p.lodging.counts.guest_house}、青年旅舍 {p.lodging.counts.hostel}），以下列出 {p.lodging.items.length} 个：
            </p>
            <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
              {p.lodging.items.map((l) => (
                <li key={l.osm} className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-[14px]">
                  <span className="min-w-0">
                    {l.website ? <Ext href={l.website}>{l.name}</Ext> : <span>{l.name}</span>}
                    {l.name !== l.nameLocal && <span className="ml-1 text-[12.5px] text-ink-3">{l.nameLocal}</span>}
                  </span>
                  <span className="shrink-0 text-[12.5px] text-ink-3">
                    {LODGING_TYPE[l.type]}
                    {l.stars ? (
                      <span className="ml-1 inline-flex items-center gap-0.5" aria-label={`${l.stars} 星`}>
                        {l.stars}
                        <Star size={11} aria-hidden="true" />
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
            <p className="meta mt-2">
              {p.lodging.source.attribution}（{p.lodging.source.license}），数据经 Overpass API 查询，检索于 {p.lodging.source.retrievedAt}。{p.lodging.note}本站不做预订，也不显示价格。
            </p>
          </div>
        ) : (
          <p className="mt-2">
            <Missing>住宿点：未收录</Missing>
          </p>
        )}
      </div>

      {p.buy?.intro && (
        <div>
          <SubHead icon={<Utensils size={16} aria-hidden="true" />} title="购物" extra={<LangBadge lang={p.buy.lang} />} />
          <p className="mt-3 text-[15px] leading-[1.8]" lang={p.buy.lang === 'en' ? 'en' : 'zh-CN'}>
            {p.buy.intro}
          </p>
          <VoyageCredit page={p.buy.page} section={p.buy.title} url={p.buy.url} />
        </div>
      )}
    </div>
  )
}

/** 是否有任何可展示的实用信息 */
export function hasPractical(p: Practical | null | undefined): p is Practical {
  return !!p && !!(p.getIn || p.getAround || p.sleep || p.eat || p.lodging || p.hubs.airports.length || p.hubs.stations.length)
}
