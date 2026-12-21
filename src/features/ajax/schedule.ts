/**
 * Ajax-Turnier: Spieler mit festen Nummern werden Runde für Runde neu auf Teams und Felder
 * verteilt. Die Verteilung wird per Simulated Annealing gesucht: möglichst selten dieselben
 * Mitspieler und Gegner, jeder gleich oft auf jedem Feld, Pausen (mehr Spieler als Plätze)
 * gleichmäßig und nicht zweimal hintereinander. Jeder Spieler bekommt so viele Punkte, wie sein
 * Team in der Runde Tore schießt.
 */
export interface AjaxConfig {
  players: number
  /** Teamgröße je Feld, z. B. [3, 3] = Feld 1: 3 gegen 3, Feld 2: 3 gegen 3 */
  fields: number[]
  rounds: number
  minutes: number
  seed: number
}

export interface AjaxGame {
  field: number
  a: number[]
  b: number[]
}
export interface AjaxRound {
  games: AjaxGame[]
  rest: number[]
}

export const LIMITS = { minPlayers: 2, maxPlayers: 40, maxTeam: 11, maxFields: 3, maxRounds: 20 }

export const PRESETS: { label: string; config: Omit<AjaxConfig, 'seed'> }[] = [
  {
    label: 'Klassiker: 12 Spieler · 3 gegen 3 + 3 gegen 3 · 6 Runden',
    config: { players: 12, fields: [3, 3], rounds: 6, minutes: 8 },
  },
  {
    label: '14 Spieler · 4 gegen 4 + 3 gegen 3 · 6 Runden',
    config: { players: 14, fields: [4, 3], rounds: 6, minutes: 8 },
  },
  {
    label: '16 Spieler · 5 gegen 5 + 3 gegen 3 · 6 Runden',
    config: { players: 16, fields: [5, 3], rounds: 6, minutes: 8 },
  },
]

/** Fehlermeldung zur Einstellung oder null. */
export function configError(c: Omit<AjaxConfig, 'seed'>): string | null {
  if (
    !Number.isInteger(c.players) ||
    c.players < LIMITS.minPlayers ||
    c.players > LIMITS.maxPlayers
  )
    return `Spieleranzahl zwischen ${LIMITS.minPlayers} und ${LIMITS.maxPlayers}.`
  if (c.fields.length < 1 || c.fields.length > LIMITS.maxFields)
    return `1 bis ${LIMITS.maxFields} Felder.`
  if (c.fields.some((s) => !Number.isInteger(s) || s < 1 || s > LIMITS.maxTeam))
    return `Teamgröße zwischen 1 und ${LIMITS.maxTeam}.`
  const slots = c.fields.reduce((n, s) => n + 2 * s, 0)
  if (slots > c.players)
    return `Für diese Felder braucht es mindestens ${slots} Spieler (es sind ${c.players}).`
  if (!Number.isInteger(c.rounds) || c.rounds < 1 || c.rounds > LIMITS.maxRounds)
    return `1 bis ${LIMITS.maxRounds} Runden.`
  if (!(c.minutes > 0 && c.minutes <= 60)) return 'Minuten pro Runde zwischen 1 und 60.'
  return null
}

/** Kleiner, reproduzierbarer Zufallsgenerator (gleicher seed → gleiche Verteilung). */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Platz-Belegung einer Runde: Index im Array = Platz, Wert = Spieler (0-basiert). */
interface Layout {
  /** je Platz: Feld (oder -1 = Pause) und Team-Kennung (eindeutig je Feld und Seite) */
  field: number[]
  team: number[]
  /** je Team: Gegner-Team */
  opponent: number[]
}

function layoutFor(c: Omit<AjaxConfig, 'seed'>): Layout {
  const field: number[] = []
  const team: number[] = []
  const opponent: number[] = []
  c.fields.forEach((size, f) => {
    for (const side of [0, 1]) {
      const t = 2 * f + side
      opponent[t] = 2 * f + 1 - side
      for (let i = 0; i < size; i++) {
        field.push(f)
        team.push(t)
      }
    }
  })
  while (field.length < c.players) {
    field.push(-1)
    team.push(-1)
  }
  return { field, team, opponent }
}

const W_MATE = 30
const W_OPP = 1
const W_FIELD = 30
const W_REST = 25
const W_REST_ROW = 60
const T0 = 60
const RESTARTS_SMALL = 4
const RESTARTS_LARGE = 2

/** Berechnet die Verteilung aller Runden (beste von mehreren Suchläufen). */
export function generateSchedule(c: AjaxConfig, iterations = 120000): AjaxRound[] {
  const err = configError(c)
  if (err) throw new Error(err)
  let best: { cost: number; rounds: AjaxRound[] } | null = null
  const restarts = c.players <= 16 ? RESTARTS_SMALL : RESTARTS_LARGE
  for (let k = 0; k < restarts; k++) {
    const run = searchOnce({ ...c, seed: c.seed * 7919 + k }, iterations)
    if (!best || run.cost < best.cost) best = run
  }
  return balanceFields(c, best!.rounds)
}

