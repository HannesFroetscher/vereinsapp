import { describe, expect, it } from 'vitest'
import { toUtcIso } from '../../lib/zonedTime'
import type { Booking } from './grid'
import {
  mondayOf,
  otherPlaceGames,
  otherTeamEvents,
  printRange,
  type PrintEvent,
} from './weekPrint'

const booking = (over: Partial<Booking>): Booking => ({
  id: 'b1',
  field_id: 'f1',
  date: '2026-12-28',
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
const ev = (over: Partial<PrintEvent>): PrintEvent => ({
  id: 'e1',
  team_id: 't1',
  type: 'meisterschaft',
  starts_at: toUtcIso('2026-12-31', '18:15'),
  ends_at: null,
  is_home: false,
  opponent: 'Red Lions',
  location: 'Latsch',
  teams: { name: 'U10', color: '#FF0000' },
  ...over,
})

describe('weekPrint', () => {
  it('mondayOf', () => {
    expect(mondayOf('2027-01-03')).toBe('2026-12-28')
    expect(mondayOf('2026-12-28')).toBe('2026-12-28')
  })
  it('printRange: Werktag 15–21, Wochenende 10–18:30, erweitert um Buchungen', () => {
    expect(printRange('2026-12-28', [])).toEqual([900, 1260])
    expect(printRange('2027-01-02', [])).toEqual([600, 1110])
    expect(printRange('2026-12-28', [booking({ start_time: '14:15', end_time: '21:45' })])).toEqual(
      [840, 1320],
    )
    expect(printRange('2026-12-29', [booking({ start_time: '08:00' })])).toEqual([900, 1260])
  })
  it('Spiele auf anderen Plätzen: nur Spiele ohne Feldbuchung am Tag', () => {
    expect(otherPlaceGames('2026-12-31', [ev({})], []).map((i) => i.text)).toEqual([
      'U10 in Latsch VS Red Lions 18.15',
    ])
    const home = ev({ id: 'e2', team_id: 't1', starts_at: toUtcIso('2026-12-28', '17:00') })
    expect(otherPlaceGames('2026-12-28', [home], [booking({})])).toEqual([])
    const tour = ev({ type: 'turnier', opponent: null, location: 'St. Leonhard', is_home: null })
    expect(otherPlaceGames('2026-12-31', [tour], [])[0].text).toBe(
      'U10 Turnier in St. Leonhard 18.15',
    )
    expect(otherPlaceGames('2026-12-30', [ev({})], [])).toEqual([])
  })
  it('Mannschaftstage unter Sonstiges, Trainings nicht', () => {
    const day = ev({ type: 'mannschaftstag', opponent: null, location: 'Meran' })
    expect(otherTeamEvents('2026-12-31', [day, ev({ type: 'training' })], [])).toHaveLength(1)
    expect(otherTeamEvents('2026-12-31', [day], [])[0].text).toBe(
      '18.15 U10 Mannschaftstag (Meran)',
    )
  })
})
