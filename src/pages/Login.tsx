import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useNotify } from '../context/NotifyContext'
import { setDocumentTitle } from '../lib/documentTitle'
import { BootSpinner } from '../components/BootSpinner'
import ithubLogo from '../assets/ithub-logo.svg'

function IconHelp() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" />
    </svg>
  )
}

export function Login() {
  const { state, login, apiReady } = useApp()
  const { notify } = useNotify()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [privacyOpen, setPrivacyOpen] = useState(false)

  useEffect(() => {
    if (state.session) return
    setDocumentTitle('Вход')
  }, [state.session])

  if (apiReady && state.session) return <Navigate to="/" replace />

  if (!apiReady) {
    return (
      <div className="auth-page">
        <div className="app-boot auth-boot" role="status" aria-busy="true">
          <BootSpinner label="Проверка сессии" />
        </div>
      </div>
    )
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    const trimmed = email.trim()
    if (!trimmed.includes('@') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Введите email целиком, например test@ithub.edu')
      return
    }
    const r = await login(trimmed, password)
    if (r.ok) navigate('/', { replace: true })
    else setError(r.error)
  }

  return (
    <div className="auth-page">
      <header className="auth-header">
        <Link to="/login" className="auth-header__logo">
          <img src={ithubLogo} alt="ИТ Хаб" width={124} height={88} className="auth-header__logo-img" />
        </Link>
        <div className="auth-header__actions">
          <button
            type="button"
            className="auth-header__help"
            title="Справка"
            aria-label="Справка"
            onClick={() =>
              notify(
                'По вопросам доступа обратитесь к администратору учебного отдела АНО ПО «ИТ Хаб».',
                'info',
              )
            }
          >
            <IconHelp />
          </button>
        </div>
      </header>

      <div className="auth-body">
        <div className="auth-card">
          <h1 className="auth-card__title">Добро пожаловать!</h1>
          <form className="auth-form" onSubmit={onSubmit} noValidate>
            <div className="auth-field">
              <label htmlFor="auth-email" className="visually-hidden">
                Email
              </label>
              <input
                id="auth-email"
                type="text"
                inputMode="email"
                autoComplete="username"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="auth-input"
              />
            </div>
            <div className="auth-field">
              <label htmlFor="auth-password" className="visually-hidden">
                Пароль
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete="current-password"
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-input"
              />
            </div>
            {error ? <p className="auth-error">{error}</p> : null}
            <button type="submit" className="btn btn--primary auth-submit">
              Войти
            </button>
          </form>
          <button
            type="button"
            className="auth-link auth-link--primary"
            onClick={() =>
              notify(
                'Для восстановления пароля обратитесь к администратору учебного отдела или в техническую поддержку.',
                'info',
              )
            }
          >
            Забыли пароль?
          </button>
          <button type="button" className="auth-link auth-link--muted" onClick={() => setPrivacyOpen(true)}>
            Политика конфиденциальности
          </button>
        </div>
      </div>

      {privacyOpen ? (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            className="modal auth-privacy-modal scroll-reveal"
            role="dialog"
            aria-modal
            onClick={(ev) => ev.stopPropagation()}
          >
            <h2>Политика конфиденциальности</h2>
            <p>
              Настоящий документ описывает порядок обработки персональных данных пользователей
              этого веб-сервиса (распределение и контроль задач учебного отдела). Данные используются в служебных целях:
              учёт поручений и контроль сроков. Сервис рассчитан как автономное приложение; интеграция с иными
              системами не обязательна. Передача третьим лицам не осуществляется, кроме случаев,
              предусмотренных законодательством РФ.
            </p>
            <p>
              Актуальная редакция политики может быть предоставлена по запросу администрации
              организации.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn btn--primary" onClick={() => setPrivacyOpen(false)}>
                Понятно
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
