import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CloudAlert, CloudCheck, GitCompareArrows, Heart, Loader2, LogOut, User } from 'lucide-react'
import { logoutAccount, syncNow, useAuth } from '../lib/auth'
import { openAuth, useCompare, useFavorites } from '../lib/store'

/** 顶部导航栏账户入口：未登录显示“登录”按钮，已登录展示用户名与云端同步状态浮层 */
export function AccountMenu() {
  const { ready, available, user, syncStatus } = useAuth()
  const favCount = useFavorites().length
  const compareCount = useCompare().length
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) setOpen(false)
    }
    document.addEventListener('click', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (ready && !available) return null

  if (!user) {
    return (
      <button
        type="button"
        className="account-trigger"
        aria-label="登录或注册账号"
        aria-haspopup="dialog"
        onClick={() => openAuth('login')}
      >
        <User size={17} aria-hidden="true" />
        <span>登录</span>
      </button>
    )
  }

  const initial = Array.from(user.username)[0]?.toUpperCase() || 'U'

  return (
    <div
      ref={rootRef}
      className={`account-menu ${open ? 'expanded' : ''}`}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setOpen(false)
      }}
    >
      <button
        type="button"
        className="account-trigger is-signed-in"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`当前账号 ${user.username}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="account-avatar" aria-hidden="true">
          {initial}
        </span>
        <span className="account-name">{user.username}</span>
      </button>

      <div className="account-popover" role="menu" aria-label="账号菜单">
        <div className="border-b border-line pb-3">
          <p className="truncate font-display text-[17px] font-semibold text-ink">{user.username}</p>
          <div className="mt-1 flex items-center gap-1.5 text-[12px] text-ink-3">
            {syncStatus === 'saving' ? (
              <>
                <Loader2 size={13} className="animate-spin text-brand" aria-hidden="true" />
                <span>正在同步至云端…</span>
              </>
            ) : syncStatus === 'error' ? (
              <button
                type="button"
                onClick={syncNow}
                className="inline-flex items-center gap-1 font-medium text-[#a33b1d] underline underline-offset-2"
              >
                <CloudAlert size={13} aria-hidden="true" />
                <span>同步异常，点此重试</span>
              </button>
            ) : (
              <>
                <CloudCheck size={13} className="text-brand" aria-hidden="true" />
                <span>收藏与对比已云端同步</span>
              </>
            )}
          </div>
        </div>

        <div className="py-2 text-[14px]">
          <Link
            to="/favorites"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="account-pop-item"
          >
            <Heart size={15} aria-hidden="true" className="text-brand" />
            <span>我的收藏</span>
            <span className="ml-auto text-xs text-ink-3 tabular-nums">{favCount}</span>
          </Link>
          <Link
            to="/compare"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="account-pop-item"
          >
            <GitCompareArrows size={15} aria-hidden="true" className="text-brand" />
            <span>目的地对比</span>
            <span className="ml-auto text-xs text-ink-3 tabular-nums">{compareCount}/3</span>
          </Link>
        </div>

        <div className="border-t border-line pt-2">
          <button
            type="button"
            role="menuitem"
            className="account-pop-item w-full text-[#9f3b1e] hover:bg-[#fdf1ee]"
            onClick={() => {
              setOpen(false)
              void logoutAccount()
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            <span>退出登录</span>
          </button>
        </div>
      </div>
    </div>
  )
}
