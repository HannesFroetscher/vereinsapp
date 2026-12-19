import { monthGrid, shiftMonth } from './monthGrid'

describe('monthGrid', () => {
  it('Dezember 2026: beginnt Mo 30.11., endet So 03.01., 5 Wochen', () => {
    const g = monthGrid('2026-12')
    expect(g).toHaveLength(5)
    expect(g[0][0]).toBe('2026-11-30')
    expect(g.at(-1)![6]).toBe('2027-01-03')
    expect(g.every((w) => w.length === 7)).toBe(true)
  })
  it('Februar 2027 beginnt an einem Montag', () => {
    const g = monthGrid('2027-02')
    expect(g[0][0]).toBe('2027-02-01')
    expect(g.at(-1)![6]).toBe('2027-02-28')
    expect(g).toHaveLength(4)
  })
  it('shiftMonth über den Jahreswechsel', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
  })
})
