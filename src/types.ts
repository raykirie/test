export type TaskStatus = 'new' | 'in_progress' | 'review' | 'done'

export type TaskPriority = 'low' | 'medium' | 'high'

export type Employee = {
  id: string
  name: string
  role: string
  email: string
}

export type Task = {
  id: string
  title: string
  description: string
  assigneeId: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
  scheduleStart: string | null
  scheduleEnd: string | null
  createdAt: string
  updatedAt: string
}

export type CookiesConsent = 'pending' | 'accepted' | 'declined'

export type AppPreferences = {
  sidebarCollapsed: boolean
  cookiesConsent: CookiesConsent
}

export type AuthSession = {
  email: string
} | null

export type AppData = {
  tasks: Task[]
  employees: Employee[]
  currentUserId: string
  preferences: AppPreferences
  session: AuthSession
}
