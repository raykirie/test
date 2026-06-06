import db from './db'

const password = process.env.DEMO_PASSWORD ?? 'demo123'
const hash = await Bun.password.hash(password)

db.prepare('UPDATE employees SET password_hash = ?').run(hash)
const count = db.prepare('SELECT COUNT(*) as cnt FROM employees').get() as { cnt: number }

console.log(`Updated password for ${count.cnt} employees`)
