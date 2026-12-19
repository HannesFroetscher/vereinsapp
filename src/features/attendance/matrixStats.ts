import type { Database } from '../../lib/database.types'
import { isGame, type AttendanceStatus, type EventType } from './eventLabels'

type SquadRole = Database['public']['Enums']['squad_role']

export type EventFilter = 'alle' | 'training' | 'spiele'

export interface MatrixData {
  events: { id: string; type: EventType; starts_at: string }[]
  people: { id: string; first_name: string; last_name: string; squad_role: SquadRole }[]
  /** Schlüssel `${eventId}:${playerId}` */
  marks: Partial<Record<string, AttendanceStatus>>
}

export const markKey = (eventId: string, playerId: string) => `${eventId}:${playerId}`

export function filterEvents<T extends { type: EventType }>(events: T[], filter: EventFilter): T[] {
  if (filter === 'training') return events.filter((e) => !isGame(e.type))
  if (filter === 'spiele') return events.filter((e) => isGame(e.type))
  return events
}

export interface PersonStats<P> {
  person: P
  total: number
  present: number
  excused: number
  unexcused: number
  /** 0–100, eine Nachkommastelle */
  pct: number
}

/** Auswertung je Person über die gefilterten Termine (wie die bisherige Excel-Auswertung). */
export function computeStats<P extends MatrixData['people'][number]>(
  data: Omit<MatrixData, 'people'> & { people: P[] },
  filter: EventFilter,
): PersonStats<P>[] {
  const events = filterEvents(data.events, filter)
  return data.people.map((person) => {
    let present = 0
    let excused = 0
    let unexcused = 0
    for (const e of events) {
      const s = data.marks[markKey(e.id, person.id)]
      if (s === 'anwesend') present++
      else if (s === 'entschuldigt') excused++
      else if (s === 'unentschuldigt') unexcused++
    }
    const total = events.length
    const pct = total === 0 ? 0 : Math.round((1000 * present) / total) / 10
    return { person, total, present, excused, unexcused, pct }
  })
}
