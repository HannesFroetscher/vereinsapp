import type { Database } from '../../lib/database.types'
import type { AttendanceStatus } from './eventLabels'

type SquadRole = Database['public']['Enums']['squad_role']
type Person = { id: string; squad_role: SquadRole }
export type Marks = Partial<Record<string, AttendanceStatus>>

/** Erneutes Tippen auf den aktiven Status entfernt ihn, sonst wird der gedrückte gesetzt. */
export function toggleStatus(
  current: AttendanceStatus | null,
  pressed: AttendanceStatus,
): AttendanceStatus | null {
  return current === pressed ? null : pressed
}

/** Anwesende Spieler / alle Spieler (Co-Trainer und Betreuer zählen nicht). */
export function countPresent(people: Person[], marks: Marks) {
  const players = people.filter((p) => p.squad_role === 'spieler')
  return {
    present: players.filter((p) => marks[p.id] === 'anwesend').length,
    total: players.length,
  }
}

/** Spieler ohne Eintrag (für „Alle anwesend"). */
export function missingPlayers(people: Person[], marks: Marks): string[] {
  return people.filter((p) => p.squad_role === 'spieler' && !marks[p.id]).map((p) => p.id)
}
