import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { AdminPage } from './features/admin/AdminPage'
import { SeasonsAdmin } from './features/admin/SeasonsAdmin'
import { TeamsAdmin } from './features/admin/TeamsAdmin'
import { TrainersAdmin } from './features/admin/TrainersAdmin'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { SetPasswordPage } from './features/auth/SetPasswordPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { HomePlaceholder } from './pages/HomePlaceholder'
import { MorePage } from './pages/MorePage'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/passwort-vergessen', element: <ForgotPasswordPage /> },
  { path: '/passwort-setzen', element: <SetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePlaceholder /> },
          { path: 'anwesenheit/*', element: <ComingSoonPage title="Anwesenheit" /> },
          { path: 'felder/*', element: <ComingSoonPage title="Felder" /> },
          { path: 'training/*', element: <ComingSoonPage title="Training" /> },
          { path: 'mehr', element: <MorePage /> },
          {
            element: <RequireAuth adminOnly />,
            children: [
              { path: 'admin', element: <AdminPage /> },
              { path: 'admin/trainer', element: <TrainersAdmin /> },
              { path: 'admin/mannschaften', element: <TeamsAdmin /> },
              { path: 'admin/saisonen', element: <SeasonsAdmin /> },
            ],
          },
          { path: '*', element: <ComingSoonPage title="Seite nicht gefunden" /> },
        ],
      },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
