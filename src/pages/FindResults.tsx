import { Link } from 'react-router-dom'
import { ChevronDown, CircleCheck, CircleDashed, CircleMinus, MessageSquareText, Pencil, SearchX } from 'lucide-react'
import { findStore, openFeedback } from '../lib/store'
import { evidenceText, recommend, type Reason } from '../lib/recommend'
import { sources } from '../data/sources'
import { DestinationCover } from '../components/DestinationCover'
import { CompareButton, FavoriteButton } from '../components/Actions'
import { EmptyState, PageHeader, ThemeTags } from '../components/ui'
import { LoadMore } from '../components/ListControls'
import { useDocumentTitle, useFromState, usePageQuery } from '../lib/nav'

function ReasonRow({ r }: { r: Reason }) {
  const icon =
    r.status === 'hit' ? (
      <CircleCheck size={17} className="text-brand" aria-label="命中" />
    ) : r.status === 'miss' ? (
      <CircleMinus size={17} className="text-ink-3" aria-label="未命中" />
    ) : (
      <CircleDashed size={17} className="text-accent-700" aria-label="资料不足" />
    )
  return (
    <li className="flex gap-2.5 py-2">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 text-[14px] leading-relaxed">
        <span className="font-semibold text-ink">{r.label}</span>
        <span className="text-ink-2">：{r.detail}</span>
        {r.evidence && (
          <span className="mt-0.5 block text-[13px] text-ink-3">
            依据 {r.evidence.sourceId && sources[r.evidence.sourceId] ? `${r.evidence.sourceId}${evidenceText(r.evidence)} · ${sources[r.evidence.sourceId].org}` : `${evidenceText(r.evidence)} · Wikidata 景点类型`}
          </span>
        )}
        {r.source && (
          <span className="mt-0.5 block text-[13px] text-ink-3">
            数据来源：
            <a href={r.source.url} target="_blank" rel="noreferrer" className="link">
              {r.source.name}
            </a>
          </span>
        )}
      </div>
    </li>
  )
}

function RecommendationBasis({ reasons }: { reasons: Reason[] }) {
  if (!reasons.length) return null
  const counts = { hit: 0, miss: 0, 'missing-data': 0 }
  for (const r of reasons) if (!r.supplementary) counts[r.status]++
  const summary = [
    counts.hit && `${counts.hit} 项符合`,
    counts.miss && `${counts.miss} 项不符合`,
    counts['missing-data'] && `${counts['missing-data']} 项资料不足`,
  ].filter(Boolean).join(' · ')
  return (
    <details className="group relative z-10 col-span-full border-t border-line px-5 md:px-6">
      <summary className="flex min-h-14 items-center gap-3 py-2 text-sm">
        <span className="shrink-0 font-semibold text-brand">推荐依据</span>
        <span>{summary}</span>
        <ChevronDown size={17} aria-hidden="true" className="ml-auto shrink-0 text-brand group-open:rotate-180" />
      </summary>
      <ul className="mb-4 divide-y divide-line rounded-md bg-page px-4 py-1">
        {reasons.map((r, i) => <ReasonRow key={i} r={r} />)}
      </ul>
    </details>
  )
}

