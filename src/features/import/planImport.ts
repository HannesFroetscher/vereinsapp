import type { ParsedPlayer } from './parseAttendanceSheet'

export interface ExistingPlayer {
  id: string
  first_name: string
  last_name: string
}

/** Vergleichsschlüssel für Namen (ohne Groß-/Kleinschreibung und Randleerzeichen). */
export const nameKey = (first: string, last: string) =>
  `${last.trim().toLocaleLowerCase('de')}|${first.trim().toLocaleLowerCase('de')}`

/**
 * Welche Spieler sind neu, welche gibt es (gleicher Vor- und Nachname) schon?
 * `include[i] === false` schließt Zeile i aus.
 */
export function planImport(
  players: ParsedPlayer[],
  include: boolean[],
  existing: ExistingPlayer[],
) {
  const byName = new Map(existing.map((p) => [nameKey(p.first_name, p.last_name), p.id]))
  const seen = new Set<string>()
  const toCreate: { index: number; player: ParsedPlayer }[] = []
  const existingIds: Record<number, string> = {}
  players.forEach((p, index) => {
    if (include[index] === false || !p.lastName.trim()) return
    const k = nameKey(p.firstName, p.lastName)
    if (byName.has(k)) existingIds[index] = byName.get(k)!
    else if (!seen.has(k)) toCreate.push({ index, player: p })
    seen.add(k)
  })
  return { toCreate, existingIds }
}
