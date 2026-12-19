import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'

interface Props {
  /** Nur Admins dürfen die Route sehen; Trainer werden zur Startseite geleitet. */
  adminOnly?: boolean
  children?: ReactNode
}

/** Schützt Routen: ohne Anmeldung Weiterleitung auf /login?weiter=<Pfad>. */
export function RequireAuth({ adminOnly = false, children }: Props) {
  const { state, isAdmin } = useAuth()
  const location = useLocation()

  if (state.status === 'loading') {
    return (
      <div role="status" className="p-8 text-center text-slate-500">
        Wird geladen …
      </div>
    )
  }
  if (state.status === 'signedOut') {
    const weiter = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`/login?weiter=${weiter}`} replace />
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/" replace />
  }
  return children ?? <Outlet />
}
