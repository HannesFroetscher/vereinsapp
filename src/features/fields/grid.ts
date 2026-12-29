import { toZoned } from '../../lib/zonedTime'
import type { Tables } from '../../lib/database.types'

export type Booking = Omit<Tables<'field_bookings'>, 'created_at' | 'created_by'>
export type FieldInfo = Pick<
  Tables<'fields'>,
  'id' | 'name' | 'short_name' | 'full_field_key' | 'venue_id'
>
export type FieldNeed = 'halb' | 'ganz'

/** Ein Kästchen im Raster = 15 Minuten. */
export const SLOT_MINUTES = 15
/** Vorschlag für die Länge einer Trainingseinheit (6 Kästchen). */
export const DEFAULT_TRAINING_MINUTES = 90

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const fromMin = (n: number) =>
  `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

/** Belegter Zeitraum in Minuten: mit Puffer beginnt er ein Kästchen früher. */
export function occupied(b: Pick<Booking, 'start_time' | 'end_time' | 'with_buffer'>) {
  const start = toMin(b.start_time) - (b.with_buffer ? SLOT_MINUTES : 0)
  return [start, toMin(b.end_time)] as [number, number]
}

const overlap = (a: [number, number], b: [number, number]) => a[0] < b[1] && b[0] < a[1]

/** Raster beginnt beim Öffnen hier ganz links (davor und danach wird gescrollt). */
export const GRID_SCROLL_START = 16 * 60

/** Sichtbarer Bereich eines Tages: täglich 9–21 Uhr, erweitert auf Buchungen. */
export function gridRange(_date: string, bookings: Booking[]): [number, number] {
  let start = 9 * 60
  let end = 21 * 60
  for (const b of bookings) {
    const [s, e] = occupied(b)
    start = Math.min(start, Math.floor(s / 60) * 60)
    end = Math.max(end, Math.ceil(e / 60) * 60)
  }
  return [start, end]
}

export interface LaidOut<T extends Booking = Booking> {
  booking: T
  from: number
  to: number
  /** 0 oder 1 – bei geteiltem Platz liegen die Buchungen übereinander */
  lane: number
  lanes: number
}

/** Ordnet die Buchungen eines Platzes in Spuren an (geteilt → 2 Spuren). */
export function layoutField<T extends Booking>(bookings: T[]): LaidOut<T>[] {
  const items = bookings
    .map((booking) => {
      const [from, to] = occupied(booking)
      return { booking, from, to, lane: 0, lanes: 1 }
    })
    .sort((a, b) => a.from - b.from || a.to - b.to)
  const laneEnd: number[] = []
  for (const it of items) {
    const lane = laneEnd.findIndex((end) => end <= it.from)
    it.lane = lane === -1 ? laneEnd.length : lane
    laneEnd[it.lane] = it.to
  }
  // Spurenzahl: je zusammenhängender Gruppe sich überschneidender Buchungen (bis zu drei
  // Mannschaften je Platz) die höchste Spur plus eins, damit sich nichts überdeckt
  let group: typeof items = []
  let groupEnd = -Infinity
  const close = () => {
    const lanes = Math.max(...group.map((o) => o.lane)) + 1
    for (const o of group) o.lanes = lanes
  }
  for (const it of items) {
    if (group.length && it.from >= groupEnd) {
      close()
      group = []
    }
    group.push(it)
    groupEnd = Math.max(groupEnd, it.to)
  }
  if (group.length) close()
  return items
}

/**
 * Spätestes Ende (Minuten), bis zu dem ein Trainer ab `start` buchen darf (Woche geöffnet): das
 * graue Kästchen davor und die Einheit müssen frei sein; höchstens bis `dayEnd`.
 * `null`, wenn ab `start` nicht buchbar.
 */
export function trainerMaxEnd(
  fieldId: string,
  start: number,
  bookings: Booking[],
  dayStart: number,
  dayEnd: number,
): number | null {
  const from = start - SLOT_MINUTES
  if (from < dayStart || start >= dayEnd) return null
  let end = dayEnd
  for (const b of bookings) {
    if (b.field_id !== fieldId) continue
    const [s, e] = occupied(b)
    if (s < start + SLOT_MINUTES && e > from) return null
    if (s >= start + SLOT_MINUTES) end = Math.min(end, s)
  }
  return end
}

/** Feldbedarf bei Spielen: ab U12, Jugend, Junioren und Erwachsene ein ganzes Feld, sonst ein halbes. */
export function defaultFieldNeed(teamName: string): FieldNeed {
  return /^U ?(1[2-9]|2\d)(\D|$)|jugend|junior|erste|zweite|damen|herren|reserve|kampf/i.test(
    teamName.trim(),
  )
    ? 'ganz'
    : 'halb'
}

/** Andere Hälfte des ganzen Feldes; `null`, wenn der Platz selbst schon ein ganzes Feld ist. */
export function partnerField<T extends Pick<FieldInfo, 'id' | 'full_field_key'>>(
  fieldId: string,
  fields: T[],
): T | null {
  const key = fields.find((f) => f.id === fieldId)?.full_field_key
  if (!key) return null
  return fields.find((f) => f.id !== fieldId && f.full_field_key === key) ?? null
}

/**
 * Buchungen, die zusammen eingetragen wurden (z. B. beide Hälften eines ganzen Feldes): gleicher
 * Termin, gleiche Zeit, gleicher Stand (Wunsch oder fest). Ohne Termin nur die Buchung selbst.
 */
export function bookingGroup<T extends Booking>(b: T, bookings: T[]): T[] {
  if (!b.event_id) return [b]
  const others = bookings.filter(
    (o) =>
      o.id !== b.id &&
      o.event_id === b.event_id &&
      o.date === b.date &&
      o.start_time === b.start_time &&
      o.end_time === b.end_time &&
      o.is_request === b.is_request,
  )
  return [b, ...others]
}

/** Fasst zusammengehörende Buchungen zu Gruppen zusammen, Reihenfolge wie in der Liste. */
export function groupBookings<T extends Booking>(bookings: T[]): T[][] {
  const seen = new Set<string>()
  const groups: T[][] = []
  for (const b of bookings) {
    if (seen.has(b.id)) continue
    const group = bookingGroup(b, bookings)
    for (const o of group) seen.add(o.id)
    groups.push(group)
  }
  return groups
}

/**
 * Spiel einer Mannschaft mit Bedarf „ganz“ auf einer Platzhälfte: Ist die Partnerhälfte im selben
 * Zeitraum nicht für dieselbe Mannschaft gebucht, wird sie zurückgegeben (für Hinweis und Knopf).
 */
export function fieldNeedWarning(
  need: FieldNeed,
  fieldId: string,
  fields: FieldInfo[],
  bookings: Booking[],
  teamId: string,
  start: number,
  end: number,
): { partner: FieldInfo } | null {
  if (need !== 'ganz') return null
  const partner = partnerField(fieldId, fields)
  if (!partner) return null
  const covered = bookings.some(
    (b) =>
      b.field_id === partner.id &&
      b.team_id === teamId &&
      toMin(b.start_time) <= start &&
      toMin(b.end_time) >= end,
  )
  return covered ? null : { partner }
}

/** Buchungen, die zu einem Termin gehören: über `event_id`, sonst gleiche Mannschaft und Zeit. */
export function bookingsForEvent(
  event: { id: string; team_id: string; starts_at: string; ends_at: string | null },
  bookings: Booking[],
): Booking[] {
  const linked = bookings.filter((b) => b.event_id === event.id && b.team_id === event.team_id)
  if (linked.length) return linked
  const s = toZoned(event.starts_at)
  const start = toMin(s.time)
  const end = event.ends_at ? toMin(toZoned(event.ends_at).time) : start + DEFAULT_TRAINING_MINUTES
  return bookings.filter(
    (b) =>
      b.team_id === event.team_id &&
      b.date === s.date &&
      overlap([toMin(b.start_time), toMin(b.end_time)], [start, end]),
  )
}

/** Vorschläge für „Sonstiges“ (frei änderbar). */
export const OTHER_SUGGESTIONS = [
  'Musikkapelle Marschprobe',
  'Externe Mannschaft',
  'Trainingslager',
  'DELTA Fördertraining',
  'JuniorCamp',
]

/**
 * Wird ein Platz beim Termin für einen Trainer nur als Wunsch eingetragen? Ja, wenn die Woche
 * noch nicht freigegeben ist oder es weder Training noch Spiel ist (Sonstiges vergibt der Admin).
 */
export function fieldAsRequest(isAdmin: boolean, weekOpen: boolean, kind: string) {
  return !isAdmin && (!weekOpen || (kind !== 'training' && kind !== 'spiel'))
}
