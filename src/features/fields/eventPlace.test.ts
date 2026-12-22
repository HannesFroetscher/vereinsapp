import { describe, expect, it } from 'vitest'
import { toUtcIso } from '../../lib/zonedTime'
import type { Booking } from './grid'
import { eventPlace } from './eventPlace'

const venues = [
  { name: 'Mortin', fields: [{ id: 'kn', name: 'Kunstrasen Nord' }] },
  { name: 'Moos', fields: [{ id: 'km', name: 'Kunstrasen' }] },
]
const ev = {
  id: 'e1',
  team_id: 't1',
  starts_at: toUtcIso('2026-12-22', '17:00'),
  ends_at: toUtcIso('2026-12-22', '18:30'),
  location: null as string | null,
}
const booking = (over: Partial<Booking>): Booking => ({
  id: 'b1',
  field_id: 'km',
  date: '2026-12-22',
  start_time: '17:00',
  end_time: '18:30',
  team_id: 't1',
  kind: 'training',
  cabin: null,
  cabin_guest: null,
  with_buffer: true,
  note: null,
  event_id: null,
  is_request: false,
  ...over,
})

describe('eventPlace', () => {
  it('zeigt das gebuchte Feld auch ohne Verknüpfung (gleiche Mannschaft, gleiche Zeit)', () => {
    expect(eventPlace(ev, [booking({})], venues)).toBe('Moos · Kunstrasen')
  })
  it('bevorzugt die Buchung vor dem eingetragenen Ort', () => {
    expect(
      eventPlace(
        { ...ev, location: 'Mortin · Kunstrasen Nord' },
        [booking({ event_id: 'e1' })],
        venues,
      ),
    ).toBe('Moos · Kunstrasen')
  })
  it('fällt ohne Buchung auf den Ort zurück (z. B. St. Leonhard)', () => {
    expect(eventPlace({ ...ev, location: 'St. Leonhard' }, [], venues)).toBe('St. Leonhard')
  })
  it('ignoriert Buchungen anderer Mannschaften und liefert sonst null', () => {
    expect(eventPlace(ev, [booking({ team_id: 't2' })], venues)).toBeNull()
  })
  it('listet mehrere Felder einmalig', () => {
    const bs = [booking({ event_id: 'e1' }), booking({ id: 'b2', field_id: 'kn', event_id: 'e1' })]
    expect(eventPlace(ev, bs, venues)).toBe('Moos · Kunstrasen + Mortin · Kunstrasen Nord')
  })
})
