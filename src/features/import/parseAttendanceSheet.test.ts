import { parseAttendanceSheet } from './parseAttendanceSheet'

// Erfundene Testdaten im Layout der Vereinslisten (Titelzeile, Datum, Kürzel, Spieler, Legende)
const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`)
const rows: unknown[][] = [
  ['Anwesenheitsliste U11 2026/27', null, null, null, null, null, null],
  [
    'Name',
    'Geburtsdatum',
    d('2026-08-10'),
    d('2026-08-12'),
    d('2026-08-15'),
    '17.08.2026',
    'Anwesend',
    'Prozent',
  ],
  [null, null, 'T', 'HAT', 'MS', 'XY', null, null],
  ['Ahorn Lukas (C)', d('2015-03-12'), 1, 1, 'U', 1, 3, '75%'],
  ['Birke Felix VC', '01.06.2015', 'E', 1, 1, '-', 2, '50%'],
  ['Eiche Jonas Maria', 42278, 1, '#REF!', 1, 'e', 2, '50%'],
  ['Linde', null, null, null, null, null, 0, '0%'],
  [null, null, null, null, null, null, null, null],
  ['Gesamt Einheiten:', null, 4, null, null, null, null, null],
  ['Anwesend', 1, null, null, null, null, null, null],
  ['Entschuldigt abwesend', 'E', null, null, null, null, null, null],
]

describe('parseAttendanceSheet', () => {
  const r = parseAttendanceSheet(rows)

  it('erkennt Spieler und überspringt Leer-, Summen- und Legendenzeilen', () => {
    expect(r.players.map((p) => `${p.lastName}|${p.firstName}`)).toEqual([
      'Ahorn|Lukas',
      'Birke|Felix',
      'Eiche|Jonas Maria',
      'Linde|',
    ])
  })

  it('erkennt Kapitän und Vizekapitän am Namen', () => {
    expect(r.players.map((p) => p.captainRole)).toEqual(['C', 'VC', null, null])
  })

  it('liest Geburtsdaten aus Datum, Text und Excel-Seriennummer', () => {
    expect(r.players.map((p) => p.birthDate)).toEqual([
      '2015-03-12',
      '2015-06-01',
      '2015-10-01',
      null,
    ])
  })

  it('erkennt Termine bis zur ersten Nicht-Datums-Spalte und die Terminart', () => {
    expect(r.events).toEqual([
      { date: '2026-08-10', type: 'training' },
      { date: '2026-08-12', type: 'hallentraining' },
      { date: '2026-08-15', type: 'meisterschaft' },
      { date: '2026-08-17', type: 'training' },
    ])
  })

  it('liest 1/E/U, ignoriert leer und „-"', () => {
    const at = (pi: number, ei: number) =>
      r.marks.find((m) => m.playerIndex === pi && m.eventIndex === ei)?.status ?? null
    expect(at(0, 2)).toBe('unentschuldigt')
    expect(at(1, 0)).toBe('entschuldigt')
    expect(at(1, 3)).toBeNull()
    expect(at(2, 3)).toBe('entschuldigt')
    expect(r.marks.filter((m) => m.playerIndex === 0)).toHaveLength(4)
  })

  it('meldet Warnungen statt abzubrechen', () => {
    const w = r.warnings.join('\n')
    expect(w).toMatch(/XY/)
    expect(w).toMatch(/#REF!/)
    expect(w).toMatch(/Linde.*Vorname/)
  })

  it('ohne Datumszeile gibt es keine Termine und eine Warnung', () => {
    const x = parseAttendanceSheet([
      ['Name', 'Geburtsdatum'],
      ['Muster Max', null],
    ])
    expect(x.events).toEqual([])
    expect(x.players).toHaveLength(1)
    expect(x.warnings.length).toBeGreaterThan(0)
  })
})

describe('parseAttendanceSheet – einfacher Aufbau (Zeile 1 Datum, Zeile 2 Art, ab Zeile 3 Spieler)', () => {
  const x = parseAttendanceSheet([
    [
      'Name',
      'Geburtsdatum',
      '05.09.2026',
      'Di 08.09.26',
      d('2026-09-12'),
      '13.09.2026',
      '20.09.2026',
    ],
    [
      'Art',
      null,
      'Training',
      'Hallentraining',
      'Meisterschaftsspiel',
      'Turnier',
      'Freundschaftsspiel',
    ],
    ['Ahorn Lukas', '12.03.2015', 1, 'E', 'u', null, 0],
    ['Birke Felix', null, null, 1, 1, 1, 'x'],
  ])
  it('liest Termine mit ausgeschriebener Art', () => {
    expect(x.events).toEqual([
      { date: '2026-09-05', type: 'training' },
      { date: '2026-09-08', type: 'hallentraining' },
      { date: '2026-09-12', type: 'meisterschaft' },
      { date: '2026-09-13', type: 'turnier' },
      { date: '2026-09-20', type: 'freundschaftsspiel' },
    ])
  })
  it('die Art-Zeile ist kein Spieler, auch wenn in Spalte A etwas steht', () => {
    expect(x.players.map((p) => p.lastName)).toEqual(['Ahorn', 'Birke'])
    expect(x.players[0].birthDate).toBe('2015-03-12')
  })
  it('leer und 0 gelten als abwesend (kein Eintrag), andere Werte als Warnung', () => {
    expect(x.marks.filter((m) => m.playerIndex === 0).map((m) => m.status)).toEqual([
      'anwesend',
      'entschuldigt',
      'unentschuldigt',
    ])
    expect(x.marks.filter((m) => m.playerIndex === 1)).toHaveLength(3)
    expect(x.warnings.join('\n')).toMatch(/„x“/)
    expect(x.warnings.join('\n')).not.toMatch(/Terminart/)
  })
})
