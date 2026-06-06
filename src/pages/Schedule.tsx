import { useMemo, useState, useEffect, useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useNotify } from '../context/NotifyContext'
import { useApp } from '../context/AppContext'
import { ContextMenu, type ContextMenuItem } from '../components/ContextMenu'
import { DeleteTaskConfirmDialog } from '../components/DeleteTaskConfirmDialog'
import {
  IconBookClear,
  IconCalendarDay,
  IconCheckDone,
  IconCopy,
  IconFilterReset,
  IconListTasks,
  IconMapClear,
  IconTrash,
  IconUndoDone,
  IconUsersAll,
} from '../components/contextMenuIcons'
import { toggleTaskDoneStatus } from '../lib/taskUtils'
import { addDaysISO, mondayOfWeek, todayISODate, toLocalISODate, weekDayISOs } from '../lib/taskAnalytics'
import { formatDayHeaderShort, formatWeekRangeRu } from '../lib/scheduleFormat'
import { PRIORITY_LABELS, STATUS_LABELS } from '../lib/labels'
import { CustomSelect, type SelectOption } from '../components/CustomSelect'
import { parseScheduleView, schedulePathForDate, type ScheduleView } from '../lib/scheduleNav'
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
import type { Task } from '../types'

function timeLabels(): string[] {
  const out: string[] = []
  for (let m = DAY_GRID_START_MIN; m < DAY_GRID_END_MIN; m += SLOT_MINUTES) {
    out.push(minutesToHHMM(m))
  }
  return out
}

function layoutTimedInColumn(tasks: Task[]): { task: Task; top: number; height: number; lane: number; lanes: number }[] {
  type Item = { task: Task; sm: number; em: number; top: number; height: number }
  const items: Item[] = []
  for (const t of tasks) {
    const ss = t.scheduleStart ? hhmmToMinutes(t.scheduleStart) : null
    const se = t.scheduleEnd ? hhmmToMinutes(t.scheduleEnd) : null
    if (ss == null || se == null) continue
    const emLane = se <= ss ? ss + SLOT_MINUTES : se
    const { top, height } = eventTopHeightPx(ss, se)
    items.push({ task: t, sm: ss, em: emLane, top, height })
  }
  items.sort((a, b) => a.sm - b.sm || a.em - b.em)
  const laneEnds: number[] = []
  const placed: { task: Task; top: number; height: number; lane: number; lanes: number }[] = []
  for (const x of items) {
    let lane = 0
    while (lane < laneEnds.length && laneEnds[lane] > x.sm) lane++
    if (lane === laneEnds.length) laneEnds.push(x.em)
    else laneEnds[lane] = x.em
    placed.push({ task: x.task, top: x.top, height: x.height, lane, lanes: 0 })
  }
  const lanes = Math.max(1, laneEnds.length)
  for (const p of placed) p.lanes = lanes
  return placed
}

function monthMatrix(anchorISO: string): { iso: string; inMonth: boolean }[] {
  const [y, m] = anchorISO.split('-').map(Number)
  const pad = (n: number) => String(n).padStart(2, '0')
  const firstISO = `${y}-${pad(m)}-01`
  const start = mondayOfWeek(firstISO)
  return Array.from({ length: 42 }, (_, i) => {
    const iso = addDaysISO(start, i)
    const [yy, mm] = iso.split('-').map(Number)
    return { iso, inMonth: mm === m && yy === y }
  })
}

