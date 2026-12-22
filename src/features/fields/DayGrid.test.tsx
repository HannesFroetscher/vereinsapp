import { render, screen } from '@testing-library/react'
import { DayGrid } from './DayGrid'
import type { BookingRow } from './api'

const venues = [
  {
    id: 'v',
    name: 'Mortin',
    fields: [{ id: 'f1', name: 'Kunstrasen Nord', short_name: 'KR Nord' }],
  },
]
const booking: BookingRow = {
  id: 'b1',
  field_id: 'f1',
  date: '2026-12-21',
  start_time: '17:00:00',
  end_time: '18:30:00',
  team_id: 't',
  kind: 'training',
  cabin: '3',
  cabin_guest: null,
  with_buffer: true,
  note: null,
  event_id: null,
  is_request: false,
  teams: { name: 'U11', color: '#00B0F0', field_need: 'halb' },
}

describe('DayGrid', () => {
  it('Buchung 17:00–18:30 überspannt 6 Kästchen plus graues Kabinen-Kästchen davor', () => {
    render(<DayGrid date="2026-12-21" venues={venues} bookings={[booking]} />)
    const block = screen.getByRole('button', { name: 'U11 17:00–18:30, Kabine 3' })
    // Raster 9–21 Uhr = 48 Kästchen; Block ab 16:45 (Puffer) = Kästchen 31, Länge 7 Kästchen
    expect(parseFloat(block.style.left)).toBeCloseTo((31 / 48) * 100, 2)
    expect(block.style.width).toMatch(/14\.58/) // 7 von 48 Kästchen breit
    const cabin = block.firstElementChild as HTMLElement
    expect(cabin.textContent).toBe('3')
    expect(parseFloat(cabin.style.width)).toBeCloseTo((1 / 7) * 100, 2)
  })
  it('ohne Klick-Handler gibt es keine anklickbaren Kästchen', () => {
    render(<DayGrid date="2026-12-21" venues={venues} bookings={[]} />)
    expect(screen.queryByRole('button', { name: /KR Nord 15:00/ })).toBeNull()
  })
})
