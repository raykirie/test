import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import { useNotify } from '../context/NotifyContext'
import { DayWorkloadCalendar } from '../components/DayWorkloadCalendar'
import { formatDateRu, STATUS_LABELS } from '../lib/labels'
import { schedulePathForDate } from '../lib/scheduleNav'
import { addDaysISO, isTaskOverdue, todayISODate } from '../lib/taskAnalytics'
import { toggleTaskDoneStatus } from '../lib/taskUtils'

export function Dashboard() {
  const { state, updateTask } = useApp()
  const { notify } = useNotify()
  const { tasks, currentUserId, employees } = state

  const today = todayISODate()
  const [calDate, setCalDate] = useState(today)
  const weekEnd = addDaysISO(today, 7)

  const mine = tasks.filter((t) => t.assigneeId === currentUserId)
  const overdue = tasks.filter((t) => isTaskOverdue(t, today))

  const counts = {
    all: tasks.length,
    new: tasks.filter((t) => t.status === 'new').length,
    in_progress: tasks.filter((t) => t.status === 'in_progress').length,
    review: tasks.filter((t) => t.status === 'review').length,
    done: tasks.filter((t) => t.status === 'done').length,
  }

  const overdueList = useMemo(
    () =>
      [...tasks]
        .filter((t) => isTaskOverdue(t, today))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks, today],
  )

  const dueSoonList = useMemo(
    () =>
      [...tasks]
        .filter(
          (t) => t.status !== 'done' && t.dueDate >= today && t.dueDate <= weekEnd,
        )
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks, today, weekEnd],
  )

  const myOpenTasks = useMemo(
    () =>
      [...tasks]
        .filter((t) => t.assigneeId === currentUserId && t.status !== 'done')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [tasks, currentUserId],
  )

  return (
    <>
      <div className="grid-stats">
        <div className="stat-card">
          <div className="stat-card__value">{counts.all}</div>
          <div className="stat-card__label">Всего поручений</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">{mine.length}</div>
          <div className="stat-card__label">Назначено на вас</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">{overdue.length}</div>
          <div className="stat-card__label">Просрочено (не закрыто)</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__value">{counts.done}</div>
          <div className="stat-card__label">Выполнено</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Распределение нагрузки</h2>
          <Link to="/tasks" className="btn btn--ghost">
            Назначить в задачах
          </Link>
        </div>
        <p className="panel__hint">
          Дневная сетка по исполнителям: слоты с временем привязаны к дате срока задачи. Укажите интервал
          (начало и конец) при создании задачи или в данных сида.
        </p>
        <DayWorkloadCalendar
          dateISO={calDate}
          onPrevDay={() => setCalDate((d) => addDaysISO(d, -1))}
          onNextDay={() => setCalDate((d) => addDaysISO(d, 1))}
          employees={employees}
          tasks={tasks}
        />
      </div>

      <div className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Контроль сроков</h2>
          <Link to="/tasks" className="btn btn--ghost">
            Задачи
          </Link>
        </div>

        <div className="control-section">
          <h3 className="control-section__title">Просрочено</h3>
          {overdueList.length === 0 ? (
            <p className="empty-hint empty-hint--inline">Нет просроченных активных поручений.</p>
          ) : (
            <ul className="task-list task-dash-list">
              {overdueList.map((t) => {
                const assignee = state.employees.find((e) => e.id === t.assigneeId)
                return (
                  <li key={t.id} className="task-card task-card--compact task-card--risk">
                    <Link
                      to={schedulePathForDate(t.dueDate)}
                      className="task-card__dash-schedule-link"
                      style={{ gridColumn: '1 / -1' }}
                      title="Открыть в расписании на дату срока"
                    >
                      <div className="task-card__main">
                        <div className="task-card__risk-row">
                          <strong className="task-card__title">{t.title}</strong>
                          <span className="chip chip--risk-overdue">Просрочено</span>
                        </div>
                        <p className="task-card__dash-meta">
                          Срок: {formatDateRu(t.dueDate)}
                          {assignee ? ` · ${assignee.name}` : ''}
                          {' · '}
                          {STATUS_LABELS[t.status]}
                        </p>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="control-section">
          <h3 className="control-section__title">Срок до 7 дней включительно</h3>
          {dueSoonList.length === 0 ? (
            <p className="empty-hint empty-hint--inline">Нет поручений с дедлайном в ближайшую неделю.</p>
          ) : (
            <ul className="task-list task-dash-list">
              {dueSoonList.map((t) => {
                const assignee = state.employees.find((e) => e.id === t.assigneeId)
                return (
                  <li key={t.id} className="task-card task-card--compact">
                    <Link
                      to={schedulePathForDate(t.dueDate)}
                      className="task-card__dash-schedule-link"
                      style={{ gridColumn: '1 / -1' }}
                      title="Открыть в расписании на дату срока"
                    >
                      <div className="task-card__main">
                        <div className="task-card__risk-row">
                          <strong className="task-card__title">{t.title}</strong>
                          {t.priority === 'high' ? (
                            <span className="chip chip--risk-soon">Высокий приоритет</span>
                          ) : null}
                        </div>
                        <p className="task-card__dash-meta">
                          Срок: {formatDateRu(t.dueDate)}
                          {assignee ? ` · ${assignee.name}` : ''}
                          {' · '}
                          {STATUS_LABELS[t.status]}
                        </p>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Мои активные поручения</h2>
          <Link to="/tasks" className="btn btn--ghost">
            Задачи
          </Link>
        </div>
        {myOpenTasks.length === 0 ? (
          <p className="empty-hint">Нет открытых поручений на вас — добавьте их в разделе «Задачи».</p>
        ) : (
          <ul className="task-list task-dash-list">
            {myOpenTasks.map((t) => (
              <li key={t.id} className="task-card task-card--row task-card--compact">
                <div className="task-card__check">
                  <input
                    type="checkbox"
                    checked={t.status === 'done'}
                    onChange={() => {
                      void updateTask(t.id, { status: toggleTaskDoneStatus(t.status) }).then((r) => {
                        if (!r.ok) notify(r.error, 'error')
                      })
                    }}
                    aria-label={`Отметить выполненной: ${t.title}`}
                  />
                </div>
                <Link
                  to={schedulePathForDate(t.dueDate)}
                  className="task-card__main task-card__main--to-schedule"
                  title="Открыть в расписании на дату срока"
                >
                  <span className="task-card__title">{t.title}</span>
                  <p className="task-card__dash-meta">до {formatDateRu(t.dueDate)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
