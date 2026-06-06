import type { Employee, Task } from '../types'

export function toLocalISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISODate(): string {
  return toLocalISODate(new Date())
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() + days)
  return toLocalISODate(dt)
}

export function mondayOfWeek(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const wd = dt.getDay()
  const delta = wd === 0 ? -6 : 1 - wd
  dt.setDate(dt.getDate() + delta)
  return toLocalISODate(dt)
}

export function weekDayISOs(mondayISO: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDaysISO(mondayISO, i))
}

export function isTaskOverdue(t: Task, today = todayISODate()): boolean {
  return t.status !== 'done' && t.dueDate < today
}

export type AssigneeWorkload = {
  employee: Employee
  active: number
  overdue: number
  highPriorityOpen: number
  inReview: number
}

export function workloadByAssignee(
  tasks: Task[],
  employees: Employee[],
  today = todayISODate(),
): AssigneeWorkload[] {
  return employees
    .map((employee) => {
      const mine = tasks.filter((t) => t.assigneeId === employee.id)
      const active = mine.filter((t) => t.status !== 'done')
      const overdue = active.filter((t) => t.dueDate < today)
      const highPriorityOpen = active.filter((t) => t.priority === 'high')
      const inReview = active.filter((t) => t.status === 'review')
      return {
        employee,
        active: active.length,
        overdue: overdue.length,
        highPriorityOpen: highPriorityOpen.length,
        inReview: inReview.length,
      }
    })
    .sort((a, b) => b.active - a.active)
}
