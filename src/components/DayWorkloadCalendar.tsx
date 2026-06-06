import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Employee, Task } from '../types'
import { schedulePathForDate } from '../lib/scheduleNav'
import { PRIORITY_LABELS, STATUS_LABELS } from '../lib/labels'
import { useApp } from '../context/AppContext'
import { useNotify } from '../context/NotifyContext'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { DeleteTaskConfirmDialog } from './DeleteTaskConfirmDialog'
import {
  IconCalendarDay,
  IconCheckDone,
  IconCopy,
  IconListTasks,
  IconTrash,
  IconUndoDone,
} from './contextMenuIcons'
import { toggleTaskDoneStatus } from '../lib/taskUtils'
import {
  DAY_GRID_END_MIN,
  DAY_GRID_START_MIN,
  SLOT_MINUTES,
  SLOT_PX,
  eventTopHeightPx,
  gridTotalHeightPx,
  hhmmToMinutes,
  minutesToHHMM,
} from '../lib/scheduleUtils'

type Props = {
  dateISO: string
  onPrevDay: () => void
  onNextDay: () => void
  employees: Employee[]
  tasks: Task[]
}

function formatHeaderLongRu(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  const dt = new Date(y, m - 1, d)
  const long = dt.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
  return `${long} · GMT+3`
}

function formatWeekdayShortRu(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  const dt = new Date(y, m - 1, d)
  const wd = dt.toLocaleDateString('ru-RU', { weekday: 'short' })
  const day = String(d).padStart(2, '0')
  const mo = String(m).padStart(2, '0')
  return `${wd}, ${day}.${mo}`
}

function timeLabels(): string[] {
  const out: string[] = []
  for (let m = DAY_GRID_START_MIN; m < DAY_GRID_END_MIN; m += SLOT_MINUTES) {
    out.push(minutesToHHMM(m))
  }
  return out
}

