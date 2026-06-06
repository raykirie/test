import { useCallback, useEffect, useRef, useState } from 'react'

export type SelectOption = { value: string; label: string }

type Props = {
  options: SelectOption[]
  value: string
  onChange: (value: string) => void
  label?: string
  placeholder?: string
  className?: string
  id?: string
  'aria-label'?: string
  size?: 'sm' | 'md'
}

export function CustomSelect({
  options,
  value,
  onChange,
  placeholder = 'Выберите…',
  className = '',
  id,
  'aria-label': ariaLabel,
  size = 'md',
}: Props) {
  const [open, setOpen] = useState(false)
  const [focused, setFocused] = useState(-1)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const selected = options.find((o) => o.value === value)

  const close = useCallback(() => {
    setOpen(false)
    setFocused(-1)
  }, [])

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close()
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open, close])

  useEffect(() => {
    if (!open || focused < 0) return
    const el = listRef.current?.children[focused] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest' })
  }, [open, focused])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        setOpen(true)
        setFocused(Math.max(0, options.findIndex((o) => o.value === value)))
      }
      return
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setFocused((i) => (i + 1) % options.length)
        break
      case 'ArrowUp':
        e.preventDefault()
        setFocused((i) => (i - 1 + options.length) % options.length)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (focused >= 0 && focused < options.length) {
          onChange(options[focused].value)
        }
        close()
        break
      case 'Escape':
        e.preventDefault()
        close()
        break
      case 'Tab':
        close()
        break
    }
  }

  return (
    <div
      ref={wrapRef}
      className={`cselect cselect--${size}${open ? ' cselect--open' : ''} ${className}`}
    >
      <button
        type="button"
        id={id}
        className="cselect__trigger"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        onClick={() => {
          if (open) close()
          else {
            setOpen(true)
            setFocused(Math.max(0, options.findIndex((o) => o.value === value)))
          }
        }}
        onKeyDown={onKeyDown}
      >
        <span className="cselect__value">{selected?.label ?? placeholder}</span>
        <svg className="cselect__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
      {open && (
        <div className="cselect__dropdown" role="listbox" ref={listRef}>
          {options.map((opt, i) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              className={`cselect__option${opt.value === value ? ' cselect__option--selected' : ''}${i === focused ? ' cselect__option--focused' : ''}`}
              onMouseEnter={() => setFocused(i)}
              onClick={() => {
                onChange(opt.value)
                close()
              }}
            >
              {opt.value === value && (
                <svg className="cselect__check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
