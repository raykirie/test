export const DAY_GRID_START_MIN = 8 * 60
export const DAY_GRID_END_MIN = 21 * 60
export const SLOT_MINUTES = 30
export const SLOT_PX = 64

export function hhmmToMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(hhmm.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

export function minutesToHHMM(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function slotIndexFromMinutes(minutes: number): number {
  return Math.max(0, Math.floor((minutes - DAY_GRID_START_MIN) / SLOT_MINUTES))
}

export function gridTotalHeightPx(): number {
  return ((DAY_GRID_END_MIN - DAY_GRID_START_MIN) / SLOT_MINUTES) * SLOT_PX
}

export function eventTopHeightPx(startMin: number, endMin: number): { top: number; height: number } {
  const grid0 = DAY_GRID_START_MIN
  const top = ((startMin - grid0) / SLOT_MINUTES) * SLOT_PX
  const dur = Math.max(endMin - startMin, SLOT_MINUTES)
  const rawH = (dur / SLOT_MINUTES) * SLOT_PX
  const height = Math.max(rawH, SLOT_PX)
  return { top, height }
}
