import { describe, expect, it } from 'vitest'
import {
  assignGameCabins,
  cabinsOf,
  FIELD_BLOCKED,
  FIELD_SHARED,
  NO_FIELD_FREE,
  planWeek,
  type PlanBooking,
  type PlanField,
  type PlanSlot,
} from './distribute'

const MORTIN = 'v-mortin'
const MOOS = 'v-moos'
const fields: PlanField[] = [
  { id: 'kr-nord', venue_id: MORTIN, name: 'Kunstrasen Nord', surface: 'kunstrasen', priority: 10 },
  { id: 'kr-sued', venue_id: MORTIN, name: 'Kunstrasen Süd', surface: 'kunstrasen', priority: 20 },
  { id: 'nr-sued', venue_id: MORTIN, name: 'Naturrasen Süd', surface: 'naturrasen', priority: 30 },
  { id: 'nr-nord', venue_id: MORTIN, name: 'Naturrasen Nord', surface: 'naturrasen', priority: 40 },
  { id: 'moos-kr', venue_id: MOOS, name: 'Kunstrasen', surface: 'kunstrasen', priority: 50 },
  { id: 'moos-nr', venue_id: MOOS, name: 'Naturrasen', surface: 'naturrasen', priority: 60 },
]
const MONDAY = '2030-09-02'
let n = 0
const slot = (
  team: string,
  weekday: number,
  start: string,
  end: string,
  venue = MORTIN,
): PlanSlot => ({
  id: `s${++n}`,
  team_id: team,
  venue_id: venue,
  weekday,
  start_time: start,
  end_time: end,
  cabin_auto: true,
})
const booking = (
  p: Partial<PlanBooking> & Pick<PlanBooking, 'field_id' | 'date'>,
): PlanBooking => ({
  start_time: '17:00',
  end_time: '18:30',
  with_buffer: true,
  team_id: 'x',
  kind: 'training',
  cabin: null,
  cabin_guest: null,
  ...p,
})
const base = {
  monday: MONDAY,
  fields,
  unavailable: [],
  bookings: [],
  history: [],
  firstTeamIds: new Set<string>(),
}

