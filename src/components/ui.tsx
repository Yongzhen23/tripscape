import { Link } from 'react-router-dom'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Photo } from '../data/types'
import { landscapePath } from '../data/vocabulary'

/** 旅行主题标签（薄荷底） */
export function ThemeTags({ themes, className = '' }: { themes: string[]; className?: string }) {
  if (!themes.length) return null
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="旅行主题">
      {themes.map((t) => (
        <li key={t} className="tag tag-theme">
          {t}
        </li>
      ))}
    </ul>
  )
}

/** 景观类型标签（描边），title 中给出完整层级 */
export function LandscapeTags({ types, className = '' }: { types: string[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="景观类型">
      {types.map((t) => (
        <li key={t} className="tag tag-landscape" title={landscapePath(t).join(' › ')}>
          {t}
        </li>
      ))}
    </ul>
  )
}

/** 一级页面标题：区块编号留在 data-block，正文直接说明能做什么。 */
export function PageHeader({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pt-8 pb-6 md:pt-11 md:pb-8">
      <div>
        <h1 className="t-h1 enter">{title}</h1>
        {lead && <p className="enter-2 mt-2 max-w-[46em] text-[15px] text-ink-2">{lead}</p>}
      </div>
      {children}
    </div>
  )
}

/** 模块标题（H2）：衬线中文 + 可选英文副标，右侧放链接 */
export function SectionTitle({ id, title, en, aside, sub }: { id?: string; title: string; en?: string; aside?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-line-strong pt-6">
      <div>
        <h2 id={id} className="t-h2">
          {title}
          {en && <span className="t-en ml-3 text-[0.5em]">{en}</span>}
        </h2>
        {sub && <p className="t-small mt-2 text-ink-2">{sub}</p>}
      </div>
      {aside}
    </div>
  )
}

/** 面包屑：表示结构位置（与“返回来源”分开呈现） */
export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="面包屑" className="t-meta">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight size={14} aria-hidden="true" className="text-ink-3/70" />}
            {it.to ? (
              <Link to={it.to} className="hover:text-ink hover:underline underline-offset-2">
                {it.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink-2">
                {it.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="btn btn-quiet btn-sm -ml-3 gap-1.5 text-ink-2">
      <ArrowLeft size={16} aria-hidden="true" />
      返回{label}
    </button>
  )
}

/** 图片署名：作品名 · 作者 · Wikimedia Commons · 许可（链接到许可） */
export function Credit({ photo, className = '' }: { photo: Pick<Photo, 'pageUrl' | 'work' | 'author' | 'license'> & { licenseUrl: string | null }; className?: string }) {
  return (
    <p className={`meta ${className}`}>
      <a href={photo.pageUrl} target="_blank" rel="noreferrer" className="hover:text-ink-2 hover:underline underline-offset-2">
        {photo.work}
      </a>
      {' · '}
      {photo.author}
      {' · '}Wikimedia Commons{' · '}
      {photo.licenseUrl ? (
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer license" className="underline underline-offset-2 hover:text-ink-2">{photo.license}</a>
      ) : photo.license}
    </p>
  )
}

/** 页内空状态 / 提示（无搜索结果、空收藏、对比项不足） */
export function EmptyState({ icon, title, children, actions }: { icon?: ReactNode; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-5 py-12 text-center md:py-16">
      {icon && <div className="mb-5 grid size-14 place-items-center rounded-full bg-mint text-brand [&_svg]:size-6">{icon}</div>}
      <h2 className="t-h3 max-w-[32em]">{title}</h2>
      {children && <div className="mt-3 max-w-[38em] text-[15px] [&_ul]:justify-center">{children}</div>}
      {actions && <div className="mt-7 flex flex-wrap justify-center gap-2.5">{actions}</div>}
    </div>
  )
}

/** 资料未收录的说明行（灰色，带图标，不只靠颜色） */
export function MissingNote({ children }: { children: ReactNode }) {
  return <p className="text-sm text-ink-3">{children}</p>
}