export function Schedule() {
  const navigate = useNavigate()
  const { notify } = useNotify()
  const { state, updateTask, deleteTask } = useApp()
  const { tasks, employees } = state
  const [searchParams, setSearchParams] = useSearchParams()
  const urlDate = searchParams.get('date')
  const urlView = parseScheduleView(searchParams.get('view'))

  const [anchor, setAnchor] = useState(() => urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate) ? urlDate : todayISODate())
  const [view, setView] = useState<ScheduleView>(() => urlView ?? 'week')
  const [filterRole, setFilterRole] = useState<string>('all')
  const [filterDiscipline, setFilterDiscipline] = useState('')
  const [filterVenue, setFilterVenue] = useState('')
  const [taskMenu, setTaskMenu] = useState<{ x: number; y: number; task: Task } | null>(null)
  const [roleFilterMenu, setRoleFilterMenu] = useState<{ x: number; y: number } | null>(null)
  const [taskPendingDelete, setTaskPendingDelete] = useState<Task | null>(null)

  useEffect(() => {
    if (!urlDate || !/^\d{4}-\d{2}-\d{2}$/.test(urlDate)) return
    setAnchor((cur) => (urlDate !== cur ? urlDate : cur))
  }, [urlDate])

  useEffect(() => {
    const v = parseScheduleView(searchParams.get('view'))
    if (v == null) return
    setView((cur) => (v !== cur ? v : cur))
  }, [searchParams])

  const roleOptions: SelectOption[] = useMemo(() => {
    const s = new Set(employees.map((e) => e.role))
    const sorted = Array.from(s).sort((a, b) => a.localeCompare(b, 'ru'))
    return [{ value: 'all', label: 'Все' }, ...sorted.map((r) => ({ value: r, label: r }))]
  }, [employees])

  const filteredTasks = useMemo(() => {
    const d = filterDiscipline.trim().toLowerCase()
    const v = filterVenue.trim().toLowerCase()
    return tasks.filter((t) => {
      const emp = employees.find((e) => e.id === t.assigneeId)
      if (filterRole !== 'all' && emp?.role !== filterRole) return false
      if (d && !t.title.toLowerCase().includes(d)) return false
      if (v && !t.description.toLowerCase().includes(v)) return false
      return true
    })
  }, [tasks, employees, filterRole, filterDiscipline, filterVenue])

  const monday = mondayOfWeek(anchor)
  const weekDays = weekDayISOs(monday)
  const twoWeekDays = useMemo(() => Array.from({ length: 14 }, (_, i) => addDaysISO(monday, i)), [monday])
  const dayOnly = [anchor]
  const gridDays = view === 'day' ? dayOnly : view === 'twoWeeks' ? twoWeekDays : weekDays
  const rangeStart = gridDays[0]
  const rangeEnd = gridDays[gridDays.length - 1]
  const gridH = gridTotalHeightPx()
  const labels = useMemo(() => timeLabels(), [])

  const tasksForDay = (iso: string) =>
    filteredTasks.filter((t) => t.dueDate === iso && t.status !== 'done')

  const alldayForDay = (iso: string) =>
    tasksForDay(iso).filter((t) => {
      const ss = t.scheduleStart ? hhmmToMinutes(t.scheduleStart) : null
      const se = t.scheduleEnd ? hhmmToMinutes(t.scheduleEnd) : null
      return ss == null || se == null
    })

  const onAnchorChange = (next: string) => {
    setAnchor(next)
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        p.set('date', next)
        if (!parseScheduleView(p.get('view'))) p.set('view', view)
        return p
      },
      { replace: true },
    )
  }

  const onViewChange = (next: ScheduleView) => {
    setView(next)
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev)
        p.set('view', next)
        p.set('date', anchor)
        return p
      },
      { replace: true },
    )
  }

  const taskContextItems = useCallback(
    (t: Task): ContextMenuItem[] => [
      {
        label: 'Список задач',
        icon: <IconListTasks />,
        onClick: () => navigate('/tasks'),
      },
      {
        label: 'Этот день в расписании',
        icon: <IconCalendarDay />,
        onClick: () => navigate(schedulePathForDate(t.dueDate, view)),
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
    [navigate, notify, updateTask, view],
  )

  const roleFilterMenuItems: ContextMenuItem[] = useMemo(
    () => [
      {
        label: 'Показать все группы',
        icon: <IconUsersAll />,
        onClick: () => setFilterRole('all'),
      },
      {
        label: 'Очистить дисциплину',
        icon: <IconBookClear />,
        onClick: () => setFilterDiscipline(''),
      },
      {
        label: 'Очистить площадку',
        icon: <IconMapClear />,
        onClick: () => setFilterVenue(''),
      },
      {
        label: 'Сбросить все фильтры',
        icon: <IconFilterReset />,
        onClick: () => {
          setFilterRole('all')
          setFilterDiscipline('')
          setFilterVenue('')
        },
      },
    ],
    [],
  )

  return (
    <div className="schedule-page panel schedule-page--boxed">
      <div className="schedule-page__title-row">
        <h1 className="schedule-page__h">Расписание</h1>
        <Link to="/tasks" className="schedule-page__icon-btn" title="К списку задач" aria-label="К списку задач">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </Link>
      </div>

      <div className="schedule-filters">
        <div
          className="field schedule-filters__field"
          onContextMenu={(e) => {
            e.preventDefault()
            setRoleFilterMenu({ x: e.clientX, y: e.clientY })
          }}
        >
          <label htmlFor="sch-role">Группа / роль</label>
          <CustomSelect
            id="sch-role"
            options={roleOptions}
            value={filterRole}
            onChange={setFilterRole}
          />
        </div>
        <div className="field schedule-filters__field">
          <label htmlFor="sch-disc">Дисциплина / тема</label>
          <input
            id="sch-disc"
            type="search"
            placeholder="Поиск по названию"
            value={filterDiscipline}
            onChange={(e) => setFilterDiscipline(e.target.value)}
          />
        </div>
        <div className="field schedule-filters__field">
          <label htmlFor="sch-venue">Площадка / место</label>
          <input
            id="sch-venue"
            type="search"
            placeholder="По описанию (ВДНХ, ауд…)"
            value={filterVenue}
            onChange={(e) => setFilterVenue(e.target.value)}
          />
        </div>
        <div className="field schedule-filters__field schedule-filters__date">
          <label htmlFor="sch-date">Дата</label>
          <div className="schedule-filters__date-wrap">
            <input
              id="sch-date"
              type="date"
              value={anchor}
              onChange={(e) => onAnchorChange(e.target.value)}
            />
          </div>
        </div>
      </div>

      {view !== 'month' ? (
        <>
          <div className="schedule-toolbar">
            <div className="schedule-toolbar__left">
              <button
                type="button"
                className="schedule-toolbar__arrow"
                aria-label="Назад"
                onClick={() => onAnchorChange(addDaysISO(anchor, view === 'twoWeeks' ? -14 : view === 'week' ? -7 : -1))}
              >
                ‹
              </button>
              <button
                type="button"
                className="schedule-toolbar__arrow"
                aria-label="Вперёд"
                onClick={() => onAnchorChange(addDaysISO(anchor, view === 'twoWeeks' ? 14 : view === 'week' ? 7 : 1))}
              >
                ›
              </button>
              <span className="schedule-toolbar__tz">GMT+3</span>
            </div>
            <div className="schedule-toolbar__center">{formatWeekRangeRu(rangeStart, rangeEnd)}</div>
            <div className="schedule-toolbar__views" role="tablist" aria-label="Вид расписания">
              {(
                [
                  ['month', 'Месяц'],
                  ['twoWeeks', '2 недели'],
                  ['week', 'Неделя'],
                  ['day', 'День'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={view === k}
                  className={`schedule-view-tab${view === k ? ' schedule-view-tab--active' : ''}`}
                  onClick={() => onViewChange(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className={`schedule-grid-wrap scroll-reveal schedule-grid-wrap--${view}`}>
            <div className="schedule-grid">
              <div className="schedule-grid__gutter">
                <div className="schedule-grid__gutter-head" />
                <div className="schedule-grid__times" style={{ height: gridH }}>
                  {labels.map((t, idx) => (
                    <div
                      key={t}
                      className={`schedule-grid__time-row${idx % 2 === 0 ? ' schedule-grid__time-row--hour' : ' schedule-grid__time-row--half'}`}
                      style={{ height: SLOT_PX }}
                    >
                      <span className="schedule-grid__time-label">{t}</span>
                    </div>
                  ))}
                </div>
              </div>

              {gridDays.map((iso) => {
                const dayTasks = tasksForDay(iso)
                const allday = alldayForDay(iso)
                const timed = dayTasks.filter((t) => {
                  const ss = t.scheduleStart ? hhmmToMinutes(t.scheduleStart) : null
                  const se = t.scheduleEnd ? hhmmToMinutes(t.scheduleEnd) : null
                  return ss != null && se != null
                })
                const placed = layoutTimedInColumn(timed)
                return (
                  <div key={iso} className="schedule-grid__col">
                    <div className="schedule-grid__col-head">
                      <span className="schedule-grid__col-weekday">{formatDayHeaderShort(iso)}</span>
                    </div>
                    <div className="schedule-grid__allday">
                      {allday.map((t) => {
                        const emp = employees.find((e) => e.id === t.assigneeId)
                        return (
                          <div
                            key={t.id}
                            className="schedule-grid__allday-pill"
                            role="presentation"
                            onContextMenu={(e) => {
                              e.preventDefault()
                              setTaskMenu({ x: e.clientX, y: e.clientY, task: t })
                            }}
                          >
                            {t.title}
                            {emp ? ` · ${emp.name}` : ''}
                          </div>
                        )
                      })}
                    </div>
                    <div className="schedule-grid__col-body" style={{ height: gridH }}>
                      <div className="schedule-grid__col-bg" aria-hidden />
                      {placed.map(({ task: t, top, height, lane, lanes }) => {
                        const emp = employees.find((e) => e.id === t.assigneeId)
                        const w = 100 / lanes
                        const left = lane * w
                        return (
                          <div
                            key={t.id}
                            role="presentation"
                            className={`schedule-grid__event schedule-grid__event--${t.priority}${t.status === 'done' ? ' schedule-grid__event--done' : ''}`}
                            style={{
                              top,
                              height,
                              left: `calc(${left}% + 3px)`,
                              width: `calc(${w}% - 6px)`,
                            }}
                            title={t.title}
                            onContextMenu={(e) => {
                              e.preventDefault()
                              setTaskMenu({ x: e.clientX, y: e.clientY, task: t })
                            }}
                          >
                            <div className="schedule-grid__event-title">{t.title}</div>
                            {t.scheduleStart && t.scheduleEnd ? (
                              <div className="schedule-grid__event-range">
                                {t.scheduleStart}–{t.scheduleEnd}
                              </div>
                            ) : null}
                            <div className="schedule-grid__event-detail">
                              {emp?.name ?? '—'}
                              {t.description.trim()
                                ? ` · ${t.description.slice(0, 56)}${t.description.length > 56 ? '…' : ''}`
                                : ''}
                            </div>
                            <div className="schedule-grid__event-meta">
                              {STATUS_LABELS[t.status]} · {PRIORITY_LABELS[t.priority]}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="schedule-toolbar">
            <div className="schedule-toolbar__left">
              <button
                type="button"
                className="schedule-toolbar__arrow"
                aria-label="Предыдущий месяц"
                onClick={() => {
                  const [y, m] = anchor.split('-').map(Number)
                  const dt = new Date(y, m - 2, 1)
                  onAnchorChange(toLocalISODate(dt))
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="schedule-toolbar__arrow"
                aria-label="Следующий месяц"
                onClick={() => {
                  const [y, m] = anchor.split('-').map(Number)
                  const dt = new Date(y, m, 1)
                  onAnchorChange(toLocalISODate(dt))
                }}
              >
                ›
              </button>
              <span className="schedule-toolbar__tz">GMT+3</span>
            </div>
            <div className="schedule-toolbar__center">
              {(() => {
                const [yy, mm] = anchor.split('-').map(Number)
                return new Date(yy, mm - 1, 1).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })
              })()}
            </div>
            <div className="schedule-toolbar__views" role="tablist">
              {(
                [
                  ['month', 'Месяц'],
                  ['twoWeeks', '2 недели'],
                  ['week', 'Неделя'],
                  ['day', 'День'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={view === k}
                  className={`schedule-view-tab${view === k ? ' schedule-view-tab--active' : ''}`}
                  onClick={() => onViewChange(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="schedule-month">
            <div className="schedule-month__dow">
              {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => (
                <div key={d} className="schedule-month__dow-cell">
                  {d}
                </div>
              ))}
            </div>
            <div className="schedule-month__cells">
              {monthMatrix(anchor).map(({ iso, inMonth }) => {
                const dayTs = tasksForDay(iso)
                return (
                  <div
                    key={iso}
                    className={`schedule-month__cell${inMonth ? '' : ' schedule-month__cell--muted'}`}
                  >
                    <span className="schedule-month__num">{Number(iso.split('-')[2])}</span>
                    <div className="schedule-month__list">
                      {dayTs.slice(0, 3).map((t) => (
                        <div
                          key={t.id}
                          role="presentation"
                          className={`schedule-month__item schedule-month__item--${t.priority}`}
                          onContextMenu={(e) => {
                            e.preventDefault()
                            setTaskMenu({ x: e.clientX, y: e.clientY, task: t })
                          }}
                        >
                          {t.scheduleStart ? `${t.scheduleStart} ` : ''}
                          {t.title.slice(0, 22)}
                          {t.title.length > 22 ? '…' : ''}
                        </div>
                      ))}
                      {dayTs.length > 3 ? (
                        <div className="schedule-month__more">ещё {dayTs.length - 3}</div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      <div className="schedule-page__footer">
        <Link to="/tasks" className="btn btn--ghost">
          Редактировать задачи
        </Link>
        <Link to="/" className="btn btn--primary">
          На главную
        </Link>
      </div>

      {taskMenu ? (
        <ContextMenu
          x={taskMenu.x}
          y={taskMenu.y}
          items={taskContextItems(taskMenu.task)}
          onClose={() => setTaskMenu(null)}
        />
      ) : null}
      {roleFilterMenu ? (
        <ContextMenu
          x={roleFilterMenu.x}
          y={roleFilterMenu.y}
          items={roleFilterMenuItems}
          onClose={() => setRoleFilterMenu(null)}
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
