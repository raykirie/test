import type { AppData, Task } from '../types'

export const SEED_EMPLOYEES: AppData['employees'] = [
  {
    id: 'e1',
    name: 'Орлова Марина Сергеевна',
    role: 'Учащийся',
    email: 'orlova@ithub.edu',
  },
  {
    id: 'e2',
    name: 'Тест Александр Тестович',
    role: 'Преподаватель',
    email: 'test@ithub.edu',
  },
]

const now = new Date()
const iso = (d: Date) => d.toISOString().slice(0, 10)
const today = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate()))

export const SEED_TASKS: Task[] = [
  {
    id: 't1',
    title: 'Подготовить отчёт по зачислению за семестр',
    description: 'Сводная таблица и краткие выводы для руководства.',
    assigneeId: 'e1',
    status: 'in_progress',
    priority: 'high',
    dueDate: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 5)),
    scheduleStart: '10:00',
    scheduleEnd: '11:30',
    createdAt: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3)),
    updatedAt: iso(now),
  },
  {
    id: 't2',
    title: 'Согласовать график аттестаций',
    description: 'Согласование с преподавательским составом, внесение правок в методические материалы.',
    assigneeId: 'У1',
    status: 'review',
    priority: 'high',
    dueDate: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2)),
    scheduleStart: '14:00',
    scheduleEnd: '15:30',
    createdAt: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7)),
    updatedAt: iso(now),
  },
  {
    id: 't3',
    title: 'Обновить методические рекомендации по курсу «Веб-разработка»',
    description: 'Версия 2.1, учесть новые требования партнёров.',
    assigneeId: 'e1',
    status: 'new',
    priority: 'medium',
    dueDate: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14)),
    scheduleStart: null,
    scheduleEnd: null,
    createdAt: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)),
    updatedAt: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)),
  },
  {
    id: 't4',
    title: 'Проверить комплект документов для гос. аккредитации (раздел УО)',
    description: 'Чек-лист и замечания в общую папку.',
    assigneeId: 'e1',
    status: 'done',
    priority: 'high',
    dueDate: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2)),
    scheduleStart: null,
    scheduleEnd: null,
    createdAt: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 20)),
    updatedAt: iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 2)),
  },
  {
    id: 't5',
    title: 'Предзащита проекта (Frontend)',
    description: 'ПРА · ауд. Ц1 105',
    assigneeId: 'e2',
    status: 'in_progress',
    priority: 'high',
    dueDate: today,
    scheduleStart: '15:00',
    scheduleEnd: '16:30',
    createdAt: today,
    updatedAt: iso(now),
  },
]
