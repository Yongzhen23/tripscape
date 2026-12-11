import { Component, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CloudOff, RotateCw } from 'lucide-react'

/** 加载失败（页面状态）：在原页面主体区说明原因，提供“重新加载”与“返回首页” */
export function LoadErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="container-page py-16" role="alert">
      <div className="card flex max-w-[640px] flex-col items-start gap-3 p-8">
        <div className="grid size-11 place-items-center rounded-full bg-accent-50 text-accent-700">
          <CloudOff size={22} aria-hidden="true" />
        </div>
        <h1 className="text-[22px] font-bold">页面内容加载失败</h1>
        <p className="text-[15px] text-ink-2">暂时无法获取这部分内容，可能是网络波动或文件更新导致。已收藏和加入对比的内容保存在本机，不会丢失。</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" onClick={onRetry ?? (() => window.location.reload())} className="btn btn-primary">
            <RotateCw size={16} aria-hidden="true" />
            重新加载
          </button>
          <Link to="/" className="btn btn-secondary">
            返回首页
          </Link>
        </div>
      </div>
    </div>
  )
}

/** 页面组件（按路由懒加载）出错或加载失败时，在原页内显示加载失败状态 */
export class PageErrorBoundary extends Component<{ children: ReactNode; resetKey: string }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  componentDidUpdate(prev: { resetKey: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: false })
  }
  render() {
    if (this.state.error) return <LoadErrorState onRetry={() => window.location.reload()} />
    return this.props.children
  }
}