describe('planWeek', () => {
  it('nimmt ohne Vorgeschichte den Platz mit der höchsten Priorität und berechnet das Datum', () => {
    const [p] = planWeek({ ...base, slots: [slot('u11', 2, '17:00', '18:30')] })
    expect(p).toMatchObject({
      team_id: 'u11',
      date: '2030-09-03',
      field_id: 'kr-nord',
      status: 'neu',
    })
  })

  it('bevorzugt den Belag, den die Mannschaft zuletzt seltener hatte', () => {
    const [p] = planWeek({
      ...base,
      slots: [slot('u11', 2, '17:00', '18:30')],
      history: [
        { team_id: 'u11', field_id: 'kr-nord' },
        { team_id: 'u11', field_id: 'kr-sued' },
      ],
    })
    expect(p.field_id).toBe('nr-sued')
  })

  it('wechselt bei zwei Trainings in derselben Woche den Belag', () => {
    const res = planWeek({
      ...base,
      slots: [slot('u11', 2, '17:00', '18:30'), slot('u11', 4, '17:00', '18:30')],
    })
    expect(res.map((p) => p.field_id)).toEqual(['kr-nord', 'nr-sued'])
  })

  it('wechselt bei gleichem Belag auf den Platz, auf dem die Mannschaft seltener war', () => {
    const [p] = planWeek({
      ...base,
      slots: [slot('u11', 2, '17:00', '18:30')],
      history: [
        { team_id: 'u11', field_id: 'kr-nord' },
        { team_id: 'u11', field_id: 'nr-sued' },
      ],
    })
    expect(p.field_id).toBe('kr-sued')
  })

  it('verwendet nur Plätze des gewählten Orts', () => {
    const [p] = planWeek({ ...base, slots: [slot('u13', 4, '17:30', '19:00', MOOS)] })
    expect(p.field_id).toBe('moos-kr')
  })

  it('lässt nicht bespielbare und belegte Plätze aus (inkl. graues Kästchen)', () => {
    const [p] = planWeek({
      ...base,
      slots: [slot('u11', 2, '17:00', '18:30')],
      unavailable: [{ field_id: 'kr-nord', date: '2030-09-03' }],
      // endet 17:00 – kollidiert mit dem Puffer 16:45 der neuen Einheit
      bookings: [
        booking({
          field_id: 'kr-sued',
          date: '2030-09-03',
          start_time: '15:30',
          end_time: '17:00',
        }),
      ],
    })
    expect(p.field_id).toBe('nr-sued')
  })

  it('teilt einen Platz mit einem anderen Training, wenn keiner frei ist', () => {
    const [p] = planWeek({
      ...base,
      slots: [slot('u13', 4, '17:30', '19:00', MOOS)],
      bookings: [booking({ field_id: 'moos-kr', date: '2030-09-05' })],
      unavailable: [{ field_id: 'moos-nr', date: '2030-09-05' }],
    })
    expect(p).toMatchObject({ field_id: 'moos-kr', status: 'neu', reason: FIELD_SHARED })
  })

  it('meldet „Kein Platz frei“, wenn der Platz voll ist oder ein Spiel darauf läuft', () => {
    const full = planWeek({
      ...base,
      slots: [slot('u13', 4, '17:30', '19:00', MOOS)],
      bookings: ['x', 'y', 'z'].map((team_id) =>
        booking({ field_id: 'moos-kr', date: '2030-09-05', team_id }),
      ),
      unavailable: [{ field_id: 'moos-nr', date: '2030-09-05' }],
    })
    expect(full[0]).toMatchObject({ field_id: null, status: 'kein_platz', reason: NO_FIELD_FREE })
    const game = planWeek({
      ...base,
      slots: [slot('u13', 4, '17:30', '19:00', MOOS)],
      bookings: [booking({ field_id: 'moos-kr', date: '2030-09-05', kind: 'spiel' })],
      unavailable: [{ field_id: 'moos-nr', date: '2030-09-05' }],
    })
    expect(game[0]).toMatchObject({ field_id: null, status: 'kein_platz' })
  })

  it('übernimmt eine vorhandene Buchung der Mannschaft statt doppelt zu planen', () => {
    const [p] = planWeek({
      ...base,
      slots: [slot('u11', 2, '17:00', '18:30')],
      bookings: [booking({ field_id: 'nr-nord', date: '2030-09-03', team_id: 'u11', cabin: '3' })],
    })
    expect(p).toMatchObject({ field_id: 'nr-nord', status: 'vorhanden', cabin: '3' })
    expect(p.reason).toBeUndefined()
  })

  it('meldet eine vorhandene Buchung auf einem nicht bespielbaren Platz', () => {
    const [p] = planWeek({
      ...base,
      slots: [slot('u11', 2, '17:00', '18:30')],
      bookings: [booking({ field_id: 'nr-nord', date: '2030-09-03', team_id: 'u11' })],
      unavailable: [{ field_id: 'nr-nord', date: '2030-09-03' }],
    })
    expect(p).toMatchObject({ status: 'vorhanden', reason: FIELD_BLOCKED })
  })

  it('plant Mannschaften mit den wenigsten Möglichkeiten zuerst', () => {
    // a darf nur Moos (1 freier Platz übrig), b auch Moos – a hat weniger Alternativen
    const res = planWeek({
      ...base,
      slots: [slot('b', 1, '17:00', '18:30', MOOS), slot('a', 1, '17:00', '18:30', MOOS)],
      unavailable: [{ field_id: 'moos-nr', date: MONDAY }],
    })
    // nur ein Platz frei: einer bekommt ihn allein, der andere teilt ihn
    expect(res.filter((p) => p.field_id === 'moos-kr')).toHaveLength(2)
    expect(res.filter((p) => p.reason === FIELD_SHARED)).toHaveLength(1)
    expect(res.filter((p) => p.status === 'kein_platz')).toHaveLength(0)
  })

  it('verteilt gleichzeitige Trainings auf verschiedene Plätze', () => {
    const res = planWeek({
      ...base,
      slots: ['a', 'b', 'c', 'd'].map((t) => slot(t, 2, '17:00', '18:30')),
    })
    expect(new Set(res.map((p) => p.field_id)).size).toBe(4)
  })

  it('vergibt Trainingskabinen 2–5 ohne Doppelbelegung, Erste Mannschaft bekommt 1', () => {
    const res = planWeek({
      ...base,
      firstTeamIds: new Set(['erste']),
      slots: [
        ...['a', 'b', 'c'].map((t) => slot(t, 2, '17:00', '18:30')),
        slot('erste', 2, '17:00', '18:30'),
      ],
    })
    const byTeam = Object.fromEntries(res.map((p) => [p.team_id, p.cabin]))
    expect(byTeam.erste).toBe('1')
    expect(['a', 'b', 'c'].map((t) => byTeam[t]).sort()).toEqual(['2', '3', '4'])
  })

  it('belegte Kabinen bestehender Buchungen am selben Ort werden ausgelassen', () => {
    const [p] = planWeek({
      ...base,
      slots: [slot('a', 2, '17:00', '18:30')],
      bookings: [
        booking({ field_id: 'nr-nord', date: '2030-09-03', cabin: '2', cabin_guest: '3' }),
      ],
    })
    expect(p.cabin).toBe('4')
  })

  it('lässt die Kabine leer, wenn cabin_auto aus ist', () => {
    const s = { ...slot('a', 2, '17:00', '18:30'), cabin_auto: false }
    const [p] = planWeek({ ...base, slots: [s] })
    expect(p.cabin).toBeNull()
  })
})

