import { useApp } from '../context/AppContext'

export function CookieBanner() {
  const { state, setCookiesConsent } = useApp()
  if (state.preferences.cookiesConsent !== 'pending') return null

  return (
    <div className="cookie-banner" role="dialog" aria-labelledby="cookie-banner-title">
      <div className="cookie-banner__inner">
        <p id="cookie-banner-title" className="cookie-banner__text">
          Мы используем файлы cookie и обрабатываем данные, чтобы сайт работал стабильно и удобнее для вас.
          Продолжая пользоваться ресурсом, вы соглашаетесь с условиями обработки персональных данных.
        </p>
        <div className="cookie-banner__actions">
          <button
            type="button"
            className="btn btn--ghost cookie-banner__btn"
            onClick={() => setCookiesConsent('declined')}
          >
            Отказаться
          </button>
          <button
            type="button"
            className="btn btn--primary cookie-banner__btn"
            onClick={() => setCookiesConsent('accepted')}
          >
            Принять
          </button>
        </div>
      </div>
    </div>
  )
}
