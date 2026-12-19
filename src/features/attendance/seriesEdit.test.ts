import { applyTimeChange } from './seriesEdit'

describe('applyTimeChange', () => {
  it('setzt neue Uhrzeiten und behält das Datum, auch über die Zeitumstellung', () => {
    const r = applyTimeChange(
      [
        { id: 'a', starts_at: '2026-10-19T15:15:00.000Z' },
        { id: 'b', starts_at: '2026-10-26T16:15:00.000Z' },
      ],
      '18:00',
      '19:30',
    )
    expect(r).toEqual([
      { id: 'a', starts_at: '2026-10-19T16:00:00.000Z', ends_at: '2026-10-19T17:30:00.000Z' },
      { id: 'b', starts_at: '2026-10-26T17:00:00.000Z', ends_at: '2026-10-26T18:30:00.000Z' },
    ])
  })

  it('ohne Endzeit bleibt ends_at leer', () => {
    expect(applyTimeChange([{ id: 'a', starts_at: '2026-09-14T15:15:00.000Z' }], '10:00', '')).toEqual([
      { id: 'a', starts_at: '2026-09-14T08:00:00.000Z', ends_at: null },
    ])
  })
})
