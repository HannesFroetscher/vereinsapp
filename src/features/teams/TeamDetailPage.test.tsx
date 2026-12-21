import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { screen } from '@testing-library/react'
import { vi } from 'vitest'
import { renderRoutes } from '../../test/renderWithAuth'
import { TeamDetailPage } from './TeamDetailPage'

const mocks = vi.hoisted(() => ({ canEdit: false }))

vi.mock('./api', () => ({
  useTeam: () => ({ isLoading: false, data: { id: 't1', name: 'U13' } }),
  usePlayers: () => ({
    isLoading: false,
    data: [
      {
        id: 'p1',
        team_id: 't1',
        first_name: 'Paul',
        last_name: 'Berg',
        birth_date: '2013-02-14',
        home_club: 'St. Martin Moos',
        captain_role: 'C',
        is_active: true,
        squad_role: 'spieler',
        created_at: '',
      },
    ],
  }),
  useCanEditTeam: () => mocks.canEdit,
  useSavePlayer: () => ({ isPending: false, error: null, mutate: vi.fn() }),
  useDeletePlayer: () => ({ isPending: false, error: null, mutate: vi.fn() }),
  useSetTeamColor: () => ({ isPending: false, error: null, mutate: vi.fn() }),
}))

const routes = [{ path: '/mannschaften/:teamId', element: <TeamDetailPage /> }]
const wrap = (n: React.ReactNode) => (
  <QueryClientProvider client={new QueryClient()}>{n}</QueryClientProvider>
)

describe('TeamDetailPage', () => {
  it('zeigt ohne Recht keine Bearbeiten-Knöpfe', () => {
    mocks.canEdit = false
    renderRoutes(routes, 'trainer', '/mannschaften/t1', wrap)
    expect(screen.getByText(/Berg Paul/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Spieler hinzufügen' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Bearbeiten' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Farbe im Feldplan/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Nur lesen/)).toBeInTheDocument()
  })
  it('zeigt mit Recht die Bearbeiten-Knöpfe', () => {
    mocks.canEdit = true
    renderRoutes(routes, 'trainer', '/mannschaften/t1', wrap)
    expect(screen.getByRole('button', { name: 'Spieler hinzufügen' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Farbe im Feldplan/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bearbeiten' })).toBeInTheDocument()
  })
})
