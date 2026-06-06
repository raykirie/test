const SUFFIX = 'Распределение и контроль задач · ИТ Хаб'

export function setDocumentTitle(section: string): void {
  document.title = `${section} — ${SUFFIX}`
}
