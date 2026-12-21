import { addDays, toZoned, weekdayOf } from '../../lib/zonedTime'
import { bookingsForEvent, occupied, type Booking } from './grid'

/** Spielarten, die in der Spalte „Spiele auf anderen Plätzen“ landen, wenn kein Feld gebucht ist. */
const GAME_TYPES = new Set(['meisterschaft', 'freundschaftsspiel', 'turnier'])
/** Mannschaftstermine ohne Feld, die unter „Sonstiges“ stehen. */
const OTHER_TYPES = new Set(['mannschaftstag', 'sonstiges'])

/** Montag der Woche, in der `date` liegt. */
export const mondayOf = (date: string) => addDays(date, 1 - weekdayOf(date))

/** „17:30“ → „17.30“ wie in der Papiervorlage. */
export const dot = (time: string) => time.slice(0, 5).replace(':', '.')

/**
 * Sichtbarer Zeitraum eines Tages auf dem Ausdruck: Mo–Fr 15–21 Uhr, Sa/So 10–18:30 Uhr,
 * erweitert (auf halbe Stunden) um alle Buchungen des Tages.
 */
export function printRange(date: string, bookings: Booking[]): [number, number] {
  const weekend = weekdayOf(date) >= 6
  let start = weekend ? 10 * 60 : 15 * 60
  let end = weekend ? 18 * 60 + 30 : 21 * 60
  for (const b of bookings) {
    if (b.date !== date) continue
    const [s, e] = occupied(b)
    start = Math.min(start, Math.floor(s / 30) * 30)
    end = Math.max(end, Math.ceil(e / 30) * 30)
  }
  return [start, end]
}

export interface PrintEvent {
  id: string
  team_id: string
  type: string
  starts_at: string
  ends_at: string | null
  is_home: boolean | null
  opponent: string | null
  location: string | null
  teams: { name: string; color?: string | null } | null
}

export interface SideItem {
  key: string
  text: string
  color?: string | null
}

/** „Spiele auf anderen Plätzen“: Spiele des Tages ohne Feldbuchung (auswärts, St. Leonhard …). */
export function otherPlaceGames(date: string, events: PrintEvent[], bookings: Booking[]) {
  return events
    .filter(
      (e) =>
        GAME_TYPES.has(e.type) &&
        toZoned(e.starts_at).date === date &&
        bookingsForEvent(e, bookings).length === 0,
    )
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map<SideItem>((e) => {
      const where = e.location?.trim()
        ? ` in ${e.location.trim()}`
        : e.is_home === false
          ? ' auswärts'
          : ''
      const label = e.type === 'turnier' ? ' Turnier' : ''
      const vs = e.opponent ? ` VS ${e.opponent}` : ''
      return {
        key: e.id,
        text: `${e.teams?.name ?? ''}${label}${where}${vs} ${dot(toZoned(e.starts_at).time)}`.trim(),
        color: e.teams?.color,
      }
    })
}

/** Mannschaftstage und sonstige Mannschaftstermine ohne Feld, für die Spalte „Sonstiges“. */
export function otherTeamEvents(date: string, events: PrintEvent[], bookings: Booking[]) {
  return events
    .filter(
      (e) =>
        OTHER_TYPES.has(e.type) &&
        toZoned(e.starts_at).date === date &&
        bookingsForEvent(e, bookings).length === 0,
    )
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .map<SideItem>((e) => ({
      key: e.id,
      text: `${dot(toZoned(e.starts_at).time)} ${e.teams?.name ?? ''} ${
        e.type === 'mannschaftstag' ? 'Mannschaftstag' : 'Termin'
      }${e.location?.trim() ? ` (${e.location.trim()})` : ''}`,
      color: e.teams?.color,
    }))
}
