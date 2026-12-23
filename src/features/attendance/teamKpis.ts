import { isGame } from './eventLabels'
import { filterEvents, markKey, type EventFilter, type MatrixData } from './matrixStats'

const round1 = (n: number) => Math.round(n * 10) / 10
/** Kennzahl „Ø Anwesenheit TOP 8“: so viele Spieler mit den meisten Anwesenheiten */
export const TOP_N = 8
type Ev = MatrixData['events'][number]
type Person = MatrixData['people'][number]

/**
 * Kennzahlen der Mannschaft über die gefilterten Termine (nur Spieler, keine Co-Trainer/Betreuer).
 * Quote = Anwesende / (Spieler × Termine).
 */
export function teamKpis(
  data: { events: Ev[]; people: Person[]; marks: MatrixData['marks'] },
  filter: EventFilter,
  now: Date = new Date(),
  topN: number = TOP_N,
) {
  const events = filterEvents(data.events, filter)
  const players = data.people.filter((p) => p.squad_role === 'spieler')
  const presentAt = (e: Ev) =>
    players.filter((p) => data.marks[markKey(e.id, p.id)] === 'anwesend').length
  const perEvent = events.map((e) => ({ event: e, present: presentAt(e) }))
  const slots = events.length * players.length
  const totalPresent = perEvent.reduce((s, x) => s + x.present, 0)
  let excused = 0
  let unexcused = 0
  for (const e of events)
    for (const p of players) {
      const s = data.marks[markKey(e.id, p.id)]
      if (s === 'entschuldigt') excused++
      else if (s === 'unentschuldigt') unexcused++
    }

  const since = now.getTime() - 28 * 86400000
  const recent = perEvent.filter((x) => Date.parse(x.event.starts_at) >= since)
  const recentPresent = recent.reduce((s, x) => s + x.present, 0)

  // Ø Anwesenheit der topN Spieler mit den meisten Anwesenheiten
  const presentOf = (p: Person) =>
    events.filter((e) => data.marks[markKey(e.id, p.id)] === 'anwesend').length
  const top = players
    .map(presentOf)
    .sort((a, b) => b - a)
    .slice(0, topN)
  const topPct =
    top.length && events.length
      ? round1((100 * top.reduce((s, n) => s + n, 0)) / (top.length * events.length))
      : null

  const below50 = players.filter((p) => {
    if (events.length === 0) return false
    const n = events.filter((e) => data.marks[markKey(e.id, p.id)] === 'anwesend').length
    return n / events.length < 0.5
  })

  // Termine ganz ohne Eintrag (noch nicht erfasst) zählen nicht als schwächster Termin
  const recorded = perEvent.filter((x) =>
    data.people.some((p) => data.marks[markKey(x.event.id, p.id)]),
  )
  const sorted = [...recorded].sort((a, b) => b.present - a.present)
  return {
    events: events.length,
    trainings: events.filter((e) => !isGame(e.type)).length,
    games: events.filter((e) => isGame(e.type)).length,
    unrecorded: perEvent.length - recorded.length,
    players: players.length,
    avgPct: slots ? round1((100 * totalPresent) / slots) : 0,
    avgPresent: events.length ? round1(totalPresent / events.length) : 0,
    excused,
    unexcused,
    best: sorted[0] ?? null,
    worst: sorted.at(-1) ?? null,
    last28Pct:
      recent.length && players.length
        ? round1((100 * recentPresent) / (recent.length * players.length))
        : null,
    below50,
    topPct,
    topCount: top.length,
  }
}