/** Alle Reihenfolgen einer kleinen Liste. */
function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs]
  return xs.flatMap((x, i) =>
    permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]),
  )
}

/**
 * Zweiter Schritt: Spiele zwischen gleich großen Feldern tauschen. Mitspieler und Gegner bleiben
 * gleich, nur die Feld-Verteilung wird ausgeglichener (jeder möglichst gleich oft auf jedem Feld).
 */
function balanceFields(c: AjaxConfig, rounds: AjaxRound[]): AjaxRound[] {
  const F = c.fields.length
  if (F < 2) return rounds
  const count = Array.from({ length: c.players + 1 }, () => Array<number>(F).fill(0))
  const add = (g: AjaxGame, f: number, sign: number) => {
    for (const p of [...g.a, ...g.b]) count[p][f] += sign
  }
  rounds.forEach((r) => r.games.forEach((g) => add(g, g.field, 1)))
  const fieldCost = () => count.reduce((s, row) => s + row.reduce((t, v) => t + v * v, 0), 0)
  const fieldIdx = c.fields.map((_, f) => f)
  for (let pass = 0; pass < 20; pass++) {
    let improved = false
    for (const round of rounds) {
      const before = fieldCost()
      round.games.forEach((g) => add(g, g.field, -1))
      let bestPerm: number[] | null = null
      let bestCost = Infinity
      for (const perm of permutations(fieldIdx)) {
        // perm[i] = neues Feld für Spiel i; nur zwischen gleich großen Feldern
        if (perm.some((f, i) => c.fields[f] !== c.fields[round.games[i].field])) continue
        round.games.forEach((g, i) => add(g, perm[i], 1))
        const cost = fieldCost()
        round.games.forEach((g, i) => add(g, perm[i], -1))
        if (cost < bestCost) {
          bestCost = cost
          bestPerm = perm
        }
      }
      const perm = bestPerm ?? round.games.map((g) => g.field)
      round.games.forEach((g, i) => (g.field = perm[i]))
      round.games.forEach((g) => add(g, g.field, 1))
      round.games.sort((x, y) => x.field - y.field)
      if (bestCost < before) improved = true
    }
    if (!improved) break
  }
  return rounds
}

function searchOnce(c: AjaxConfig, iterations: number): { cost: number; rounds: AjaxRound[] } {
  const n = c.players
  const F = c.fields.length
  const L = layoutFor(c)
  const rnd = mulberry32(c.seed)
  // rounds[r][slot] = Spieler
  const rounds: number[][] = []
  for (let r = 0; r < c.rounds; r++) {
    const p = Array.from({ length: n }, (_, i) => i)
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[p[i], p[j]] = [p[j], p[i]]
    }
    rounds.push(p)
  }

  const mate = new Int32Array(n * n)
  const opp = new Int32Array(n * n)
  const fc = new Int32Array(n * (F + 1)) // letzte Spalte: Pausen
  const rest = (r: number, player: number) => L.team[rounds[r].indexOf(player)] === -1

  /** Beitrag einer Runde zu den Zählern hinzufügen (sign = +1) oder entfernen (-1). */
  function apply(r: number, sign: number) {
    const p = rounds[r]
    for (let i = 0; i < n; i++) {
      const fi = L.field[i]
      fc[p[i] * (F + 1) + (fi === -1 ? F : fi)] += sign
      const ti = L.team[i]
      if (ti === -1) continue
      for (let j = i + 1; j < n; j++) {
        const tj = L.team[j]
        if (tj === -1) continue
        const a = p[i]
        const b = p[j]
        if (tj === ti) {
          mate[a * n + b] += sign
          mate[b * n + a] += sign
        } else if (L.opponent[ti] === tj) {
          opp[a * n + b] += sign
          opp[b * n + a] += sign
        }
      }
    }
  }
  for (let r = 0; r < c.rounds; r++) apply(r, 1)

  function cost() {
    let s = 0
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++) {
        const m = mate[a * n + b]
        const o = opp[a * n + b]
        s += W_MATE * m * m + W_OPP * o * o
      }
    for (let a = 0; a < n; a++) {
      for (let f = 0; f < F; f++) {
        const v = fc[a * (F + 1) + f]
        s += W_FIELD * v * v
      }
      const v = fc[a * (F + 1) + F]
      s += W_REST * v * v
    }
    if (L.team.includes(-1))
      for (let r = 1; r < c.rounds; r++)
        for (let a = 0; a < n; a++) if (rest(r, a) && rest(r - 1, a)) s += W_REST_ROW
    return s
  }

  let current = cost()
  let temp = T0
  const cooling = Math.pow(0.01 / temp, 1 / iterations)
  // Startplatz je Team (Plätze eines Teams liegen hintereinander) für den Zug „ganze Teams tauschen“
  const teamStart: number[] = []
  const teamSize: number[] = []
  L.team.forEach((t, i) => {
    if (t === -1) return
    if (teamStart[t] === undefined) teamStart[t] = i
    teamSize[t] = (teamSize[t] ?? 0) + 1
  })
  const swapPairs = (p: number[], pairs: [number, number][]) => {
    for (const [i, j] of pairs) [p[i], p[j]] = [p[j], p[i]]
  }

  for (let it = 0; it < iterations; it++, temp *= cooling) {
    const r = Math.floor(rnd() * c.rounds)
    const pairs: [number, number][] = []
    if (F > 1 && rnd() < 0.25) {
      // zwei gleich große Teams auf verschiedenen Feldern tauschen (ändert nur Feld-Verteilung)
      const t1 = Math.floor(rnd() * 2 * F)
      const t2 = Math.floor(rnd() * 2 * F)
      if (t1 >> 1 === t2 >> 1 || teamSize[t1] !== teamSize[t2]) continue
      for (let k = 0; k < teamSize[t1]; k++) pairs.push([teamStart[t1] + k, teamStart[t2] + k])
    } else {
      const i = Math.floor(rnd() * n)
      const j = Math.floor(rnd() * n)
      if (L.team[i] === L.team[j]) continue
      pairs.push([i, j])
    }
    const p = rounds[r]
    apply(r, -1)
    swapPairs(p, pairs)
    apply(r, 1)
    const next = cost()
    if (next <= current || rnd() < Math.exp((current - next) / temp)) {
      current = next
    } else {
      apply(r, -1)
      swapPairs(p, pairs.slice().reverse())
      apply(r, 1)
    }
  }

  const result = rounds.map((p) => {
    const games: AjaxGame[] = c.fields.map((_, f) => ({ field: f, a: [], b: [] }))
    const restList: number[] = []
    p.forEach((player, slot) => {
      const t = L.team[slot]
      if (t === -1) restList.push(player + 1)
      else (t % 2 === 0 ? games[L.field[slot]].a : games[L.field[slot]].b).push(player + 1)
    })
    for (const g of games) {
      g.a.sort((x, y) => x - y)
      g.b.sort((x, y) => x - y)
    }
    return { games, rest: restList.sort((x, y) => x - y) }
  })
  return { cost: current, rounds: result }
}

