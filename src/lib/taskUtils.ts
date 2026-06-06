import type { TaskStatus } from '../types'
import { toLocalISODate } from './taskAnalytics'

export function toggleTaskDoneStatus(current: TaskStatus): TaskStatus {
  if (current === 'done') return 'in_progress'
  return 'done'
}

export function defaultTaskDueDate(daysAhead = 7): string {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  return toLocalISODate(d)
}
