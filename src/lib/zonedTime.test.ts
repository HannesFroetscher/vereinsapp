import { addDays, toUtcIso, toZoned, weekdayOf } from './zonedTime'

describe('zonedTime (Europe/Rome)', () => {
  it('rechnet Sommerzeit (UTC+2) um', () => {
    expect(toUtcIso('2026-09-14', '17:15')).toBe('2026-09-14T15:15:00.000Z')
  })
  it('rechnet Winterzeit (UTC+1) um', () => {
    expect(toUtcIso('2026-11-02', '17:00')).toBe('2026-11-02T16:00:00.000Z')
  })
  it('liefert Datum und Uhrzeit in Ortszeit zurück', () => {
    expect(toZoned('2026-10-25T22:30:00.000Z')).toEqual({ date: '2026-10-25', time: '23:30' })
    expect(toZoned('2026-07-31T22:30:00.000Z')).toEqual({ date: '2026-08-01', time: '00:30' })
  })
  it('addDays und weekdayOf (1 = Montag … 7 = Sonntag)', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
    expect(weekdayOf('2026-09-14')).toBe(1)
    expect(weekdayOf('2026-09-20')).toBe(7)
  })
})
