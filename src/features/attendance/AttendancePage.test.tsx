import { fireEvent, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { renderRoutes } from '../../test/renderWithAuth'
import { AttendancePage } from './AttendancePage'

const mocks = vi.hoisted(() => ({
  canEdit: true,
  mutate: vi.fn(),
  marks: { a: 'entschuldigt' } as Record<string, string>,
}))
const person = (id: string, last: string, squad_role = 'spieler') => ({
  id,
  team_id: 't1',
  first_name: 'X',
  last_name: last,
  birth_date: null,
  captain_role: null,
  is_active: true,
  squad_role,
  created_at: '',
})

vi.mock('../fields/EventFieldInfo', () => ({ EventFieldInfo: () => null }))
vi.mock('../buses/EventBusInfo', () => ({ EventBusInfo: () => null }))
vi.mock('../camera/EventCameraInfo', () => ({ EventCameraInfo: () => null }))
vi.mock('../reports/GameReportCard', () => ({ GameReportCard: () => null }))
vi.mock('../teams/api', () => ({
  useTeam: () => ({ isLoading: false, data: { id: 't1', name: 'U11' } }),
  usePlayers: () => ({
    isLoading: false,
    data: [
      person('a', 'Ahorn'),
      person('b', 'Birke'),
      person('c', 'Eiche'),
      person('s', 'Kiefer', 'co_trainer'),
    ],
  }),
  useCanEditTeam: () => mocks.canEdit,
}))
vi.mock('./api', () => ({
  useEvent: () => ({
    isLoading: false,
    data: {
      id: 'e1',
      team_id: 't1',
      type: 'training',
      starts_at: '2026-12-19T16:15:00Z',
      ends_at: null,
    },
  }),
  useAttendance: () => ({ isLoading: false, data: mocks.marks }),
  useSetAttendance: () => ({ isPending: false, isError: false, mutate: mocks.mutate }),
  useAdjacentEvents: () => ({
    data: { prev: null, next: { id: 'e2', type: 'training', starts_at: '2026-12-21T16:15:00Z' } },
  }),
}))

const routes = [{ path: '/anwesenheit/termin/:eventId', element: <AttendancePage /> }]

describe('AttendancePage', () => {
  beforeEach(() => mocks.mutate.mockClear())

  it('„Alle anwesend" setzt nur Spieler ohne Eintrag', () => {
    mocks.canEdit = true
    renderRoutes(routes, 'trainer', '/anwesenheit/termin/e1')
    expect(screen.getByText('0 / 3 anwesend')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Alle anwesend' }))
    expect(mocks.mutate).toHaveBeenCalledWith([
      { playerId: 'b', status: 'anwesend' },
      { playerId: 'c', status: 'anwesend' },
    ])
  })

  it('erneutes Tippen auf den aktiven Status entfernt ihn', () => {
    mocks.canEdit = true
    renderRoutes(routes, 'trainer', '/anwesenheit/termin/e1')
    fireEvent.click(screen.getByRole('button', { name: 'Ahorn X: entschuldigt' }))
    expect(mocks.mutate).toHaveBeenCalledWith([{ playerId: 'a', status: null }])
  })

  it('ohne Recht sind die Knöpfe deaktiviert und „Alle anwesend" fehlt', () => {
    mocks.canEdit = false
    renderRoutes(routes, 'trainer', '/anwesenheit/termin/e1')
    expect(screen.queryByRole('button', { name: 'Alle anwesend' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Birke X: anwesend' })).toBeDisabled()
    expect(screen.getByText('Co-Trainer & Betreuer')).toBeInTheDocument()
  })
})

describe('AttendancePage – blättern', () => {
  it('zeigt einen Link zum nächsten Termin, keinen zum vorherigen', () => {
    mocks.canEdit = true
    renderRoutes(routes, 'trainer', '/anwesenheit/termin/e1')
    const nav = screen.getByRole('navigation', { name: 'Termine blättern' })
    const links = nav.querySelectorAll('a')
    expect(links).toHaveLength(1)
    expect(links[0].getAttribute('href')).toBe('/anwesenheit/termin/e2')
  })
})

describe('AttendancePage – Alle abwesend', () => {
  it('zweites Tippen entfernt alle Spieler-Einträge', () => {
    mocks.canEdit = true
    mocks.marks = { a: 'anwesend', b: 'anwesend', c: 'anwesend' }
    mocks.mutate.mockClear()
    renderRoutes(routes, 'trainer', '/anwesenheit/termin/e1')
    fireEvent.click(screen.getByRole('button', { name: 'Alle abwesend' }))
    expect(mocks.mutate).toHaveBeenCalledWith([
      { playerId: 'a', status: null },
      { playerId: 'b', status: null },
      { playerId: 'c', status: null },
    ])
    mocks.marks = { a: 'entschuldigt' }
  })
})
