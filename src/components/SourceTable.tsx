import { ExternalLink, MessageSquareText } from 'lucide-react'
import { sources } from '../data/sources'
import { openFeedback } from '../lib/store'

/**
 * 信息来源、更新与反馈（P2.1-B10、P3.1-B8 共用，两类详情页位置与措辞一致）
 * 信息来源 = 作者或提供机构 + 来源链接；更新时间 = 来源更新日期（来源未标注时如实写明，不以查阅日期代替）；使用许可。
 */
export function SourceTable({ ids, page, extra }: { ids: { id: string; role: string }[]; page: string; extra?: React.ReactNode }) {
  const accessed = Array.from(new Set(ids.map((x) => sources[x.id].accessed)))
  return (
    <div>
      <div className="overflow-x-auto rounded-[12px] border border-line bg-surface">
        <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
          <caption className="sr-only">本页使用的素材及其来源、更新时间和使用许可</caption>
          <thead className="bg-mint/70 text-[13px] text-brand-900">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">素材</th>
              <th scope="col" className="px-4 py-2.5 font-semibold">信息来源</th>
              <th scope="col" className="px-4 py-2.5 font-semibold whitespace-nowrap">更新时间</th>
              <th scope="col" className="px-4 py-2.5 font-semibold">使用许可</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ids.map(({ id, role }) => {
              const s = sources[id]
              return (
                <tr key={id} className="align-top">
                  <td className="px-4 py-3">
                    <span className="block font-medium">{role}</span>
                    <span className="meta tabular-nums">
                      {id} · {s.contentType}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block">{s.org}</span>
                    <a href={s.url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1 text-[13px] break-all">
                      {s.sourceTitle}
                      <ExternalLink size={12} aria-label="（站外链接）" className="shrink-0" />
                    </a>
                    {s.author && <span className="meta block">作者：{s.author}</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-ink-2">{s.updated ?? <span className="text-ink-3">来源未标注</span>}</td>
                  <td className="px-4 py-3 text-ink-2">
                    {s.licenseUrl ? (
                      <a href={s.licenseUrl} target="_blank" rel="noreferrer license" className="link">
                        {s.license}
                      </a>
                    ) : (
                      s.license
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="meta mt-2.5">
        “更新时间”取自来源页标注的更新日期；以上来源均未标注，因此写作“来源未标注”。小组查阅日期为 {accessed.join('、')}，不作为更新时间使用。开放时间、票价、交通安排等容易变化的信息请以官方页面为准。
      </p>
      {extra}
      <div className="mt-5 flex flex-col gap-3 rounded-[12px] bg-page p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-ink-2">发现信息有误，或与官方页面不一致？</p>
        <button type="button" onClick={() => openFeedback(page)} className="btn btn-secondary shrink-0">
          <MessageSquareText size={16} aria-hidden="true" />
          提交反馈
        </button>
      </div>
    </div>
  )
}
