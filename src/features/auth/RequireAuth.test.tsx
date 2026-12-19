import { screen } from '@testing-library/react'
import { renderRoutes } from '../../test/renderWithAuth'
import { RequireAuth } from './RequireAuth'

const routes = [
  { path: '/login', element: <p>Login-Seite</p> },
  {
    element: <RequireAuth />,
    children: [{ path: '/', element: <p>Startseite</p> }],
  },
  {
    element: <RequireAuth adminOnly />,
    children: [{ path: '/admin', element: <p>Verwaltung</p> }],
  },
]

describe('RequireAuth', () => {
  it('leitet ohne Anmeldung auf /login mit Rücksprungziel', () => {
    const { router } = renderRoutes(routes, 'signedOut', '/admin')
    expect(screen.getByText('Login-Seite')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?weiter=%2Fadmin')
  })

  it('zeigt während des Ladens einen Hinweis', () => {
    renderRoutes(routes, 'loading', '/')
    expect(screen.getByRole('status')).toHaveTextContent('Wird geladen')
  })

  it('zeigt angemeldeten Trainern die Seite', () => {
    renderRoutes(routes, 'trainer', '/')
    expect(screen.getByText('Startseite')).toBeInTheDocument()
  })

  it('leitet Trainer von Admin-Seiten auf die Startseite', () => {
    renderRoutes(routes, 'trainer', '/admin')
    expect(screen.getByText('Startseite')).toBeInTheDocument()
    expect(screen.queryByText('Verwaltung')).not.toBeInTheDocument()
  })

  it('zeigt Admins die Admin-Seite', () => {
    renderRoutes(routes, 'admin', '/admin')
    expect(screen.getByText('Verwaltung')).toBeInTheDocument()
  })
})
