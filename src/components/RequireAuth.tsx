import { Navigate, Outlet } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { BootSpinner } from './BootSpinner'

export function RequireAuth() {
  const { state, apiReady } = useApp()
  if (!apiReady) {
    return (
      <div className="app-boot" role="status" aria-busy="true">
        <BootSpinner />
      </div>
    )
  }
  if (!state.session) return <Navigate to="/login" replace />
  return <Outlet />
}
