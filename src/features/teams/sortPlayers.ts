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
