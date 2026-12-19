import { generateSeries } from './recurrence'

describe('generateSeries', () => {
  it('Mo+Mi über zwei Wochen ergibt 4 Termine', () => {
    const r = generateSeries({
      weekdays: [1, 3],
      startTime: '17:15',
      endTime: '18:45',
      from: '2026-09-14',
      to: '2026-09-27',
    })
    expect(r).toHaveLength(4)
    expect(r[0]).toEqual({
      starts_at: '2026-09-14T15:15:00.000Z',
      ends_at: '2026-09-14T16:45:00.000Z',
    })
    expect(r[1].starts_at).toBe('2026-09-16T15:15:00.000Z')
  })

  it('berücksichtigt die Zeitumstellung', () => {
    const r = generateSeries({
      weekdays: [1],
      startTime: '17:00',
      endTime: '18:00',
      from: '2026-10-19',
      to: '2026-11-02',
    })
    expect(r.map((e) => e.starts_at)).toEqual([
      '2026-10-19T15:00:00.000Z',
      '2026-10-26T16:00:00.000Z',
      '2026-11-02T16:00:00.000Z',
    ])
  })

  it('lässt skipDates aus', () => {
    const r = generateSeries({
      weekdays: [1, 3],
      startTime: '17:15',
      endTime: '18:45',
      from: '2026-09-14',
      to: '2026-09-27',
      skipDates: ['2026-09-16'],
    })
    expect(r).toHaveLength(3)
    expect(r.some((e) => e.starts_at.startsWith('2026-09-16'))).toBe(false)
  })

  it('from nach to ergibt ein leeres Array', () => {
    expect(
      generateSeries({
        weekdays: [1],
        startTime: '17:00',
        endTime: '18:00',
        from: '2026-10-02',
        to: '2026-10-01',
      }),
    ).toEqual([])
  })

  it('Ende vor oder gleich Beginn wirft einen Fehler', () => {
    expect(() =>
      generateSeries({
        weekdays: [1],
        startTime: '18:00',
        endTime: '18:00',
        from: '2026-10-01',
        to: '2026-10-31',
      }),
    ).toThrow()
  })
})
