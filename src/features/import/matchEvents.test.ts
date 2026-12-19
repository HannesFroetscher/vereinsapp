import { matchEvents } from './matchEvents'

describe('matchEvents', () => {
  const existing = [
    { id: 'x1', starts_at: '2026-09-14T15:15:00.000Z', type: 'training' as const },
    { id: 'x2', starts_at: '2026-09-19T08:00:00.000Z', type: 'training' as const },
    { id: 'x3', starts_at: '2026-09-19T13:00:00.000Z', type: 'meisterschaft' as const },
    { id: 'x4', starts_at: '2026-09-20T22:30:00.000Z', type: 'training' as const }, // 21.09. Ortszeit
  ]
  it('ordnet nach Tag zu, bevorzugt gleiche Terminart, sonst neu', () => {
    expect(
      matchEvents(
        [
          { date: '2026-09-14', type: 'training' },
          { date: '2026-09-19', type: 'meisterschaft' },
          { date: '2026-09-20', type: 'training' },
          { date: '2026-09-21', type: 'training' },
          { date: '2026-09-25', type: 'training' },
        ],
        existing,
      ),
    ).toEqual(['x1', 'x3', null, 'x4', null])
  })
  it('verwendet einen vorhandenen Termin nur einmal', () => {
    expect(
      matchEvents(
        [
          { date: '2026-09-14', type: 'training' },
          { date: '2026-09-14', type: 'training' },
        ],
        existing,
      ),
    ).toEqual(['x1', null])
  })
})
