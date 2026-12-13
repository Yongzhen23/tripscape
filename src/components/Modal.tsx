import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** 挂载时进入顶层；浏览器负责焦点约束、Esc 和关闭后还原焦点。 */
export function Modal({ titleId, close, className, children }: {
  titleId: string
  close: () => void
  className: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={close}
      className={className}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const box = event.currentTarget.getBoundingClientRect()
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close()
      }}
    >
      {children}
    </dialog>
  )
}
