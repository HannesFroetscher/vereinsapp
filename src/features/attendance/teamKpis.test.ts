import { teamKpis } from './teamKpis'

const ev = (id: string, day: string, type: 'training' | 'meisterschaft' = 'training') => ({
  id,
  type,
  starts_at: `2026-12-${day}T16:00:00.000Z`,
})
const people = ['a', 'b', 'c', 'd'].map((id) => ({
  id,
  first_name: id.toUpperCase(),
  last_name: 'X',
  squad_role: 'spieler' as const,
}))
const data = {
  events: [ev('1', '01'), ev('2', '03'), ev('3', '06', 'meisterschaft'), ev('4', '15')],
  people,
  marks: {
    // Termin 1: 4/4, Termin 2: 2/4 (1 E, 1 U), Termin 3: 3/4, Termin 4: 1/4 (2 E)
    '1:a': 'anwesend',
    '1:b': 'anwesend',
    '1:c': 'anwesend',
    '1:d': 'anwesend',
    '2:a': 'anwesend',
    '2:b': 'anwesend',
    '2:c': 'entschuldigt',
    '2:d': 'unentschuldigt',
    '3:a': 'anwesend',
    '3:b': 'anwesend',
    '3:c': 'anwesend',
    '4:a': 'anwesend',
    '4:b': 'entschuldigt',
    '4:c': 'entschuldigt',
  } as const,
}
const now = new Date('2026-12-19T12:00:00Z')

describe('teamKpis', () => {
  const k = teamKpis(data, 'alle', now)
  it('Quote, Ø Anwesende je Termin, Summen', () => {
    expect(k.events).toBe(4)
    expect(k.players).toBe(4)
    expect(k.avgPct).toBe(62.5) // 10 / 16
    expect(k.avgPresent).toBe(2.5)
    expect(k.excused).toBe(3)
    expect(k.unexcused).toBe(1)
  })
  it('Ø Anwesenheit der TOP-Spieler', () => {
    // a 4/4, b 3/4, c 2/4, d 1/4 → TOP 2 = (4 + 3) / 8
    expect(teamKpis(data, 'alle', now, 2)).toMatchObject({ topPct: 87.5, topCount: 2 })
    // weniger als 8 Spieler: alle zählen
    expect(k).toMatchObject({ topPct: 62.5, topCount: 4 })
  })
  it('Gesamteinheiten mit Aufteilung', () => {
    expect(k.trainings).toBe(3)
    expect(k.games).toBe(1)
    expect(k.unrecorded).toBe(0)
  })
  it('Termin ohne Einträge ist nicht der schwächste, wird aber gezählt', () => {
    const r = teamKpis({ ...data, events: [...data.events, ev('5', '18')] }, 'alle', now)
    expect(r.events).toBe(5)
    expect(r.unrecorded).toBe(1)
    expect(r.worst?.event.id).toBe('4')
  })
  it('bester und schwächster Termin', () => {
    expect(k.best?.event.id).toBe('1')
    expect(k.best?.present).toBe(4)
    expect(k.worst?.event.id).toBe('4')
  })
  it('letzte 4 Wochen und Spieler unter 50 %', () => {
    expect(k.last28Pct).toBe(62.5) // alle Termine liegen in den letzten 28 Tagen
    expect(k.below50.map((p) => p.id)).toEqual(['d'])
  })
  it('Filter Spiele und leere Daten', () => {
    expect(teamKpis(data, 'spiele', now).avgPct).toBe(75)
    const empty = teamKpis({ ...data, events: [] }, 'alle', now)
    expect(empty.avgPct).toBe(0)
    expect(empty.best).toBeNull()
    expect(empty.last28Pct).toBeNull()
  })
})
