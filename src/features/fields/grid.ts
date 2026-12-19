import { toZoned, weekdayOf } from '../../lib/zonedTime'
import type { Tables } from '../../lib/database.types'

export type Booking = Omit<Tables<'field_bookings'>, 'created_at' | 'created_by'>
export type Window = Pick<
  Tables<'field_windows'>,
  'id' | 'field_id' | 'date' | 'start_time' | 'end_time'
>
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

/** Sichtbarer Bereich eines Tages: Mo–Fr 15–21 Uhr, Sa/So 8–21 Uhr, erweitert auf Buchungen. */
export function gridRange(
  date: string,
  bookings: Booking[],
  windows: Pick<Window, 'start_time' | 'end_time'>[] = [],
): [number, number] {
  let start = weekdayOf(date) >= 6 ? 8 * 60 : 15 * 60
  let end = 21 * 60
  for (const b of bookings) {
    const [s, e] = occupied(b)
    start = Math.min(start, Math.floor(s / 60) * 60)
    end = Math.max(end, Math.ceil(e / 60) * 60)
  }
  for (const w of windows) {
    start = Math.min(start, Math.floor(toMin(w.start_time) / 60) * 60)
    end = Math.max(end, Math.ceil(toMin(w.end_time) / 60) * 60)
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
  for (const it of items) {
    if (items.some((o) => o !== it && overlap([o.from, o.to], [it.from, it.to]))) it.lanes = 2
  }
  return items
}

/**
 * Spätestes Ende (Minuten), bis zu dem ein Trainer ab `start` buchen darf: der Puffer davor und
 * die Einheit müssen in einer Freigabe liegen und frei sein. `null`, wenn ab `start` nicht buchbar.
 */
export function trainerMaxEnd(
  fieldId: string,
  start: number,
  bookings: Booking[],
  windows: Window[],
): number | null {
  const from = start - SLOT_MINUTES
  const win = windows.find(
    (w) => w.field_id === fieldId && toMin(w.start_time) <= from && toMin(w.end_time) > start,
  )
  if (!win) return null
  let end = toMin(win.end_time)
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
  const field = fields.find((f) => f.id === fieldId)
  if (!field?.full_field_key) return null
  const partner = fields.find((f) => f.id !== fieldId && f.full_field_key === field.full_field_key)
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
