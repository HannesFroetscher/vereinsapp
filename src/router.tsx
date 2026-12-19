import { createBrowserRouter, type RouteObject } from 'react-router'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { LoginPage } from './features/auth/LoginPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { SetPasswordPage } from './features/auth/SetPasswordPage'
import { HomePlaceholder } from './pages/HomePlaceholder'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  { path: '/passwort-vergessen', element: <ForgotPasswordPage /> },
  { path: '/passwort-setzen', element: <SetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [{ index: true, element: <HomePlaceholder /> }],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
