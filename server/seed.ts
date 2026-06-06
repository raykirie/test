import db from './db'

const now = new Date()
const iso = (d: Date) => d.toISOString().slice(0, 10)
const today = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate()))

const employees = [
  { id: 'e1', name: 'Орлова Марина Сергеевна', role: 'Учащийся', email: 'orlova@ithub.edu' },
  { id: 'e2', name: 'Тест Александр Тестович', role: 'Преподаватель', email: 'test@ithub.edu' },
]

const password = process.env.DEMO_PASSWORD ?? 'demo123'
const hash = await Bun.password.hash(password)

const upsertEmployee = db.prepare(
  `INSERT INTO employees (id, name, role, email, password_hash)
   VALUES (?, ?, ?, ?, ?)
   ON CONFLICT(id) DO UPDATE SET name=excluded.name, role=excluded.role, email=excluded.email`,
)

for (const e of employees) {
  upsertEmployee.run(e.id, e.name, e.role, e.email, hash)
}

const tasks = [
  {
    id: 't1',
    title: 'Подготовить отчёт по зачислению за семестр',
    description: 'Сводная таблица и краткие выводы для руководства.',
    assignee_id: 'e1',
    status: 'in_progress',
    priority: 'high',
    due_date: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5)),
    schedule_start: '10:00',
    schedule_end: '11:30',
    created_at: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3)),
    updated_at: iso(now),
  },
  {
    id: 't2',
    title: 'Согласовать график аттестаций',
    description: 'Согласование с преподавательским составом, внесение правок в методические материалы.',
    assignee_id: 'e1',
    status: 'review',
    priority: 'high',
    due_date: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2)),
    schedule_start: '14:00',
    schedule_end: '15:30',
    created_at: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7)),
    updated_at: iso(now),
  },
  {
    id: 't3',
    title: 'Обновить методические рекомендации по курсу «Веб-разработка»',
    description: 'Версия 2.1, учесть новые требования партнёров.',
    assignee_id: 'e1',
    status: 'new',
    priority: 'medium',
    due_date: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14)),
    schedule_start: null,
    schedule_end: null,
    created_at: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)),
    updated_at: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)),
  },
  {
    id: 't4',
    title: 'Проверить комплект документов для гос. аккредитации (раздел УО)',
    description: 'Чек-лист и замечания в общую папку.',
    assignee_id: 'e1',
    status: 'done',
    priority: 'high',
    due_date: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2)),
    schedule_start: null,
    schedule_end: null,
    created_at: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 20)),
    updated_at: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2)),
  },
  {
    id: 't5',
    title: 'Предзащита проекта (Frontend)',
    description: 'ПРА · ауд. Ц1 105',
    assignee_id: 'e2',
    status: 'in_progress',
    priority: 'high',
    due_date: today,
    schedule_start: '15:00',
    schedule_end: '16:30',
    created_at: today,
    updated_at: iso(now),
  },
]

const upsertTask = db.prepare(
  `INSERT INTO tasks (id, title, description, assignee_id, status, priority, due_date, schedule_start, schedule_end, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
   ON CONFLICT(id) DO NOTHING`,
)

for (const t of tasks) {
  upsertTask.run(
    t.id, t.title, t.description, t.assignee_id, t.status, t.priority,
    t.due_date, t.schedule_start, t.schedule_end, t.created_at, t.updated_at,
  )
}

console.log(`Seeded ${employees.length} employees and ${tasks.length} tasks`)
