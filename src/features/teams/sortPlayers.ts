import type { Player } from './api'

/** Aktive Spieler nach Nachname/Vorname, inaktive am Ende. */
export function sortPlayers(players: Player[]): Player[] {
  return [...players].sort((a, b) => {
    if (a.is_active !== b.is_active) return a.is_active ? -1 : 1
    return (
      a.last_name.localeCompare(b.last_name, 'de') || a.first_name.localeCompare(b.first_name, 'de')
    )
  })
}

/** Prüft die Kapitänsregel: höchstens ein C und ein VC je Mannschaft. */
export function captainConflict(
  players: Player[],
  role: 'C' | 'VC' | null,
  ownId?: string,
): Player | null {
  if (!role) return null
  return players.find((p) => p.captain_role === role && p.id !== ownId) ?? null
}

const staffOrder = { co_trainer: 0, betreuer: 1, spieler: 2 } as const

/** Kader aufteilen: Spieler (sortiert wie sortPlayers) und danach Co-Trainer, dann Betreuer. */
export function groupSquad<T extends Player>(people: T[]): { players: T[]; staff: T[] } {
  const sorted = sortPlayers(people) as T[]
  return {
    players: sorted.filter((p) => p.squad_role === 'spieler'),
    staff: sorted
      .filter((p) => p.squad_role !== 'spieler')
      .sort((a, b) => staffOrder[a.squad_role] - staffOrder[b.squad_role]),
  }
}
