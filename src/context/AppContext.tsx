import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react'
import type {
  AuthSession,
  CookiesConsent,
  Employee,
  Task,
  TaskPriority,
  TaskStatus,
} from '../types'
import { loadPreferences, savePreferences } from '../lib/preferencesStorage'

type BootstrapPayload = {
  user: { id: string; email: string; name: string; role: string }
  employees: Employee[]
  tasks: Task[]
}

type State = {
  tasks: Task[]
  employees: Employee[]
  currentUserId: string
  preferences: { sidebarCollapsed: boolean; cookiesConsent: CookiesConsent }
  session: AuthSession
}

type Action =
  | {
      type: 'hydrate'
      tasks: Task[]
      employees: Employee[]
      currentUserId: string
      session: AuthSession
      preferences?: { sidebarCollapsed: boolean; cookiesConsent: CookiesConsent }
    }
  | { type: 'addTask'; task: Task }
  | { type: 'replaceTask'; task: Task }
  | { type: 'removeTask'; id: string }
  | { type: 'setCurrentUser'; userId: string }
  | { type: 'setSidebarCollapsed'; collapsed: boolean }
  | { type: 'setCookiesConsent'; value: CookiesConsent }
  | { type: 'logout' }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate':
      return {
        ...state,
        tasks: action.tasks,
        employees: action.employees,
        currentUserId: action.currentUserId,
        session: action.session,
        preferences: action.preferences ?? state.preferences,
      }
    case 'setCurrentUser':
      return { ...state, currentUserId: action.userId }
    case 'setSidebarCollapsed':
      return {
        ...state,
        preferences: { ...state.preferences, sidebarCollapsed: action.collapsed },
      }
    case 'setCookiesConsent':
      return {
        ...state,
        preferences: { ...state.preferences, cookiesConsent: action.value },
      }
    case 'logout':
      return {
        ...state,
        session: null,
        currentUserId: '',
        tasks: [],
        employees: [],
      }
    case 'addTask':
      return { ...state, tasks: [action.task, ...state.tasks] }
    case 'replaceTask':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.task.id ? action.task : t)),
      }
    case 'removeTask':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }
    default:
      return state
  }
}

