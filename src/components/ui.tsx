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

/** 一级页面标题区 */
export function PageHeader({ title, lead, eyebrow, children }: { title: string; lead?: ReactNode; eyebrow?: string; children?: ReactNode }) {
  return (
    <div className="pt-8 pb-6 md:pt-12 md:pb-8">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="text-[26px] leading-[1.3] font-bold md:text-[30px]">{title}</h1>
      {lead && <p className="mt-3 max-w-[46em] text-[15px] text-ink-2 md:text-base">{lead}</p>}
      {children}
    </div>
  )
}

/** 模块标题（H2） */
export function SectionTitle({ id, title, aside, sub }: { id?: string; title: string; aside?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <h2 id={id} className="text-[19px] leading-[1.4] font-bold md:text-[20px]">
          {title}
        </h2>
        {sub && <p className="mt-1 text-sm text-ink-2">{sub}</p>}
      </div>
      {aside}
    </div>
  )
}

/** 面包屑：表示结构位置（与“返回来源”分开呈现） */
export function Breadcrumb({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="面包屑" className="text-[13px] text-ink-3">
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
export function Credit({ photo, className = '' }: { photo: Photo; className?: string }) {
  return (
    <p className={`meta ${className}`}>
      <a href={photo.pageUrl} target="_blank" rel="noreferrer" className="hover:text-ink-2 hover:underline underline-offset-2">
        {photo.work}
      </a>
      {' · '}
      {photo.author}
      {' · '}Wikimedia Commons{' · '}
      <a href={photo.licenseUrl} target="_blank" rel="noreferrer license" className="underline underline-offset-2 hover:text-ink-2">
        {photo.license}
      </a>
    </p>
  )
}

/** 页内空状态 / 提示（无搜索结果、空收藏、对比项不足） */
export function EmptyState({ icon, title, children, actions }: { icon?: ReactNode; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="card flex flex-col items-start gap-3 px-6 py-8 md:px-10 md:py-10">
      {icon && <div className="grid size-11 place-items-center rounded-full bg-mint text-brand">{icon}</div>}
      <h3 className="text-[17px] font-bold">{title}</h3>
      {children && <div className="max-w-[40em] text-[15px] text-ink-2">{children}</div>}
      {actions && <div className="mt-1 flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** 资料未收录的说明行（灰色，带图标，不只靠颜色） */
export function MissingNote({ children }: { children: ReactNode }) {
  return <p className="text-sm text-ink-3">{children}</p>
}
