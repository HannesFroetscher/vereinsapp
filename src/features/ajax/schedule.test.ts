import {
  configError,
  gameKey,
  generateSchedule,
  playerPoints,
  ranking,
  scheduleStats,
} from './schedule'

describe('generateSchedule', () => {
  it('Klassiker 12 Spieler, 3 gegen 3 auf 2 Feldern, 6 Runden: fair verteilt', () => {
    const s = generateSchedule({ players: 12, fields: [3, 3], rounds: 6, minutes: 8, seed: 1 })
    expect(s).toHaveLength(6)
    for (const r of s) {
      expect(r.rest).toEqual([])
      expect([...r.games.flatMap((g) => [...g.a, ...g.b])].sort((a, b) => a - b)).toEqual(
        Array.from({ length: 12 }, (_, i) => i + 1),
      )
    }
    const st = scheduleStats(12, 2, s)
    expect(st.fieldRange).toEqual([
      [3, 3],
      [3, 3],
    ])
    expect(st.maxTogether).toBeLessThanOrEqual(2)
    expect(st.neverTogether).toBeLessThanOrEqual(6)
  })
  it('mehr Spieler als Plätze: Pausen gleichmäßig, nie zweimal hintereinander', () => {
    const s = generateSchedule({ players: 15, fields: [4, 3], rounds: 6, minutes: 8, seed: 3 })
    const st = scheduleStats(15, 2, s)
    for (const r of s) expect(r.rest).toHaveLength(1)
    expect(st.restRange[1]).toBeLessThanOrEqual(1)
    expect(st.restInRow).toBe(0)
  })
  it('gleicher seed → gleiche Verteilung', () => {
    const c = { players: 14, fields: [4, 3], rounds: 5, minutes: 8, seed: 42 }
    expect(generateSchedule(c)).toEqual(generateSchedule(c))
  })
  it('prüft die Einstellungen', () => {
    expect(configError({ players: 10, fields: [3, 3], rounds: 6, minutes: 8 })).toMatch(
      /mindestens 12/,
    )
    expect(configError({ players: 12, fields: [3, 3], rounds: 6, minutes: 8 })).toBeNull()
  })
})

describe('Punkte', () => {
  const schedule = [
    {
      games: [
        { field: 0, a: [1, 2], b: [3, 4] },
        { field: 1, a: [5], b: [6] },
      ],
      rest: [7],
    },
  ]
  it('jeder Spieler bekommt die Tore seines Teams', () => {
    const rows = playerPoints(7, schedule, { [gameKey(0, 0)]: [3, 1], [gameKey(0, 1)]: [0, 2] })
    expect(rows.map((r) => r.points)).toEqual([3, 3, 1, 1, 0, 2, 0])
    expect(rows[6].games).toBe(0)
    expect(rows[0].games).toBe(1)
  })
  it('Rangliste mit gleichem Platz bei Gleichstand', () => {
    const r = ranking([
      { player: 1, points: 3 },
      { player: 2, points: 5 },
      { player: 3, points: 3 },
    ])
    expect(r.map((x) => [x.player, x.rank])).toEqual([
      [2, 1],
      [1, 2],
      [3, 2],
    ])
  })
})