/** P1.1 推荐结果 */
export default function FindResults() {
  useDocumentTitle('推荐结果')
  const { submitted } = findStore.use()
  const from = useFromState()
  const { params, update } = usePageQuery()
  const visible = Math.max(10, Number(params.get('n')) || 10)

  if (!submitted)
    return (
      <div className="container-page">
        <PageHeader title="推荐结果" />
        <EmptyState title="还没有提交旅行条件" actions={<Link to="/find" className="btn btn-primary">去填写条件</Link>}>
          推荐结果根据“帮我找目的地”页面填写的条件生成。
        </EmptyState>
      </div>
    )

  const { candidates, noMatch, uncoveredThemes } = recommend(submitted)
  const chips = [
    submitted.budget && `旅行预算 ${submitted.budget} 元/人`,
    submitted.days && `旅行天数 ${submitted.days === '15' ? '15 天及以上' : `${submitted.days} 天`}`,
    submitted.month && `出行月份 ${submitted.month} 月`,
  ].filter(Boolean)
  const full = candidates.filter((c) => c.level === 'full').length

  return (
    <div className="container-page">
      {/* P1.1-B1 已选条件摘要与“修改条件”栏 */}
      <section data-block="P1.1-B1">
        <PageHeader
          title="推荐结果"
          lead={
            noMatch
              ? '没有目的地命中所选兴趣标签。'
              : !submitted.themes.length && !submitted.month && (!submitted.budget || !submitted.days)
                ? `列出全部 ${candidates.length} 个目的地。填写预算和天数后，可以比较全程参考费用。`
                : full
                  ? `${candidates.length} 个候选目的地，其中 ${full} 个符合所有可核对的条件。`
                  : `没有完全符合的目的地，以下 ${candidates.length} 个按匹配程度排列。`
          }
        />
        <div className="card flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between md:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14px] font-semibold">{chips.length || submitted.themes.length ? '已选条件' : '暂未设置旅行条件'}</span>
            {chips.map((c) => (
              <span key={c} className="rounded-full border border-line-strong px-2.5 py-1 text-[13px] text-ink-2">
                {c}
              </span>
            ))}
            <ThemeTags themes={submitted.themes} />
          </div>
          <Link to="/find" className="btn btn-secondary shrink-0">
            <Pencil size={16} aria-hidden="true" />
            修改条件
          </Link>
        </div>
        {(submitted.budget || submitted.days || submitted.month) && (
          <p className="meta mt-2.5">
            费用和适宜月份均为估算。展开“推荐依据”可查看匹配情况和资料来源，资料不足的条件不计入评分。
          </p>
        )}
      </section>

      {/* P1.1-B2 候选目的地推荐卡片列表区（含推荐无结果的页内状态） */}
      <section data-block="P1.1-B2" aria-label="候选目的地" className="mt-8">
        {noMatch ? (
          <EmptyState
            icon={<SearchX size={22} aria-hidden="true" />}
            title={`已收录的目的地中没有与“${submitted.themes.join('、')}”对应的资料`}
            actions={
              <>
                <Link to="/find" className="btn btn-secondary">
                  修改条件
                </Link>
                {uncoveredThemes.includes('户外体验') && (
                  <Link to={`/attractions?theme=${encodeURIComponent('户外体验')}`} className="btn btn-primary">
                    浏览“户外体验”景点
                  </Link>
                )}
                <Link to="/attractions" className="btn btn-secondary">
                  浏览景点
                </Link>
              </>
            }
          >
            目的地的旅行主题来自小组素材摘句或依据收录景点类型推导。可以换一个兴趣标签；如果更关心具体景观，可以到景点库按景观类型浏览。
          </EmptyState>
        ) : (
          <ol className="space-y-4">
            {candidates.slice(0, visible).map((c, idx) => (
              <li key={c.item.slug} className="card card-link grid overflow-hidden md:grid-cols-[32%_minmax(0,1fr)]">
                <div className="relative">
                  <DestinationCover d={c.item} className="aspect-[16/10] md:absolute md:inset-0 md:aspect-auto" sizes="(min-width: 768px) 370px, 100vw" />
                </div>
                <div className="flex flex-col gap-3 p-5 md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="meta">
                        候选 {idx + 1}
                        {c.level === 'full' && <span className="ml-2 font-semibold text-brand">符合全部可核对条件</span>}
                        {c.level === 'partial' && ' · 有条件未满足'}
                      </p>
                      <h2 className="mt-0.5 font-display text-[26px] leading-tight md:text-[30px]">
                        <Link to={`/destinations/${c.item.slug}`} state={from} className="after:absolute after:inset-0 after:content-['']">
                          {c.item.name}
                        </Link>
                        <span className="ml-2 text-[14px] font-normal text-ink-3">
                          {c.item.country} · {c.item.continent}
                        </span>
                      </h2>
                    </div>
                    <ThemeTags themes={c.item.themes.map((t) => t.theme)} />
                  </div>
                  <p className="line-clamp-2 text-[15px] text-ink-2">{c.item.summary}</p>
                  <dl className="grid gap-1 text-[14px] sm:grid-cols-[auto_1fr] sm:gap-x-4">
                    {(c.item.food || c.item.attractions.length > 0) && (
                      <>
                        <dt className="font-semibold">特色体验</dt>
                        <dd className="text-ink-2">
                          {[c.item.food && `${c.item.food.name}（${c.item.food.kind}）`, c.item.attractions.length && `关联景点 ${c.item.attractions.length} 处`].filter(Boolean).join('；')}
                        </dd>
                      </>
                    )}
                    <dt className="font-semibold">参考费用</dt>
                    <dd className={c.item.cost ? 'text-ink-2' : 'text-ink-3'}>
                      {c.item.cost
                        ? c.tripCost
                          ? `每人 ${c.tripCost.days} 天约 ${c.tripCost.low.toLocaleString('zh-CN')}–${c.tripCost.high.toLocaleString('zh-CN')} 元（估算）`
                          : `每人每天约 ${c.item.cost.dailyLow}–${c.item.cost.dailyHigh} 元（估算）`
                        : '尚未收录'}
                    </dd>
                  </dl>
                  <div className="relative z-10 mt-auto flex flex-wrap gap-2 pt-1 max-sm:[&_.btn]:px-2">
                    <Link to={`/destinations/${c.item.slug}`} state={from} className="btn btn-primary btn-sm">
                      查看详情
                    </Link>
                    <CompareButton slug={c.item.slug} />
                    <FavoriteButton type="destination" id={c.item.slug} name={c.item.name} />
                  </div>
                </div>
                <RecommendationBasis reasons={c.reasons} />
              </li>
            ))}
          </ol>
        )}
        {!noMatch && candidates.length > visible && (
          <LoadMore shown={visible} total={candidates.length} onMore={() => update({ n: String(visible + 10) })} unit="个目的地" />
        )}
      </section>

      {/* P1.1-B3 独立反馈触发条：与“修改条件”分开 */}
      <section data-block="P1.1-B3" className="card mt-8 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="t-h3 !text-[18px]">这次的推荐结果对你有帮助吗？</h2>
          <p className="mt-0.5 text-[14px] text-ink-2">反馈单独记录，不会重置当前结果。要调整条件，请用上方的“修改条件”。</p>
        </div>
        <button type="button" onClick={() => openFeedback('推荐结果')} className="btn btn-secondary shrink-0">
          <MessageSquareText size={16} aria-hidden="true" />
          提交反馈
        </button>
      </section>
    </div>
  )
}
