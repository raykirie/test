import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useNotify } from '../context/NotifyContext'
import { PRIORITY_LABELS, STATUS_LABELS, formatDateRu } from '../lib/labels'
import { todayISODate } from '../lib/taskAnalytics'
import { schedulePathForDate } from '../lib/scheduleNav'
import { defaultTaskDueDate, toggleTaskDoneStatus } from '../lib/taskUtils'
import { CustomSelect, type SelectOption } from '../components/CustomSelect'
import type { TaskPriority, TaskStatus } from '../types'

const STATUSES: TaskStatus[] = ['new', 'in_progress', 'review', 'done']
const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']

export function Tasks() {
  const { state, addTask, updateTask, deleteTask } = useApp()
  const { notify } = useNotify()
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all')
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all')
  const [hideCompleted, setHideCompleted] = useState(false)
  const [quickTitle, setQuickTitle] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const [form, setForm] = useState({
    title: '',
    description: '',
    assigneeId: '',
    status: 'new' as TaskStatus,
    priority: 'medium' as TaskPriority,
    dueDate: todayISODate(),
    scheduleStart: '',
    scheduleEnd: '',
  })

  const filtered = useMemo(() => {
    return state.tasks.filter((t) => {
      if (hideCompleted && t.status === 'done') return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (assigneeFilter !== 'all' && t.assigneeId !== assigneeFilter) return false
      return true
    })
  }, [state.tasks, statusFilter, assigneeFilter, hideCompleted])

  const statusOptions: SelectOption[] = [
    { value: 'all', label: 'Все' },
    ...STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
  ]

  const assigneeOptions: SelectOption[] = [
    { value: 'all', label: 'Все' },
    ...state.employees.map((e) => ({ value: e.id, label: e.name })),
  ]

  const employeeOptions: SelectOption[] = state.employees.map((e) => ({
    value: e.id,
    label: e.name,
  }))

  const statusOnlyOptions: SelectOption[] = STATUSES.map((s) => ({
    value: s,
    label: STATUS_LABELS[s],
  }))

  const priorityOptions: SelectOption[] = PRIORITIES.map((p) => ({
    value: p,
    label: PRIORITY_LABELS[p],
  }))

  const submitQuickAdd = async (e: FormEvent) => {
    e.preventDefault()
    const title = quickTitle.trim()
    if (!title) return
    const assigneeId = state.currentUserId || state.employees[0]?.id || ''
    if (!assigneeId) return
    const r = await addTask({
      title,
      description: '',
      assigneeId,
      status: 'new',
      priority: 'medium',
      dueDate: defaultTaskDueDate(7),
    })
    if (!r.ok) {
      notify(r.error, 'error')
      return
    }
    setQuickTitle('')
  }

  const openNew = () => {
    setForm({
      title: '',
      description: '',
      assigneeId: state.currentUserId || state.employees[0]?.id || '',
      status: 'new',
      priority: 'medium',
      dueDate: todayISODate(),
      scheduleStart: '',
      scheduleEnd: '',
    })
    setModalOpen(true)
  }

  const submitNew = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    const hasStart = form.scheduleStart.trim() !== ''
    const hasEnd = form.scheduleEnd.trim() !== ''
    if (hasStart !== hasEnd) {
      notify('Укажите и начало, и конец интервала в календаре, или оставьте оба поля пустыми.', 'error')
      return
    }
    const r = await addTask({
      title: form.title,
      description: form.description,
      assigneeId: form.assigneeId,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate,
      scheduleStart: hasStart ? form.scheduleStart.trim() : null,
      scheduleEnd: hasEnd ? form.scheduleEnd.trim() : null,
    })
    if (!r.ok) {
      notify(r.error, 'error')
      return
    }
    setModalOpen(false)
  }

  return (
    <>
      <div className="panel anim-fade-in">
        <div className="panel__head">
          <h2 className="panel__title">Задачи</h2>
          <button type="button" className="btn btn--primary" onClick={openNew}>
            Полная форма
          </button>
        </div>

        <form className="task-quick-add" onSubmit={submitQuickAdd}>
          <input
            type="text"
            className="task-quick-add__input"
            placeholder="Новое поручение… Enter или кнопка"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            aria-label="Быстро добавить поручение"
          />
          <button type="submit" className="btn btn--primary task-quick-add__btn" disabled={!quickTitle.trim()}>
            Добавить
          </button>
        </form>

        <div className="filters filters--tasks-toolbar" style={{ marginBottom: '1.25rem' }}>
          <label className="task-filter-check">
            <input
              type="checkbox"
              checked={hideCompleted}
              onChange={(e) => setHideCompleted(e.target.checked)}
            />
            Скрыть выполненные
          </label>
          <div className="field">
            <label htmlFor="f-status">Статус</label>
            <CustomSelect
              id="f-status"
              options={statusOptions}
              value={statusFilter}
              onChange={(v) => setStatusFilter(v as TaskStatus | 'all')}
            />
          </div>
          <div className="field">
            <label htmlFor="f-assignee">Исполнитель</label>
            <CustomSelect
              id="f-assignee"
              options={assigneeOptions}
              value={assigneeFilter}
              onChange={setAssigneeFilter}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="empty-hint">Нет поручений по выбранным фильтрам.</p>
        ) : (
          <div className="task-list">
            {filtered.map((t, idx) => {
              const assignee = state.employees.find((e) => e.id === t.assigneeId)
              const done = t.status === 'done'
              return (
                <article
                  key={t.id}
                  className="task-card task-card--row anim-slide-up"
                  style={{ animationDelay: `${idx * 40}ms` }}
                >
                  <div className="task-card__check">
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() => {
                        void updateTask(t.id, { status: toggleTaskDoneStatus(t.status) }).then((r) => {
                          if (!r.ok) notify(r.error, 'error')
                        })
                      }}
                      aria-label={done ? 'Вернуть в работу' : 'Отметить выполненной'}
                    />
                  </div>
                  <Link
                    to={schedulePathForDate(t.dueDate)}
                    className="task-card__main task-card__main--to-schedule"
                    title="Открыть в расписании на дату срока"
                  >
                    <h3 className={`task-card__title${done ? ' task-card__title--done' : ''}`}>{t.title}</h3>
                    <div className="task-card__meta">
                      <span className={`chip chip--status-${t.status}`}>{STATUS_LABELS[t.status]}</span>
                      <span className={`chip chip--priority-${t.priority}`}>
                        {PRIORITY_LABELS[t.priority]}
                      </span>
                      <span className="chip chip--status-new">до {formatDateRu(t.dueDate)}</span>
                      {t.scheduleStart && t.scheduleEnd ? (
                        <span className="chip chip--schedule">
                          {t.scheduleStart}–{t.scheduleEnd}
                        </span>
                      ) : null}
                    </div>
                    {t.description ? <p className="task-card__desc">{t.description}</p> : null}
                    <p className="task-card__desc task-card__assignee">
                      <strong>Исполнитель:</strong> {assignee?.name ?? '—'}
                    </p>
                  </Link>
                  <div className="task-card__actions">
                    <CustomSelect
                      aria-label="Исполнитель"
                      className="task-card__assign-select"
                      options={employeeOptions}
                      value={t.assigneeId}
                      onChange={(v) => {
                        void updateTask(t.id, { assigneeId: v }).then((r) => {
                          if (!r.ok) notify(r.error, 'error')
                        })
                      }}
                      size="sm"
                    />
                    <CustomSelect
                      aria-label="Статус"
                      options={statusOnlyOptions}
                      value={t.status}
                      onChange={(v) => {
                        void updateTask(t.id, { status: v as TaskStatus }).then((r) => {
                          if (!r.ok) notify(r.error, 'error')
                        })
                      }}
                      size="sm"
                    />
                    <button
                      type="button"
                      className="btn btn--danger"
                      onClick={() => {
                        void deleteTask(t.id).then((r) => {
                          if (!r.ok) notify(r.error, 'error')
                        })
                      }}
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {modalOpen ? (
        <div className="modal-backdrop" role="presentation" onClick={() => setModalOpen(false)}>
          <div className="modal modal--animated scroll-reveal" role="dialog" aria-modal onClick={(e) => e.stopPropagation()}>
            <h2>Новое поручение</h2>
            <form onSubmit={submitNew}>
              <div className="field" style={{ marginBottom: '0.75rem' }}>
                <label htmlFor="t-title">Название</label>
                <input
                  id="t-title"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  required
                  autoFocus
                />
              </div>
              <div className="field" style={{ marginBottom: '0.75rem' }}>
                <label htmlFor="t-desc">Описание</label>
                <textarea
                  id="t-desc"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="filters" style={{ marginBottom: '0.75rem' }}>
                <div className="field">
                  <label htmlFor="t-assignee">Исполнитель</label>
                  <CustomSelect
                    id="t-assignee"
                    options={employeeOptions}
                    value={form.assigneeId}
                    onChange={(v) => setForm((f) => ({ ...f, assigneeId: v }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="t-priority">Приоритет</label>
                  <CustomSelect
                    id="t-priority"
                    options={priorityOptions}
                    value={form.priority}
                    onChange={(v) => setForm((f) => ({ ...f, priority: v as TaskPriority }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="t-due">Срок</label>
                  <input
                    id="t-due"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="t-t1">Начало (календарь)</label>
                  <input
                    id="t-t1"
                    type="time"
                    value={form.scheduleStart}
                    onChange={(e) => setForm((f) => ({ ...f, scheduleStart: e.target.value }))}
                  />
                </div>
                <div className="field">
                  <label htmlFor="t-t2">Конец</label>
                  <input
                    id="t-t2"
                    type="time"
                    value={form.scheduleEnd}
                    onChange={(e) => setForm((f) => ({ ...f, scheduleEnd: e.target.value }))}
                  />
                </div>
              </div>
              <p className="modal-hint">Интервал отображается в блоке «Распределение нагрузки» в день срока.</p>
              <div className="modal-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setModalOpen(false)}>
                  Отмена
                </button>
                <button type="submit" className="btn btn--primary">
                  Создать
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  )
}
