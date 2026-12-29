import { groupByDay, likePattern, periodStart } from './activity'

describe('Logbuch', () => {
  it('Zeitraum beginnt um Mitternacht in Südtirol', () => {
    expect(periodStart('heute', '2026-12-29')).toBe('2026-12-28T23:00:00.000Z')
    expect(periodStart('7', '2026-12-29')).toBe('2026-12-22T23:00:00.000Z')
    expect(periodStart('alle', '2026-12-29')).toBeNull()
  })
  it('gruppiert nach Tag in Südtirol', () => {
    const rows = [
      { at: '2026-12-28T23:30:00Z' }, // 29.12. 00:30
      { at: '2026-12-28T22:30:00Z' }, // 28.12. 23:30
      { at: '2026-12-28T10:00:00Z' },
    ]
    expect(groupByDay(rows).map((d) => [d.date, d.rows.length])).toEqual([
      ['2026-12-29', 1],
      ['2026-12-28', 2],
    ])
  })
  it('Suche nimmt Platzhalter wörtlich', () => {
    expect(likePattern(' 50%_a ')).toBe('%50\\%\\_a%')
  })
})
