import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import path from 'node:path'
import db from './db'

await import('./seed')

const app = express()
app.use(express.json())
app.use(cookieParser())
app.use(cors({ origin: true, credentials: true }))

const SESSION_COOKIE = 'baobab_session'
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000

type EmployeeRow = { id: string; name: string; role: string; email: string; password_hash: string }
type TaskRow = {
  id: string; title: string; description: string; assignee_id: string;
  status: string; priority: string; due_date: string;
  schedule_start: string | null; schedule_end: string | null;
  created_at: string; updated_at: string
}

function taskToApi(row: TaskRow) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    assigneeId: row.assignee_id,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    scheduleStart: row.schedule_start,
    scheduleEnd: row.schedule_end,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function employeeToApi(row: EmployeeRow) {
  return { id: row.id, name: row.name, role: row.role, email: row.email }
}

function getSessionUser(req: express.Request): EmployeeRow | null {
  const userId = req.cookies?.[SESSION_COOKIE]
  if (!userId) return null
  return db.prepare('SELECT * FROM employees WHERE id = ?').get(userId) as EmployeeRow | null
}

function bootstrapPayload(user: EmployeeRow) {
  const employees = (db.prepare('SELECT * FROM employees').all() as EmployeeRow[])
  const tasks = (db.prepare('SELECT * FROM tasks ORDER BY created_at DESC').all() as TaskRow[])
  return {
    user: employeeToApi(user),
    employees: employees.map(employeeToApi),
    tasks: tasks.map(taskToApi),
  }
}

app.get('/api/bootstrap', (req, res) => {
  const user = getSessionUser(req)
  if (!user) return res.status(401).json({ error: 'Не авторизован' })
  res.json(bootstrapPayload(user))
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {}
  if (!email || !password) return res.status(400).json({ error: 'Введите email и пароль' })

  const user = db.prepare('SELECT * FROM employees WHERE email = ?').get(email) as EmployeeRow | null
  if (!user) return res.status(401).json({ error: 'Неверный email или пароль' })

  const valid = await Bun.password.verify(password, user.password_hash)
  if (!valid) return res.status(401).json({ error: 'Неверный email или пароль' })

  res.cookie(SESSION_COOKIE, user.id, { httpOnly: true, maxAge: COOKIE_MAX_AGE, sameSite: 'lax' })
  res.json(bootstrapPayload(user))
})

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE)
  res.json({ ok: true })
})

app.post('/api/tasks', (req, res) => {
  const user = getSessionUser(req)
  if (!user) return res.status(401).json({ error: 'Не авторизован' })

  const { title, description, assigneeId, status, priority, dueDate, scheduleStart, scheduleEnd } = req.body ?? {}
  if (!title?.trim()) return res.status(400).json({ error: 'Укажите название задачи' })
  if (!assigneeId) return res.status(400).json({ error: 'Укажите исполнителя' })
  if (!dueDate) return res.status(400).json({ error: 'Укажите дедлайн' })

  const id = crypto.randomUUID()
  const now = new Date().toISOString().slice(0, 10)

  db.prepare(
    `INSERT INTO tasks (id, title, description, assignee_id, status, priority, due_date, schedule_start, schedule_end, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, title.trim(), (description ?? '').trim(), assigneeId, status ?? 'new', priority ?? 'medium', dueDate, scheduleStart ?? null, scheduleEnd ?? null, now, now)

  const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as TaskRow
  res.status(201).json(taskToApi(row))
})

app.patch('/api/tasks/:id', (req, res) => {
  const user = getSessionUser(req)
  if (!user) return res.status(401).json({ error: 'Не авторизован' })

  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as TaskRow | null
  if (!existing) return res.status(404).json({ error: 'Задача не найдена' })

  const allowed = ['title', 'description', 'assigneeId', 'status', 'priority', 'dueDate', 'scheduleStart', 'scheduleEnd'] as const
  const columnMap: Record<string, string> = {
    assigneeId: 'assignee_id',
    dueDate: 'due_date',
    scheduleStart: 'schedule_start',
    scheduleEnd: 'schedule_end',
  }

  const sets: string[] = []
  const values: unknown[] = []

  for (const key of allowed) {
    if (key in req.body) {
      const col = columnMap[key] ?? key
      sets.push(`${col} = ?`)
      values.push(req.body[key] ?? null)
    }
  }

  if (sets.length === 0) return res.status(400).json({ error: 'Нет полей для обновления' })

  sets.push('updated_at = ?')
  values.push(new Date().toISOString().slice(0, 10))
  values.push(req.params.id)

  db.prepare(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`).run(...values)

  const updated = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as TaskRow
  res.json(taskToApi(updated))
})

app.delete('/api/tasks/:id', (req, res) => {
  const user = getSessionUser(req)
  if (!user) return res.status(401).json({ error: 'Не авторизован' })

  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id) as TaskRow | null
  if (!existing) return res.status(404).json({ error: 'Задача не найдена' })

  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

const isProduction = process.env.NODE_ENV === 'production'
if (isProduction) {
  const distPath = path.join(import.meta.dir, '..', 'dist')
  app.use(express.static(distPath))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

const port = parseInt(process.env.PORT ?? '3000', 10)
app.listen(port, () => {
  console.log(`API server running on http://localhost:${port}`)
})
