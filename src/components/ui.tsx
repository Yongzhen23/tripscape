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

/** 一级页面标题区：中文衬线主标 + 英文斜体副标 + 导语（层级：label → h1 → lead） */
export function PageHeader({ title, en, lead, eyebrow, children }: { title: string; en?: string; lead?: ReactNode; eyebrow?: string; children?: ReactNode }) {
  return (
    <div className="pt-14 pb-10 md:pt-20 md:pb-12">
      {eyebrow && <p className="t-label mb-4">{eyebrow}</p>}
      <h1 className="t-h1 enter">
        {title}
        {en && <span className="t-en ml-3 block text-[0.42em] md:ml-4 md:inline">{en}</span>}
      </h1>
      {lead && <p className="t-lead enter-2 mt-5 max-w-[42em]">{lead}</p>}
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

/** 页内空状态 / 提示（无搜索结果、空收藏、对比项不足）：编辑型排版，不用图标圆片 */
export function EmptyState({ icon, title, children, actions }: { icon?: ReactNode; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="border-y border-line-strong py-12 md:py-16">
      {icon && <div className="mb-5 text-ink-3 [&_svg]:size-6">{icon}</div>}
      <h3 className="t-h2 max-w-[20em]">{title}</h3>
      {children && <div className="t-lead mt-4 max-w-[38em]">{children}</div>}
      {actions && <div className="mt-8 flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

/** 资料未收录的说明行（灰色，带图标，不只靠颜色） */
export function MissingNote({ children }: { children: ReactNode }) {
  return <p className="text-sm text-ink-3">{children}</p>
}
