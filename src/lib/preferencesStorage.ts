import type { AppPreferences, CookiesConsent } from '../types'

const PREF_KEY = 'baobab-preferences-v1'

const defaultPreferences = (): AppPreferences => ({
  sidebarCollapsed: false,
  cookiesConsent: 'pending',
})

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREF_KEY)
    if (!raw) return defaultPreferences()
    const o = JSON.parse(raw) as Record<string, unknown>
    if (!o || typeof o !== 'object') return defaultPreferences()
    let cookiesConsent: CookiesConsent = 'pending'
    const c = o.cookiesConsent
    if (c === 'accepted' || c === 'declined' || c === 'pending') cookiesConsent = c
    const sidebarCollapsed =
      typeof o.sidebarCollapsed === 'boolean' ? o.sidebarCollapsed : false
    return { sidebarCollapsed, cookiesConsent }
  } catch {
    return defaultPreferences()
  }
}

export function savePreferences(p: AppPreferences): void {
  localStorage.setItem(PREF_KEY, JSON.stringify(p))
}