describe('assignGameCabins', () => {
  const fieldVenue = new Map(fields.map((f) => [f.id, f.venue_id]))
  it('Erste Mannschaft → 1, Gäste 4', () => {
    expect(
      assignGameCabins(
        {
          field_id: 'nr-nord',
          date: MONDAY,
          start_time: '15:00',
          end_time: '17:00',
          with_buffer: true,
          firstTeam: true,
        },
        [],
        fieldVenue,
      ),
    ).toEqual({ cabin: '1', cabin_guest: '4' })
  })
  it('gleichzeitige Heimspiele bekommen unterschiedliche Kabinen', () => {
    const existing = [
      booking({
        field_id: 'nr-sued',
        date: MONDAY,
        start_time: '15:00',
        end_time: '17:00',
        kind: 'spiel',
        cabin: '2',
        cabin_guest: '4',
      }),
    ]
    expect(
      assignGameCabins(
        {
          field_id: 'nr-nord',
          date: MONDAY,
          start_time: '15:30',
          end_time: '17:00',
          with_buffer: true,
          firstTeam: false,
        },
        existing,
        fieldVenue,
      ),
    ).toEqual({ cabin: '3', cabin_guest: '5' })
  })
  it('anderer Ort stört nicht', () => {
    const existing = [
      booking({
        field_id: 'moos-kr',
        date: MONDAY,
        start_time: '15:00',
        end_time: '17:00',
        cabin: '2',
        cabin_guest: '4',
      }),
    ]
    expect(
      assignGameCabins(
        {
          field_id: 'nr-nord',
          date: MONDAY,
          start_time: '15:00',
          end_time: '17:00',
          with_buffer: true,
          firstTeam: false,
        },
        existing,
        fieldVenue,
      ),
    ).toEqual({ cabin: '2', cabin_guest: '4' })
  })
  it('alle belegt → null', () => {
    const existing = [
      booking({
        field_id: 'nr-sued',
        date: MONDAY,
        start_time: '15:00',
        end_time: '17:00',
        cabin: '2',
        cabin_guest: '4',
      }),
      booking({
        field_id: 'kr-sued',
        date: MONDAY,
        start_time: '15:00',
        end_time: '17:00',
        cabin: '3',
        cabin_guest: '5',
      }),
    ]
    expect(
      assignGameCabins(
        {
          field_id: 'nr-nord',
          date: MONDAY,
          start_time: '15:00',
          end_time: '17:00',
          with_buffer: true,
          firstTeam: false,
        },
        existing,
        fieldVenue,
      ),
    ).toEqual({ cabin: null, cabin_guest: null })
  })
})

describe('cabinsOf', () => {
  it('liest mehrere Kabinen aus Freitext', () => {
    expect(cabinsOf({ cabin: '2/3', cabin_guest: ' 4 ' })).toEqual(['2', '3', '4'])
    expect(cabinsOf({ cabin: null, cabin_guest: null })).toEqual([])
  })
})
