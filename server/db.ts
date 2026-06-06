import { Database } from 'bun:sqlite'
import path from 'node:path'

const dbPath = process.env.SQLITE_PATH ?? path.join(import.meta.dir, '..', 'data', 'app.db')

const dir = path.dirname(dbPath)
await Bun.write(path.join(dir, '.gitkeep'), '')

const db = new Database(dbPath, { create: true })
db.exec('PRAGMA journal_mode = WAL')
db.exec('PRAGMA foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id   TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL DEFAULT ''
  )
`)

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id             TEXT PRIMARY KEY,
    title          TEXT NOT NULL,
    description    TEXT NOT NULL DEFAULT '',
    assignee_id    TEXT NOT NULL REFERENCES employees(id),
    status         TEXT NOT NULL DEFAULT 'new',
    priority       TEXT NOT NULL DEFAULT 'medium',
    due_date       TEXT NOT NULL,
    schedule_start TEXT,
    schedule_end   TEXT,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL
  )
`)

export default db
