import { buildAttendanceRows, exportFileName } from './exportXlsx'

const data = {
  events: [
    { id: '1', type: 'training' as const, starts_at: '2026-09-14T15:15:00.000Z' },
    { id: '2', type: 'meisterschaft' as const, starts_at: '2026-09-19T08:30:00.000Z' },
    { id: '3', type: 'training' as const, starts_at: '2026-09-21T15:15:00.000Z' },
  ],
  people: [
    {
      id: 'a',
      first_name: 'Anna',
      last_name: 'Alpha',
      birth_date: '2015-03-12',
      squad_role: 'spieler' as const,
    },
    {
      id: 'b',
      first_name: 'Bert',
      last_name: 'Beta',
      birth_date: null,
      squad_role: 'spieler' as const,
    },
    {
      id: 'c',
      first_name: 'Carla',
      last_name: 'Kiefer',
      birth_date: null,
      squad_role: 'co_trainer' as const,
    },
  ],
  marks: {
    '1:a': 'anwesend' as const,
    '2:a': 'unentschuldigt' as const,
    '3:a': 'anwesend' as const,
    '1:b': 'entschuldigt' as const,
    '1:c': 'anwesend' as const,
  },
}

describe('buildAttendanceRows', () => {
  const rows = buildAttendanceRows(data)
  it('Kopfzeilen: Name, Geburtsdatum, Datum je Termin, Kürzel', () => {
    expect(rows[0][0]).toBe('Name')
    expect(rows[0][1]).toBe('Geburtsdatum')
    expect(rows[0][2]).toBe('14.09.2026')
    expect(rows[1][2]).toBe('T')
    expect(rows[1][3]).toBe('MS')
    expect(rows[0].slice(-3)).toEqual(['Anwesend', 'Prozent', 'Unentschuldigt'])
  })
  it('Spielerzeilen mit 1/E/U und Auswertung', () => {
    expect(rows[2]).toEqual(['Alpha Anna', '12.03.2015', 1, 'U', 1, 2, 66.7, 1])
    expect(rows[3]).toEqual(['Beta Bert', null, 'E', null, null, 0, 0, 0])
  })
  it('Co-Trainer und Betreuer in eigenem Bereich am Ende', () => {
    expect(rows[4].every((c) => c === null)).toBe(true)
    expect(rows[5][0]).toBe('Co-Trainer & Betreuer')
    expect(rows[6][0]).toBe('Kiefer Carla')
  })
})

describe('Gesamteinheiten', () => {
  it('letzte Zeile nennt die Zahl der Einheiten', () => {
    const rows = buildAttendanceRows(data)
    expect(rows.at(-1)?.slice(0, 2)).toEqual(['Gesamt Einheiten:', 3])
  })
})

describe('exportFileName', () => {
  it('ersetzt Schrägstriche und Leerzeichen', () => {
    expect(exportFileName('Erste M.', '2026/27')).toBe('Anwesenheit_Erste_M._2026-27.xlsx')
  })
})
