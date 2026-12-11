import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { SearchBox } from '../components/SearchBox'
import { useDocumentTitle } from '../lib/nav'

/** 404：地址不存在或对象未收录 */
export default function NotFound({ what }: { what?: string }) {
  useDocumentTitle('页面不存在')
  return (
    <div className="container-page py-16 md:py-24">
      <div className="max-w-[620px]">
        <span className="grid size-12 place-items-center rounded-full bg-mint text-brand">
          <Compass size={24} aria-hidden="true" />
        </span>
        <p className="meta mt-5 text-[13px]">404</p>
        <h1 className="mt-1 text-[28px] font-bold">{what ? `没有找到这个${what}` : '这个页面不存在'}</h1>
        <p className="mt-3 text-[15px] text-ink-2">地址可能输错了，或者该内容尚未收录。可以搜索名称，或从下面的入口重新开始。</p>
        <SearchBox className="mt-6 max-w-[460px]" />
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/" className="btn btn-primary">
            返回首页
          </Link>
          <Link to="/destinations" className="btn btn-secondary">
            浏览目的地
          </Link>
          <Link to="/attractions" className="btn btn-secondary">
            浏览景点
          </Link>
        </div>
      </div>
    </div>
  )
}
