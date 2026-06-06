export function formatWeekRangeRu(startISO: string, endISO: string): string {
  const [y1, m1, d1] = startISO.split('-').map(Number)
  const [y2, m2, d2] = endISO.split('-').map(Number)
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return `${startISO} — ${endISO}`
  if (startISO === endISO) {
    const dt = new Date(y1, m1 - 1, d1)
    return dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) + ' г.'
  }
  const dt1 = new Date(y1, m1 - 1, d1)
  const dt2 = new Date(y2, m2 - 1, d2)
  const day1 = dt1.getDate()
  const day2 = dt2.getDate()
  const mo1 = dt1.toLocaleDateString('ru-RU', { month: 'long' })
  const mo2 = dt2.toLocaleDateString('ru-RU', { month: 'long' })
  const y = y1
  if (m1 === m2 && y1 === y2) return `${day1} – ${day2} ${mo1} ${y} г.`
  return `${day1} ${mo1} – ${day2} ${mo2} ${y} г.`
}

export function formatDayHeaderShort(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  const dt = new Date(y, m - 1, d)
  const wd = dt.toLocaleDateString('ru-RU', { weekday: 'short' })
  const dd = String(d).padStart(2, '0')
  const mm = String(m).padStart(2, '0')
  return `${wd}, ${dd}.${mm}`
}
