import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useNotify } from '../context/NotifyContext'
import ithubLogo from '../assets/ithub-logo.svg'
import { setDocumentTitle } from '../lib/documentTitle'

const titles: Record<string, string> = {
  '/': 'Главная',
  '/schedule': 'Расписание',
  '/tasks': 'Задачи',
}

const tabSection: Record<string, string> = {
  '/': 'Главная',
  '/schedule': 'Расписание',
  '/tasks': 'Задачи',
}

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function IconMenu() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

function IconHelp() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" />
    </svg>
  )
}

function IconBell() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}

function IconThumb() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  )
}

export function Layout({ children }: { children?: ReactNode }) {
  const { state, logout } = useApp()
  const { notify } = useNotify()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  const title = titles[location.pathname] ?? 'Распределение и контроль задач'
  const me = state.employees.find((e) => e.id === state.currentUserId)
  const profileTitle = me ? `${me.name} · ${me.email}` : ''

  useEffect(() => {
    setDocumentTitle(tabSection[location.pathname] ?? 'Раздел')
  }, [location.pathname])

  useEffect(() => {
    setMobileNavOpen(false)
    setUserMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!userMenuOpen) return
    const onDoc = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [userMenuOpen])

  const closeMobileNav = () => setMobileNavOpen(false)

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `topnav-link${isActive ? ' topnav-link--active' : ''}`

  return (
    <div className="app-shell">
      <header className={`app-header${mobileNavOpen ? ' app-header--nav-open' : ''}`}>
        <div className="app-header__bar">
          <button
            type="button"
            className="topnav-menu-btn"
            aria-label={mobileNavOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen((o) => !o)}
          >
            <IconMenu />
          </button>

          <div className="app-header__start">
            <NavLink to="/" className="app-header__logo" end onClick={closeMobileNav}>
              <img
                src={ithubLogo}
                alt="ИТ Хаб"
                className="app-header__logo-img"
                width={88}
                height={62}
                decoding="async"
              />
            </NavLink>

            <nav className="topnav" aria-label="Основное меню" onClick={closeMobileNav}>
              <NavLink to="/" end className={linkClass}>
                Главная
              </NavLink>
              <NavLink to="/schedule" className={linkClass}>
                Расписание
              </NavLink>
              <NavLink to="/tasks" className={linkClass}>
                Задачи
              </NavLink>
            </nav>
          </div>

          <div className="app-header__actions">
            <div className="header-toolbar">
              <button
                type="button"
                className="header-icon-btn"
                title="Справка"
                aria-label="Справка"
                onClick={() =>
                  notify(
                    'Справка: обратитесь к администратору учебного отдела АНО ПО «ИТ Хаб».',
                    'info',
                  )
                }
              >
                <IconHelp />
              </button>
              <button
                type="button"
                className="header-icon-btn header-icon-btn--bell"
                title="Уведомления"
                aria-label="Уведомления"
                onClick={() =>
                  notify('Список уведомлений будет доступен в следующих версиях сервиса.', 'info')
                }
              >
                <IconBell />
              </button>
              <button
                type="button"
                className="header-icon-btn"
                title="Обратная связь"
                aria-label="Нравится"
                onClick={() => notify('Спасибо! Канал обратной связи будет подключён позже.', 'success')}
              >
                <IconThumb />
              </button>
            </div>
            {me ? (
              <div className="header-user-wrap" ref={userMenuRef}>
                <button
                  type="button"
                  className="header-user-trigger"
                  title={profileTitle}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Меню профиля"
                  onClick={() => setUserMenuOpen((o) => !o)}
                >
                  <span className="header-user__meta">
                    <span className="header-user__name">{me.name}</span>
                    <span className="header-user__role">{me.role}</span>
                  </span>
                  <span className="header-user__avatar" aria-hidden>
                    {userInitials(me.name)}
                  </span>
                </button>
                {userMenuOpen ? (
                  <div className="header-user-menu" role="menu">
                    <button
                      type="button"
                      className="header-user-menu__item"
                      role="menuitem"
                      onClick={async () => {
                        setUserMenuOpen(false)
                        await logout()
                        navigate('/login', { replace: true })
                      }}
                    >
                      Выйти
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

      </header>

      {mobileNavOpen ? (
        <div
          className="nav-drawer-backdrop"
          aria-hidden
          onClick={closeMobileNav}
        />
      ) : null}

      <main className={`main-content content${location.pathname === '/schedule' ? ' main-content--schedule' : ''}`}>
        {location.pathname !== '/schedule' ? (
          <div className="page-head">
          </div>
        ) : null}
        <div className="app-main-primary">{children ?? <Outlet />}</div>
      </main>
    </div>
  )
}
