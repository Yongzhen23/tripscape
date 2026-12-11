import { Link } from 'react-router-dom'
import { GitCompareArrows, Plus, X } from 'lucide-react'
import { continents, destinationBySlug, destinations } from '../data/destinations'
import { attractionBySlug } from '../data/attractions'
import { sources } from '../data/sources'
import type { Destination } from '../data/types'
import { addToCompare, COMPARE_MAX, costBasisStore, removeFromCompare, replaceInCompare, useCompare } from '../lib/store'
import { DestinationCover } from '../components/DestinationCover'
import { EmptyState, PageHeader, ThemeTags } from '../components/ui'
import { useDocumentTitle, useFromState } from '../lib/nav'

const NA = <span className="text-ink-3">未收录</span>

/** P5-B2 的统一字段：每列使用相同字段，缺失显示“未收录” */
function useRows(people: number, days: number) {
  const from = useFromState()
  return [
    {
      key: 'overview',
      label: '目的地概况',
      cell: (d: Destination) =>
        d.overview ? (
          <p>{d.overview.join('')}</p>
        ) : d.summary ? (
          <p>
            {d.summary}
            {d.wiki?.lang === 'en' && <span className="meta ml-1">（英文来源）</span>}
          </p>
        ) : (
          NA
        ),
    },
    { key: 'country', label: '国家/地区', cell: (d: Destination) => `${d.country}（${d.continent}）` },
    { key: 'themes', label: '旅行主题', cell: (d: Destination) => (d.themes.length ? <ThemeTags themes={d.themes.map((t) => t.theme)} /> : NA) },
    {
      key: 'months',
      label: '适宜月份',
      cell: (d: Destination) =>
        d.suitableMonths ? (
          <>
            <p>{d.suitableMonths.months.length ? d.suitableMonths.months.map((m) => `${m}月`).join('、') : '按本站规则无满足月份'}</p>
            {d.suitableMonths.derived && <p className="meta mt-1">依据气候数据推导</p>}
          </>
        ) : (
          NA
        ),
    },
    {
      key: 'cost',
      label: `参考费用（${people} 人 × ${days} 天）`,
      cell: (d: Destination) =>
        d.cost ? (
          <>
            <p className="font-semibold text-ink tabular-nums">
              {(d.cost.dailyLow * people * days).toLocaleString('zh-CN')}–{(d.cost.dailyHigh * people * days).toLocaleString('zh-CN')} 元
            </p>
            <p className="meta mt-1">
              估算 · 每人每天 {d.cost.dailyLow}–{d.cost.dailyHigh} 元 × {people} 人 × {days} 天 · 花费水平{d.cost.level}
            </p>
            <p className="meta">含{d.cost.includes}，不含{d.cost.excludes}</p>
          </>
        ) : (
          <span className="text-ink-3">未收录（缺少费用依据，不做推算）</span>
        ),
    },
    {
      key: 'lodgingPrice',
      label: `住宿价格分档（${days} 晚）`,
      cell: (d: Destination) => {
        const sl = d.practical?.sleep
        const tiers = sl?.tiers.filter((t) => t.medianCNY) ?? []
        if (!sl || (!tiers.length && !sl.untiered)) return NA
        return (
          <>
            <ul className="space-y-1 tabular-nums">
              {tiers.length
                ? tiers.map((t) => (
                    <li key={t.key}>
                      {t.label}：每晚约 {t.medianCNY!.toLocaleString('zh-CN')} 元 · {days} 晚约 <strong className="text-ink">{(t.medianCNY! * days).toLocaleString('zh-CN')}</strong> 元
                    </li>
                  ))
                : sl.untiered && (
                    <li>
                      未分档：每晚约 {sl.untiered.medianCNY.toLocaleString('zh-CN')} 元 · {days} 晚约 <strong className="text-ink">{(sl.untiered.medianCNY * days).toLocaleString('zh-CN')}</strong> 元
                    </li>
                  )}
            </ul>
            <p className="meta mt-1">Wikivoyage 原文价格（多为每间房）的中位数，按 World Bank 汇率换算；不按人数分摊</p>
          </>
        )
      },
    },
    {
      key: 'transport',
      label: '交通与住宿',
      cell: (d: Destination) => {
        const p = d.practical
        const airports = p?.hubs.airports ?? []
        const modes = [...(p?.getIn?.modes ?? []).map((m) => m.title)]
        if (!d.transport && !airports.length && !modes.length && !p?.lodging) return NA
        return (
          <>
            {d.transport && (
              <>
                <p className="font-medium text-ink">{d.transport.title}</p>
                <p className="mt-1">{d.transport.paragraphs.join('')}</p>
              </>
            )}
            <p className={d.transport ? 'mt-2' : ''}>
              <span className="text-ink-3">机场：</span>
              {airports.length ? airports.map((a) => `${a.name}${a.iata ? `（${a.iata}）` : ''}`).join('、') : '未收录'}
            </p>
            <p>
              <span className="text-ink-3">抵达方式：</span>
              {modes.length ? <span lang={p?.getIn?.lang === 'en' ? 'en' : undefined}>{modes.slice(0, 5).join(' / ')}</span> : '未收录'}
            </p>
            <p>
              <span className="text-ink-3">住宿点（OSM，市中心 2.5 公里）：</span>
              {p?.lodging ? `${p.lodging.total} 个` : '未收录'}
            </p>
          </>
        )
      },
    },
    {
      key: 'food',
      label: '特色美食',
      cell: (d: Destination) =>
        d.food ? (
          <>
            <p className="font-medium text-ink">
              {d.food.name}
              <span className="meta ml-1.5">{d.food.kind}</span>
            </p>
            <p className="mt-1">{d.food.paragraphs[0].split('。')[0]}。</p>
          </>
        ) : (
          NA
        ),
    },
    {
      key: 'attractions',
      label: '关联景点',
      cell: (d: Destination) =>
        d.attractions.length ? (
          <ul className="space-y-1">
            {d.attractions.filter((s) => attractionBySlug[s]).map((s) => (
              <li key={s}>
                <Link to={`/attractions/${s}`} state={from} className="link">
                  {attractionBySlug[s].name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          NA
        ),
    },
    {
      key: 'sources',
      label: '信息来源',
      cell: (d: Destination) => (
        <ul className="space-y-1 text-[13px]">
          {d.sourceIds
            .filter((x) => sources[x.id])
            .map(({ id, role }) => (
              <li key={id}>
                <a href={sources[id].url} target="_blank" rel="noreferrer" className="link">
                  {sources[id].org}
                </a>
                <span className="text-ink-3"> · {role}</span>
              </li>
            ))}
        </ul>
      ),
    },
  ]
}

/** P5 目的地对比：只比较 2–3 个同层级（城市）目的地；本页用 P5-B1 管理对象，不显示 G3 对比栏 */
export default function Compare() {
  useDocumentTitle('目的地对比')
  const slugs = useCompare()
  const items = slugs.map((s) => destinationBySlug[s]).filter(Boolean)
  const basis = costBasisStore.use()
  const from = useFromState()
  const rows = useRows(basis.people, basis.days)
  const rest = destinations.filter((d) => !slugs.includes(d.slug))
  const insufficient = items.length < 2

  return (
    <div className="container-page">
      <PageHeader title="目的地对比" lead={`并排比较 2–${COMPARE_MAX} 个城市目的地，各列使用相同字段；缺数据的字段标为“未收录”；参考费用为估算，按“人数 × 天数”换算。景点不参加对比。`} />

      {/* P5-B1 对比对象管理与费用统一口径栏 */}
      <section data-block="P5-B1" aria-label="管理对比对象" className="card p-4 md:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-[14px] font-semibold">
              对比对象 <span className="font-normal text-ink-3 tabular-nums">{items.length}/{COMPARE_MAX}</span>
            </h2>
            <ul className="mt-2.5 flex flex-wrap items-center gap-2">
              {items.map((d) => (
                <li key={d.slug} className="flex h-10 items-center gap-1 rounded-full border border-line-strong bg-page pr-1 pl-3.5 text-[14px] font-medium">
                  {d.name}
                  <button type="button" onClick={() => removeFromCompare(d.slug)} className="grid size-8 place-items-center rounded-full text-ink-3 hover:bg-mint hover:text-ink" aria-label={`移除${d.name}`}>
                    <X size={15} aria-hidden="true" />
                  </button>
                </li>
              ))}
              {items.length < COMPARE_MAX && rest.length > 0 && (
                <li>
                  <label className="sr-only" htmlFor="add-dest">
                    添加对比目的地
                  </label>
                  <span className="relative inline-flex items-center">
                    <Plus size={15} aria-hidden="true" className="pointer-events-none absolute left-3 text-brand" />
                    <select
                      id="add-dest"
                      value=""
                      onChange={(e) => e.target.value && addToCompare(e.target.value)}
                      className="h-10 appearance-none rounded-full border border-dashed border-brand/50 bg-surface pr-4 pl-8 text-[14px] font-medium text-brand"
                    >
                      <option value="">添加目的地</option>
                      {continents.map((c) => (
                        <optgroup key={c} label={c}>
                          {rest
                            .filter((d) => d.continent === c)
                            .map((d) => (
                              <option key={d.slug} value={d.slug}>
                                {d.name}
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                  </span>
                </li>
              )}
            </ul>
          </div>
          <fieldset className="flex flex-wrap items-end gap-3">
            <legend className="mb-2 text-[14px] font-semibold">费用口径</legend>
            <label className="text-[13px] text-ink-2">
              人数
              <select value={basis.people} onChange={(e) => costBasisStore.set({ ...basis, people: Number(e.target.value) })} className="field mt-1 !h-10 !w-24 !text-[14px]">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} 人
                  </option>
                ))}
              </select>
            </label>
            <span className="pb-2.5 text-ink-3" aria-hidden="true">
              ×
            </span>
            <label className="text-[13px] text-ink-2">
              天数
              <select value={basis.days} onChange={(e) => costBasisStore.set({ ...basis, days: Number(e.target.value) })} className="field mt-1 !h-10 !w-24 !text-[14px]">
                {Array.from({ length: 14 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} 天
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
        </div>
        <p className="meta mt-3">统一口径后，参考费用一行按“每人每天估算 × 人数 × 天数”计算；住宿价格分档按“每晚中位数 × 晚数（= 天数）”计算，不按人数分摊。缺数据的目的地显示“未收录”，不做推算。</p>
      </section>

      {/* P5-B2 结构化并排对比表区（含对比项不足态） */}
      <section data-block="P5-B2" aria-label="对比表" className="mt-6">
        {insufficient ? (
          <EmptyState
            icon={<GitCompareArrows size={22} aria-hidden="true" />}
            title={items.length ? `对比项不足：目前只选了${items[0].name}` : '对比项不足：还没有选择目的地'}
            actions={
              <>
                <Link to="/destinations" className="btn btn-primary">
                  去浏览目的地
                </Link>
                <Link to="/favorites" className="btn btn-secondary">
                  从我的收藏选取
                </Link>
              </>
            }
          >
            请至少再选择 {2 - items.length} 个同层级的城市目的地。可以用上方的“添加目的地”，或在浏览、搜索、收藏页点击“加入对比”。
          </EmptyState>
        ) : (
          <>
            {/* 桌面：并排表格 */}
            <div className="hidden overflow-x-auto rounded-[14px] border border-line bg-surface md:block">
              <table className="w-full table-fixed border-collapse text-left text-[14px] leading-relaxed">
                <caption className="sr-only">目的地对比表</caption>
                <colgroup>
                  <col className="w-[150px]" />
                  {items.map((d) => (
                    <col key={d.slug} />
                  ))}
                </colgroup>
                <thead>
                  <tr className="border-b border-line">
                    <td className="bg-mint/60 px-4 py-3 align-bottom text-[13px] font-semibold text-brand-900">对比字段</td>
                    {items.map((d) => (
                      <th key={d.slug} scope="col" className="px-4 py-4 align-top">
                        <DestinationCover d={d} className="aspect-[16/9] rounded-[10px]" sizes="400px" />
                        <div className="mt-3 flex items-start justify-between gap-2">
                          <div>
                            <span className="block text-[18px] font-bold">{d.name}</span>
                            <span className="meta font-normal">
                              {d.country} · {d.continent}
                            </span>
                          </div>
                          <label className="sr-only" htmlFor={`rep-${d.slug}`}>
                            替换{d.name}
                          </label>
                          <select
                            id={`rep-${d.slug}`}
                            value=""
                            onChange={(e) => e.target.value && replaceInCompare(d.slug, e.target.value)}
                            className="h-9 max-w-[96px] rounded-md border border-line-strong bg-surface px-2 text-[13px] font-normal text-ink-2"
                            disabled={!rest.length}
                          >
                            <option value="">替换为…</option>
                            {rest.map((r) => (
                              <option key={r.slug} value={r.slug}>
                                {r.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((row) => (
                    <tr key={row.key} className="align-top">
                      <th scope="row" className="bg-mint/60 px-4 py-3.5 text-[13px] font-semibold text-brand-900">
                        {row.label}
                      </th>
                      {items.map((d) => (
                        <td key={d.slug} className="px-4 py-3.5 text-ink-2">
                          {row.cell(d)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="bg-mint/60 px-4 py-3.5 text-[13px] font-semibold text-brand-900">
                      操作
                    </th>
                    {items.map((d) => (
                      <td key={d.slug} className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-2">
                          <Link to={`/destinations/${d.slug}`} state={from} className="btn btn-primary btn-sm">
                            查看详情
                          </Link>
                          <button type="button" onClick={() => removeFromCompare(d.slug)} className="btn btn-secondary btn-sm">
                            移除
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 手机：按字段分组，每组内各目的地并列（同一字段相邻，便于比较） */}
            <div className="space-y-4 md:hidden">
              <ul className={`grid gap-2 ${items.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {items.map((d) => (
                  <li key={d.slug} className="card overflow-hidden">
                    <DestinationCover d={d} className="aspect-[4/3]" sizes="200px" />
                    <div className="p-2.5">
                      <p className="text-[15px] font-bold">{d.name}</p>
                      <div className="mt-2 flex flex-col gap-1.5">
                        <Link to={`/destinations/${d.slug}`} state={from} className="btn btn-primary btn-sm !px-2 !text-[13px]">
                          查看详情
                        </Link>
                        <button type="button" onClick={() => removeFromCompare(d.slug)} className="btn btn-secondary btn-sm !px-2 !text-[13px]">
                          移除
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {rows.map((row) => (
                <section key={row.key} className="card overflow-hidden">
                  <h3 className="bg-mint/70 px-4 py-2 text-[13px] font-semibold text-brand-900">{row.label}</h3>
                  <dl className="divide-y divide-line">
                    {items.map((d) => (
                      <div key={d.slug} className="px-4 py-3">
                        <dt className="text-[13px] font-semibold">{d.name}</dt>
                        <dd className="mt-1 text-[14px] leading-relaxed text-ink-2">{row.cell(d)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
