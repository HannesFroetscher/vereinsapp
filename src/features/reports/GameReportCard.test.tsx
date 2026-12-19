import { fireEvent, render, screen } from '@testing-library/react'
import { GameReportCard } from './GameReportCard'

const mutate = vi.fn()
vi.mock('./api', () => ({
  useSaveReport: () => ({ mutate, isPending: false, error: null }),
}))

const past = {
  id: 'e',
  goals_for: null,
  goals_against: null,
  report: null,
  starts_at: '2020-01-01T10:00:00Z',
}

describe('GameReportCard', () => {
  it('Trainer trägt Ergebnis und Bericht ein', () => {
    render(<GameReportCard event={past} canEdit />)
    fireEvent.click(screen.getByRole('button', { name: 'Eintragen' }))
    fireEvent.change(screen.getByLabelText('Tore eigene Mannschaft'), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText('Tore Gegner'), { target: { value: '1' } })
    fireEvent.change(screen.getByRole('textbox', { name: /Spielbericht/ }), {
      target: { value: ' Gutes Spiel ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(mutate.mock.calls[0][0]).toEqual({
      goals_for: 3,
      goals_against: 1,
      report: 'Gutes Spiel',
    })
  })
  it('nur ein Tor-Feld ausgefüllt → Speichern gesperrt', () => {
    render(<GameReportCard event={past} canEdit />)
    fireEvent.click(screen.getByRole('button', { name: 'Eintragen' }))
    fireEvent.change(screen.getByLabelText('Tore eigene Mannschaft'), { target: { value: '3' } })
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeDisabled()
  })
  it('ohne Recht und ohne Bericht nichts anzeigen; mit Bericht nur lesen', () => {
    const { container, rerender } = render(<GameReportCard event={past} canEdit={false} />)
    expect(container).toBeEmptyDOMElement()
    rerender(
      <GameReportCard
        event={{ ...past, goals_for: 2, goals_against: 0, report: 'Top' }}
        canEdit={false}
      />,
    )
    expect(screen.getByLabelText('Ergebnis')).toHaveTextContent('2 : 0')
    expect(screen.queryByRole('button')).toBeNull()
  })
})
