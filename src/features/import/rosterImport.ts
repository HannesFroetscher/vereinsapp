import { DEFAULT_HOME_CLUB } from '../../config/club'
import { toIsoDate } from './parseAttendanceSheet'
import { nameKey } from './planImport'

/**
 * Eine Zeile der Vereinsliste: A Nachname, B Vorname, C Mannschaft, D Geburtsdatum,
 * E Stammverein (leer = St. Martin Moos; `homeClubGiven` merkt, ob er in der Datei stand).
 */
export interface RosterRow {
  lastName: string
  firstName: string
  teamName: string
  birthDate: string | null
  homeClub: string
  homeClubGiven: boolean
}

const text = (v: unknown) => (v == null ? '' : String(v).replace(/\s+/g, ' ').trim())
const HEADER = /^(name|nachname|familienname)$/i

/** Liest die Vereinsliste; Fehler werden als Warnungen gesammelt, nie geworfen. */
export function parseRosterSheet(data: unknown[][]): { rows: RosterRow[]; warnings: string[] } {
  const rows: RosterRow[] = []
  const warnings: string[] = []
  data.forEach((r, i) => {
    const lastName = text(r?.[0])
    const firstName = text(r?.[1])
    if (!lastName && !firstName) return
    if (HEADER.test(lastName)) return
    const teamName = text(r?.[2])
    const birthRaw = r?.[3]
    const birthDate = toIsoDate(birthRaw)
    if (text(birthRaw) && !birthDate)
      warnings.push(`Zeile ${i + 1}: Geburtsdatum „${text(birthRaw)}“ nicht erkannt.`)
    if (!teamName) warnings.push(`Zeile ${i + 1}: ${lastName} ${firstName} hat keine Mannschaft.`)
    const club = text(r?.[4])
    rows.push({
      lastName,
      firstName,
      teamName,
      birthDate,
      homeClub: club || DEFAULT_HOME_CLUB,
      homeClubGiven: !!club,
    })
  })
  return { rows, warnings }
}

/** Vergleichsschlüssel für Mannschaftsnamen („u 11“ = „U11“, „Erste M“ = „Erste M.“). */
export const teamKey = (name: string) => name.toLocaleLowerCase('de').replace(/[\s.]/g, '')

export type RosterStatus = 'new' | 'existing' | 'duplicate' | 'missingTeam' | 'noTeam' | 'skipped'

export interface RosterItem {
  status: RosterStatus
  teamId?: string
  playerId?: string
}

export interface ExistingRosterPlayer {
  id: string
  team_id: string
  first_name: string
  last_name: string
  birth_date: string | null
  home_club: string
}

/**
 * Ordnet jede Zeile einer Mannschaft der Saison zu und bestimmt, ob der Spieler neu ist.
 * Vorhanden = gleicher Vor- und Nachname in derselben Mannschaft.
 */
export function planRoster(
  rows: RosterRow[],
  include: boolean[],
  teams: { id: string; name: string }[],
  existing: ExistingRosterPlayer[],
) {
  const teamByKey = new Map(teams.map((t) => [teamKey(t.name), t.id]))
  const playerByKey = new Map(
    existing.map((p) => [`${p.team_id}|${nameKey(p.first_name, p.last_name)}`, p.id]),
  )
  const seen = new Set<string>()
  const missing = new Map<string, string>()
  const items: RosterItem[] = rows.map((r, i) => {
    if (include[i] === false || !r.lastName) return { status: 'skipped' }
    if (!r.teamName) return { status: 'noTeam' }
    const teamId = teamByKey.get(teamKey(r.teamName))
    if (!teamId) {
      if (!missing.has(teamKey(r.teamName))) missing.set(teamKey(r.teamName), r.teamName)
      return { status: 'missingTeam' }
    }
    const k = `${teamId}|${nameKey(r.firstName, r.lastName)}`
    const playerId = playerByKey.get(k)
    if (playerId) return { status: 'existing', teamId, playerId }
    if (seen.has(k)) return { status: 'duplicate', teamId }
    seen.add(k)
    return { status: 'new', teamId }
  })
  return { items, missingTeams: [...missing.values()] }
}
