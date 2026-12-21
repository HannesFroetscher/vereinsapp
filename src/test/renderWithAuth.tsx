import type { Session } from '@supabase/supabase-js'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { AuthContext, type AuthContextValue, type Profile } from '../features/auth/AuthContext'

export type TestUser = 'signedOut' | 'loading' | 'trainer' | 'admin'

export function fakeAuth(user: TestUser): AuthContextValue {
  const base = { signOut: async () => {}, reloadProfile: async () => {} }
  if (user === 'loading')
    return { ...base, isAdmin: false, state: { status: 'loading', session: null, profile: null } }
  if (user === 'signedOut')
    return { ...base, isAdmin: false, state: { status: 'signedOut', session: null, profile: null } }
  const profile: Profile = {
    id: user === 'admin' ? 'admin-id' : 'trainer-id',
    full_name: user === 'admin' ? 'Anton Admin' : 'Toni Trainer',
    role: user,
    username: null,
    created_at: '2026-01-01T00:00:00Z',
  }
  const session = { user: { id: profile.id } } as Session
  return { ...base, isAdmin: user === 'admin', state: { status: 'signedIn', session, profile } }
}

/** Rendert Routen mit einem Test-Auth-Kontext unter einem Memory-Router. */
export function renderRoutes(
  routes: RouteObject[],
  user: TestUser,
  initialPath: string,
  wrap?: (n: ReactNode) => ReactNode,
) {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  const tree = (
    <AuthContext.Provider value={fakeAuth(user)}>
      <RouterProvider router={router} />
    </AuthContext.Provider>
  )
  return { router, ...render(wrap ? wrap(tree) : tree) }
}
