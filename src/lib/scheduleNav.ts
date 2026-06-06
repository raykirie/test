export type ScheduleView = 'month' | 'twoWeeks' | 'week' | 'day'

const VIEWS: readonly ScheduleView[] = ['month', 'twoWeeks', 'week', 'day']

export function parseScheduleView(v: string | null): ScheduleView | null {
  return v && (VIEWS as readonly string[]).includes(v) ? (v as ScheduleView) : null
}

export function schedulePathForDate(dateISO: string, view: ScheduleView = 'week'): string {
  const p = new URLSearchParams()
  p.set('date', dateISO)
  p.set('view', view)
  return `/schedule?${p.toString()}`
}
