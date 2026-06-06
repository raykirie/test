import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { NotifyProvider } from './context/NotifyContext'
import { ScrollbarReveal } from './components/ScrollbarReveal'
import { CookieBanner } from './components/CookieBanner'
import { RequireAuth } from './components/RequireAuth'
import { Layout } from './components/Layout'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { Tasks } from './pages/Tasks'
import { Schedule } from './pages/Schedule'

export function App() {
  return (
    <AppProvider>
      <NotifyProvider>
        <ScrollbarReveal />
        <BrowserRouter>
          <CookieBanner />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<RequireAuth />}>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="tasks" element={<Tasks />} />
                <Route path="schedule" element={<Schedule />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </NotifyProvider>
    </AppProvider>
  )
}
