import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { CloudCheck, Eye, EyeOff, Loader2, X } from 'lucide-react'
import { loginAccount, registerAccount } from '../lib/auth'
import { closeAuth, useCompare, useFavorites, type AuthDialogMode } from '../lib/store'

/** 账户登录 / 注册弹窗：简单用户名密码即可跨设备同步收藏、对比列表与反馈记录 */
export function AuthDialog({ initialMode = 'login' }: { initialMode?: AuthDialogMode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<AuthDialogMode>(initialMode)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const guestFavCount = useFavorites().length
  const guestCompareCount = useCompare().length

  useEffect(() => {
    setMode(initialMode)
    setError('')
  }, [initialMode])

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const name = username.trim()
    if (name.length < 2 || name.length > 24) {
      setError('用户名长度需为 2–24 个字符（支持中文、字母、数字及 _ - .）')
      return
    }
    if (password.length < 6) {
      setError('密码长度至少需要 6 位')
      return
    }
    if (mode === 'register' && password !== confirm) {
      setError('两次输入的密码不一致')
      return
    }
    setBusy(true)
    const res =
      mode === 'register' ? await registerAccount(name, password) : await loginAccount(name, password)
    setBusy(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    closeAuth()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="auth-dialog-title"
      className="travel-dialog auth-dialog"
      onCancel={closeAuth}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuth()
      }}
    >
      <div className="dialog-top">
        <div>
          <h2 id="auth-dialog-title">
            {mode === 'login' ? '登录此程' : '创建此程账号'}
          </h2>
          <p className="mt-1 text-[13.5px] text-ink-3">
            跨设备云端保存你的收藏、目的地对比与反馈记录
          </p>
        </div>
        <button type="button" aria-label="关闭登录窗口" onClick={closeAuth}>
          <X size={18} />
        </button>
      </div>

      <div className="auth-tabs" role="tablist" aria-label="登录或注册">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => {
            setMode('login')
            setError('')
          }}
        >
          登录账号
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => {
            setMode('register')
            setError('')
          }}
        >
          注册新账号
        </button>
      </div>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="auth-username" className="field-label">
            用户名
          </label>
          <input
            id="auth-username"
            type="text"
            className="field"
            autoComplete="username"
            autoFocus
            required
            maxLength={24}
            placeholder="2–24 位中文、字母或数字"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={busy}
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="field-label">
            密码
          </label>
          <div className="relative">
            <input
              id="auth-password"
              type={showPwd ? 'text' : 'password'}
              className="field pr-11"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              maxLength={128}
              placeholder="至少 6 位字符"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
            />
            <button
              type="button"
              className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:bg-paper-2 hover:text-ink"
              aria-label={showPwd ? '隐藏密码' : '显示密码'}
              onClick={() => setShowPwd((v) => !v)}
            >
              {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {mode === 'register' && (
          <div>
            <label htmlFor="auth-confirm" className="field-label">
              确认密码
            </label>
            <input
              id="auth-confirm"
              type={showPwd ? 'text' : 'password'}
              className="field"
              autoComplete="new-password"
              required
              minLength={6}
              maxLength={128}
              placeholder="请再次输入密码"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={busy}
            />
          </div>
        )}

        {(guestFavCount > 0 || guestCompareCount > 0) && (
          <p className="flex items-start gap-2 rounded-md bg-mint px-3.5 py-2.5 text-[13px] text-brand-900">
            <CloudCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-brand" />
            <span>
              当前浏览器中的
              {guestFavCount > 0 ? ` ${guestFavCount} 项收藏` : ''}
              {guestFavCount > 0 && guestCompareCount > 0 ? '与' : ''}
              {guestCompareCount > 0 ? ` ${guestCompareCount} 个对比目的地` : ''}
              将在{mode === 'register' ? '注册' : '登录'}后自动合并保存至账号。
            </span>
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-md border border-[#e6b4a6] bg-[#fdf1ee] px-3.5 py-2.5 text-[13.5px] font-medium text-[#9f3317]">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn btn-primary w-full">
          {busy && <Loader2 size={16} aria-hidden="true" className="animate-spin" />}
          <span>{mode === 'login' ? '立即登录' : '注册并登录'}</span>
        </button>
      </form>

      <p className="mt-4 text-center text-[12.5px] text-ink-3">
        密码经加盐哈希加密保存，仅用于同步你的旅行清单；不登录也可继续使用本机收藏。
      </p>
    </dialog>
  )
}