const AppCtx = createContext<{
  state: State
  apiReady: boolean
  addTask: (input: {
    title: string
    description: string
    assigneeId: string
    status: TaskStatus
    priority: TaskPriority
    dueDate: string
    scheduleStart?: string | null
    scheduleEnd?: string | null
  }) => Promise<{ ok: true } | { ok: false; error: string }>
  updateTask: (
    id: string,
    patch: Partial<
      Pick<
        Task,
        | 'title'
        | 'description'
        | 'assigneeId'
        | 'status'
        | 'priority'
        | 'dueDate'
        | 'scheduleStart'
        | 'scheduleEnd'
      >
    >,
  ) => Promise<{ ok: true } | { ok: false; error: string }>
  deleteTask: (id: string) => Promise<{ ok: true } | { ok: false; error: string }>
  setCurrentUser: (userId: string) => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setCookiesConsent: (value: CookiesConsent) => void
  login: (email: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>
  logout: () => Promise<void>
} | null>(null)

const emptyState = (): State => ({
  tasks: [],
  employees: [],
  currentUserId: '',
  preferences: loadPreferences(),
  session: null,
})

function normalizeTask(t: Task): Task {
  return {
    ...t,
    scheduleStart: t.scheduleStart ?? null,
    scheduleEnd: t.scheduleEnd ?? null,
  }
}

function applyBootstrap(dispatch: Dispatch<Action>, data: BootstrapPayload) {
  dispatch({
    type: 'hydrate',
    tasks: data.tasks.map(normalizeTask),
    employees: data.employees,
    currentUserId: data.user.id,
    session: { email: data.user.email },
    preferences: loadPreferences(),
  })
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, emptyState)
  const [apiReady, setApiReady] = useState(false)

  useEffect(() => {
    savePreferences(state.preferences)
  }, [state.preferences])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const r = await fetch('/api/bootstrap', { credentials: 'include' })
        if (cancelled) return
        if (r.ok) {
          const data = (await r.json()) as BootstrapPayload
          applyBootstrap(dispatch, data)
        }
      } catch {
        /* offline or server down */
      } finally {
        if (!cancelled) setApiReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const trimmed = email.trim()
    if (!trimmed) return { ok: false as const, error: 'Введите email' }
    if (!password.trim()) return { ok: false as const, error: 'Введите пароль' }
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: trimmed, password }),
      })
      const data = (await r.json().catch(() => ({}))) as BootstrapPayload & { error?: string }
      if (!r.ok) {
        return { ok: false as const, error: data.error ?? 'Ошибка входа' }
      }
      applyBootstrap(dispatch, data as BootstrapPayload)
      return { ok: true as const }
    } catch {
      return { ok: false as const, error: 'Нет связи с сервером. Запустите API (npm run dev).' }
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    } catch {
      /* ignore */
    }
    dispatch({ type: 'logout' })
  }, [])

  const addTask = useCallback(
    async (input: {
      title: string
      description: string
      assigneeId: string
      status: TaskStatus
      priority: TaskPriority
      dueDate: string
      scheduleStart?: string | null
      scheduleEnd?: string | null
    }) => {
      try {
        const body: Record<string, unknown> = {
          title: input.title.trim(),
          description: input.description.trim(),
          assigneeId: input.assigneeId,
          status: input.status,
          priority: input.priority,
          dueDate: input.dueDate,
        }
        if (input.scheduleStart != null && input.scheduleStart !== '')
          body.scheduleStart = input.scheduleStart
        if (input.scheduleEnd != null && input.scheduleEnd !== '') body.scheduleEnd = input.scheduleEnd
        const r = await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(body),
        })
        const data = await r.json().catch(() => (null as unknown))
        if (!r.ok) {
          const err = data as { error?: string }
          return { ok: false as const, error: err?.error ?? 'Не удалось создать' }
        }
        const task = data as Task
        if (!task?.id) return { ok: false as const, error: 'Некорректный ответ сервера' }
        dispatch({ type: 'addTask', task })
        return { ok: true as const }
      } catch {
        return { ok: false as const, error: 'Нет связи с сервером' }
      }
    },
    [],
  )

  const updateTask = useCallback(
    async (
      id: string,
      patch: Partial<
        Pick<
          Task,
          | 'title'
          | 'description'
          | 'assigneeId'
          | 'status'
          | 'priority'
          | 'dueDate'
          | 'scheduleStart'
          | 'scheduleEnd'
        >
      >,
    ) => {
      try {
        const r = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(patch),
        })
        const data = (await r.json().catch(() => ({}))) as Task & { error?: string }
        if (!r.ok) return { ok: false as const, error: data.error ?? 'Не удалось сохранить' }
        dispatch({ type: 'replaceTask', task: data as Task })
        return { ok: true as const }
      } catch {
        return { ok: false as const, error: 'Нет связи с сервером' }
      }
    },
    [],
  )

  const deleteTask = useCallback(async (id: string) => {
    try {
      const r = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const data = (await r.json().catch(() => ({}))) as { error?: string }
      if (!r.ok) return { ok: false as const, error: data.error ?? 'Не удалось удалить' }
      dispatch({ type: 'removeTask', id })
      return { ok: true as const }
    } catch {
      return { ok: false as const, error: 'Нет связи с сервером' }
    }
  }, [])

  const setCurrentUser = useCallback((userId: string) => {
    dispatch({ type: 'setCurrentUser', userId })
  }, [])

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    dispatch({ type: 'setSidebarCollapsed', collapsed })
  }, [])

  const setCookiesConsent = useCallback((value: CookiesConsent) => {
    dispatch({ type: 'setCookiesConsent', value })
  }, [])

  const value = useMemo(
    () => ({
      state,
      apiReady,
      addTask,
      updateTask,
      deleteTask,
      setCurrentUser,
      setSidebarCollapsed,
      setCookiesConsent,
      login,
      logout,
    }),
    [
      state,
      apiReady,
      addTask,
      updateTask,
      deleteTask,
      setCurrentUser,
      setSidebarCollapsed,
      setCookiesConsent,
      login,
      logout,
    ],
  )

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
