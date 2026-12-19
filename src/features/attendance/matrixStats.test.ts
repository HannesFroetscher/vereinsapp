import { computeStats, filterEvents, type MatrixData } from './matrixStats'

const ev = (id: string, type: MatrixData['events'][number]['type']) => ({
  id,
  type,
  starts_at: `2026-09-0${id}T15:00:00.000Z`,
})
const events = [
  ev('1', 'training'),
  ev('2', 'hallentraining'),
  ev('3', 'meisterschaft'),
  ev('4', 'training'),
  ev('5', 'turnier'),
]
const data: MatrixData = {
  events,
  people: [{ id: 'a', first_name: 'Anna', last_name: 'Alpha', squad_role: 'spieler' }],
  marks: {
    '1:a': 'anwesend',
    '2:a': 'anwesend',
    '3:a': 'unentschuldigt',
    '4:a': 'entschuldigt',
    '5:a': 'anwesend',
  },
}

describe('filterEvents', () => {
  it('alle / training / spiele', () => {
    expect(filterEvents(events, 'alle')).toHaveLength(5)
    expect(filterEvents(events, 'training').map((e) => e.id)).toEqual(['1', '2', '4'])
    expect(filterEvents(events, 'spiele').map((e) => e.id)).toEqual(['3', '5'])
  })
})

describe('computeStats', () => {
  it('zählt je Filter und rechnet Prozent mit einer Nachkommastelle', () => {
    expect(computeStats(data, 'alle')[0]).toMatchObject({
      total: 5,
      present: 3,
      excused: 1,
      unexcused: 1,
      pct: 60,
    })
    expect(computeStats(data, 'training')[0]).toMatchObject({ total: 3, present: 2, pct: 66.7 })
    expect(computeStats(data, 'spiele')[0]).toMatchObject({
      total: 2,
      present: 1,
      unexcused: 1,
      pct: 50,
    })
  })
  it('ohne Termine ist die Quote 0', () => {
    expect(computeStats({ ...data, events: [] }, 'alle')[0].pct).toBe(0)
  })
})