/** Kennzahlen zur Verteilung (für die Anzeige und Tests). */
export function scheduleStats(players: number, fields: number, schedule: AjaxRound[]) {
  const mate = new Map<string, number>()
  const perField = Array.from({ length: players }, () => Array<number>(fields).fill(0))
  const rests = Array<number>(players).fill(0)
  let restInRow = 0
  schedule.forEach((round, r) => {
    for (const g of round.games)
      for (const team of [g.a, g.b])
        for (const x of team) {
          perField[x - 1][g.field]++
          for (const y of team) if (x < y) mate.set(`${x}-${y}`, (mate.get(`${x}-${y}`) ?? 0) + 1)
        }
    for (const x of round.rest) {
      rests[x - 1]++
      if (r > 0 && schedule[r - 1].rest.includes(x)) restInRow++
    }
  })
  const pairCounts: number[] = []
  for (let x = 1; x <= players; x++)
    for (let y = x + 1; y <= players; y++) pairCounts.push(mate.get(`${x}-${y}`) ?? 0)
  return {
    maxTogether: Math.max(0, ...pairCounts),
    neverTogether: pairCounts.filter((v) => v === 0).length,
    fieldRange: Array.from({ length: fields }, (_, f) => [
      Math.min(...perField.map((p) => p[f])),
      Math.max(...perField.map((p) => p[f])),
    ]),
    restRange: [Math.min(...rests), Math.max(...rests)],
    restInRow,
  }
}

export type Score = [number | null, number | null]
export const gameKey = (round: number, field: number) => `${round}-${field}`

/** Punkte und gespielte Spiele je Spielernummer. */
export function playerPoints(
  players: number,
  schedule: AjaxRound[],
  results: Record<string, Score>,
) {
  const rows = Array.from({ length: players }, (_, i) => ({ player: i + 1, points: 0, games: 0 }))
  schedule.forEach((round, r) =>
    round.games.forEach((g) => {
      const [ga, gb] = results[gameKey(r, g.field)] ?? [null, null]
      const played = ga !== null || gb !== null
      for (const p of g.a) {
        rows[p - 1].points += ga ?? 0
        if (played) rows[p - 1].games++
      }
      for (const p of g.b) {
        rows[p - 1].points += gb ?? 0
        if (played) rows[p - 1].games++
      }
    }),
  )
  return rows
}

/** Rangliste: meiste Punkte zuerst; Gleichstand = gleicher Platz. */
export function ranking<T extends { player: number; points: number }>(rows: T[]) {
  const sorted = [...rows].sort((x, y) => y.points - x.points || x.player - y.player)
  return sorted.map((row) => ({
    ...row,
    rank: sorted.findIndex((o) => o.points === row.points) + 1,
  }))
}
