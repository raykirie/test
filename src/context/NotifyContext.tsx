import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type NotifyVariant = 'info' | 'success' | 'error'

type ToastItem = { id: string; message: string; variant: NotifyVariant; exiting: boolean }

const NotifyCtx = createContext<{
  notify: (message: string, variant?: NotifyVariant) => void
  dismiss: (id: string) => void
} | null>(null)

const TOAST_MS = 6000
const EXIT_MS = 320

const ICONS: Record<NotifyVariant, React.ReactNode> = {
  info: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
    </svg>
  ),
  success: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  error: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  ),
}

export function NotifyProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    const t = timers.current.get(id)
    if (t) clearTimeout(t)
    timers.current.delete(id)
    setToasts((list) =>
      list.map((x) => (x.id === id ? { ...x, exiting: true } : x)),
    )
    setTimeout(() => {
      setToasts((list) => list.filter((x) => x.id !== id))
    }, EXIT_MS)
  }, [])

  const notify = useCallback(
    (message: string, variant: NotifyVariant = 'info') => {
      const id = crypto.randomUUID()
      setToasts((list) => [...list, { id, message, variant, exiting: false }])
      const tid = setTimeout(() => dismiss(id), TOAST_MS)
      timers.current.set(id, tid)
    },
    [dismiss],
  )

  return (
    <NotifyCtx.Provider value={{ notify, dismiss }}>
      {children}
      <div className="toast-host" aria-live="polite" aria-relevant="additions">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`toast toast--${t.variant}${t.exiting ? ' toast--exit' : ''}`}
          >
            <span className={`toast__icon toast__icon--${t.variant}`}>{ICONS[t.variant]}</span>
            <div className="toast__body">
              <p className="toast__text">{t.message}</p>
              <div className="toast__progress">
                <div
                  className="toast__progress-bar"
                  style={{ animationDuration: `${TOAST_MS}ms` }}
                />
              </div>
            </div>
            <button
              type="button"
              className="toast__close"
              aria-label="Закрыть уведомление"
              onClick={() => dismiss(t.id)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </NotifyCtx.Provider>
  )
}

export function useNotify() {
  const ctx = useContext(NotifyCtx)
  if (!ctx) throw new Error('useNotify must be used within NotifyProvider')
  return ctx
}