export function DayWorkloadCalendar({ dateISO, onPrevDay, onNextDay, employees, tasks }: Props) {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const { updateTask, deleteTask } = useApp()
  const [taskMenu, setTaskMenu] = useState<{ x: number; y: number; task: Task } | null>(null)
  const [taskPendingDelete, setTaskPendingDelete] = useState<Task | null>(null)
  const labels = useMemo(() => timeLabels(), [])
  const gridH = gridTotalHeightPx()

  const taskContextItems = useCallback(
    (t: Task): ContextMenuItem[] => [
      { label: 'Список задач', icon: <IconListTasks />, onClick: () => navigate('/tasks') },
      {
        label: 'Полное расписание этого дня',
        icon: <IconCalendarDay />,
        onClick: () => navigate(schedulePathForDate(dateISO)),
      },
      {
        label: 'Копировать название',
        icon: <IconCopy />,
        onClick: () => {
          void navigator.clipboard.writeText(t.title).then(
            () => notify('Название скопировано', 'success'),
            () => notify('Не удалось скопировать', 'error'),
          )
        },
      },
      {
        label: t.status === 'done' ? 'Снять «выполнено»' : 'Отметить выполненной',
        icon: t.status === 'done' ? <IconUndoDone /> : <IconCheckDone />,
        onClick: () => {
          void updateTask(t.id, { status: toggleTaskDoneStatus(t.status) }).then((r) => {
            if (r.ok) notify('Задача обновлена', 'success')
            else notify(r.error, 'error')
          })
        },
      },
      {
        label: 'Удалить…',
        icon: <IconTrash />,
        danger: true,
        onClick: () => setTaskPendingDelete(t),
      },
    ],
    [navigate, notify, updateTask, dateISO],
  )

  const tasksByAssignee = useMemo(() => {
    const dayTasks = tasks.filter((t) => t.dueDate === dateISO && t.status !== 'done')
    const map = new Map<string, Task[]>()
    for (const e of employees) map.set(e.id, [])
    for (const t of dayTasks) {
      const list = map.get(t.assigneeId)
      if (list) list.push(t)
    }
    for (const list of map.values()) {
      list.sort((a, b) => {
        const sa = a.scheduleStart ? hhmmToMinutes(a.scheduleStart) ?? 9999 : 9999
        const sb = b.scheduleStart ? hhmmToMinutes(b.scheduleStart) ?? 9999 : 9999
        return sa - sb
      })
    }
    return map
  }, [tasks, employees, dateISO])

  const alldayTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.dueDate !== dateISO || t.status === 'done') return false
      const ss = t.scheduleStart ? hhmmToMinutes(t.scheduleStart) : null
      const se = t.scheduleEnd ? hhmmToMinutes(t.scheduleEnd) : null
      return ss == null || se == null
    })
  }, [tasks, dateISO])

  const sortedEmployees = useMemo(
    () => [...employees].sort((a, b) => a.name.localeCompare(b.name, 'ru')),
    [employees],
  )

  return (
    <div className="day-cal">
      <div className="day-cal__toolbar">
        <div className="day-cal__date-line">{formatHeaderLongRu(dateISO)}</div>
        <div className="day-cal__nav">
          <button type="button" className="day-cal__nav-btn" aria-label="Предыдущий день" onClick={onPrevDay}>
            ‹
          </button>
          <button type="button" className="day-cal__nav-btn" aria-label="Следующий день" onClick={onNextDay}>
            ›
          </button>
        </div>
      </div>

      <p className="day-cal__weekday">{formatWeekdayShortRu(dateISO)}</p>

      {alldayTasks.length > 0 ? (
        <div className="day-cal__allday">
          <span className="day-cal__allday-label">Без времени</span>
          <div className="day-cal__allday-chips">
            {alldayTasks.map((t) => {
              const emp = employees.find((e) => e.id === t.assigneeId)
              return (
                <Link
                  key={t.id}
                  to={schedulePathForDate(dateISO)}
                  className="day-cal__allday-chip day-cal__allday-chip--link"
                  title={`${t.title} — открыть расписание на этот день`}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    setTaskMenu({ x: e.clientX, y: e.clientY, task: t })
                  }}
                >
                  {t.title}
                  {emp ? ` · ${emp.name.split(' ')[0]}` : ''}
                </Link>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="day-cal__scroll scroll-reveal">
        <div className="day-cal__grid">
          <div className="day-cal__gutter">
            <div className="day-cal__gutter-head" aria-hidden />
            <div className="day-cal__times" style={{ height: gridH }}>
              {labels.map((t, idx) => (
                <div
                  key={t}
                  className={`day-cal__time-row${idx % 2 === 0 ? ' day-cal__time-row--hour' : ' day-cal__time-row--half'}`}
                  style={{ height: SLOT_PX }}
                >
                  <span className="day-cal__time-label">{t}</span>
                </div>
              ))}
            </div>
          </div>

          {sortedEmployees.map((emp) => {
            const list = tasksByAssignee.get(emp.id) ?? []
            const timed = list.filter((t) => {
              const ss = t.scheduleStart ? hhmmToMinutes(t.scheduleStart) : null
              const se = t.scheduleEnd ? hhmmToMinutes(t.scheduleEnd) : null
              return ss != null && se != null
            })
            return (
              <div key={emp.id} className="day-cal__column">
                <div className="day-cal__col-head">
                  <span className="day-cal__col-name">{emp.name}</span>
                  <span className="day-cal__col-role">{emp.role}</span>
                </div>
                <div className="day-cal__col-body" style={{ height: gridH }}>
                  <div className="day-cal__col-slots" aria-hidden>
                    {labels.map((t) => (
                      <div key={t} className="day-cal__slot" style={{ height: SLOT_PX }} />
                    ))}
                  </div>
                  {timed.map((t) => {
                    const sm = hhmmToMinutes(t.scheduleStart!)!
                    const em = hhmmToMinutes(t.scheduleEnd!)!
                    const { top, height } = eventTopHeightPx(sm, em)
                    return (
                      <Link
                        key={t.id}
                        to={schedulePathForDate(dateISO)}
                        className={`day-cal__event day-cal__event--${t.priority}`}
                        style={{ top, height }}
                        title={`${t.title} · ${STATUS_LABELS[t.status]} — открыть расписание`}
                        onContextMenu={(e) => {
                          e.preventDefault()
                          setTaskMenu({ x: e.clientX, y: e.clientY, task: t })
                        }}
                      >
                        <div className="day-cal__event-title">{t.title}</div>
                        <div className="day-cal__event-meta">
                          {emp.name}
                          {t.description.trim()
                            ? ` · ${t.description.slice(0, 48)}${t.description.length > 48 ? '…' : ''}`
                            : ''}
                        </div>
                        <div className="day-cal__event-foot">
                          {STATUS_LABELS[t.status]} · {PRIORITY_LABELS[t.priority]}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <Link to={schedulePathForDate(dateISO)} className="day-cal__full-link btn btn--ghost">
        Перейти на полное расписание
      </Link>

      {taskMenu ? (
        <ContextMenu
          x={taskMenu.x}
          y={taskMenu.y}
          items={taskContextItems(taskMenu.task)}
          onClose={() => setTaskMenu(null)}
        />
      ) : null}

      <DeleteTaskConfirmDialog
        open={taskPendingDelete != null}
        taskTitle={taskPendingDelete?.title ?? ''}
        onCancel={() => setTaskPendingDelete(null)}
        onConfirm={() => {
          const t = taskPendingDelete
          if (!t) return
          setTaskPendingDelete(null)
          void deleteTask(t.id).then((r) => {
            if (r.ok) notify('Задача удалена', 'success')
            else notify(r.error, 'error')
          })
        }}
      />
    </div>
  )
}
