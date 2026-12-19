import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { AuthContext } from '../auth/AuthContext'
import { fakeAuth } from '../../test/renderWithAuth'
import { PlayerNotes } from './PlayerNotes'

const mocks = vi.hoisted(() => ({ save: vi.fn() }))
vi.mock('./api', () => ({
  usePlayerNotes: () => ({
    data: [
      {
        id: 'n1',
        player_id: 'p1',
        body: 'Eigene Notiz',
        created_by: 'trainer-id',
        created_at: '2026-12-01T10:00:00Z',
        updated_at: '2026-12-01T10:00:00Z',
        profiles: { full_name: 'Toni Trainer' },
      },
      {
        id: 'n2',
        player_id: 'p1',
        body: 'Fremde Notiz',
        created_by: 'other-id',
        created_at: '2026-11-01T10:00:00Z',
        updated_at: '2026-11-01T10:00:00Z',
        profiles: { full_name: 'Co Trainer' },
      },
    ],
  }),
  useSaveNote: () => ({ isPending: false, error: null, mutate: mocks.save }),
  useDeleteNote: () => ({ mutate: vi.fn() }),
}))

const renderAs = () =>
  render(
    <AuthContext.Provider value={fakeAuth('trainer')}>
      <PlayerNotes playerId="p1" />
    </AuthContext.Provider>,
  )

describe('PlayerNotes', () => {
  it('Speichern ist bei leerem Feld deaktiviert und ruft sonst die Mutation auf', () => {
    renderAs()
    const btn = screen.getByRole('button', { name: 'Notiz speichern' })
    expect(btn).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Neue Notiz'), { target: { value: '  Guter Pass  ' } })
    fireEvent.click(btn)
    expect(mocks.save).toHaveBeenCalledWith({ body: 'Guter Pass' }, expect.anything())
  })

  it('nur eigene Notizen haben Bearbeiten/Löschen; Hinweis zur Sichtbarkeit', () => {
    renderAs()
    expect(screen.getAllByRole('button', { name: 'Bearbeiten' })).toHaveLength(1)
    expect(screen.getByText(/Sichtbar nur für die Trainer/)).toBeInTheDocument()
    expect(screen.queryByText(/Gesundheitsdaten/)).toBeNull()
  })
})
