import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export type ContextMenuItem = {
  label: string
  icon?: ReactNode
  disabled?: boolean
  danger?: boolean
  onClick: () => void
}

type Props = {
  x: number
  y: number
  items: ContextMenuItem[]
  onClose: () => void
}

export function ContextMenu({ x, y, items, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x, y })

  useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) {
      setPos({ x, y })
      return
    }
    const rect = el.getBoundingClientRect()
    const pad = 8
    let nx = x
    let ny = y
    if (nx + rect.width > window.innerWidth - pad) nx = window.innerWidth - rect.width - pad
    if (ny + rect.height > window.innerHeight - pad) ny = window.innerHeight - rect.height - pad
    if (nx < pad) nx = pad
    if (ny < pad) ny = pad
    setPos({ x: nx, y: ny })
  }, [x, y, items])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return
      onClose()
    }
    const t = window.setTimeout(() => document.addEventListener('mousedown', onPointer), 0)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('mousedown', onPointer)
    }
  }, [onClose])

  return (
    <div
      ref={rootRef}
      className="context-menu"
      role="menu"
      style={{ left: pos.x, top: pos.y }}
    >
      {items.map((item, i) => (
        <button
          key={i}
          type="button"
          role="menuitem"
          className={`context-menu__item${item.danger ? ' context-menu__item--danger' : ''}`}
          disabled={item.disabled}
          onClick={() => {
            if (item.disabled) return
            item.onClick()
            onClose()
          }}
        >
          {item.icon ? (
            <span className="context-menu__icon" aria-hidden>
              {item.icon}
            </span>
          ) : null}
          <span className="context-menu__label">{item.label}</span>
        </button>
      ))}
    </div>
  )
}
