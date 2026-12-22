import { addDays } from '../../lib/zonedTime'
import { occupied, toMin, type Booking } from '../fields/grid'

/**
 * Verteil- und Kabinenlogik des Planungsassistenten (reine Funktionen, ohne Datenbank).
 *
 * Trainings: jede Mannschaft trainiert einmal auf einem Platz (in Mortin eine Hälfte). Freie Plätze
 * haben Vorrang; ist keiner frei, wird ein Platz mit anderen Trainings geteilt (höchstens
 * MAX_SHARE Mannschaften gleichzeitig, nie mit Spielen oder Sperren). Fairness: zuerst der Belag (Natur-/Kunstrasen), den die
 * Mannschaft in der Vorgeschichte seltener hatte, dann der Platz, auf dem sie seltener war,
 * zuletzt die Priorität des Platzes.
 *
 * Kabinen (je Ort): 1 = Erste Mannschaft, 2/3 = Heimmannschaft, 4/5 = Gäste, Trainings 2–5.
 */

export type Surface = 'naturrasen' | 'kunstrasen'
export interface PlanField {
  id: string
  venue_id: string
  name: string
  surface: Surface
  priority: number
}
export interface PlanSlot {
  id: string
  team_id: string
  venue_id: string
  /** 1 = Montag … 7 = Sonntag */
  weekday: number
  start_time: string
  end_time: string
  cabin_auto: boolean
}
export type PlanBooking = Pick<
  Booking,
  | 'field_id'
  | 'date'
  | 'start_time'
  | 'end_time'
  | 'with_buffer'
  | 'team_id'
  | 'kind'
  | 'cabin'
  | 'cabin_guest'
>
export interface HistoryEntry {
  team_id: string
  field_id: string
}
export interface Unavailable {
  field_id: string
  date: string
}
export interface Proposal {
  slotId: string
  team_id: string
  date: string
  start_time: string
  end_time: string
  field_id: string | null
  cabin: string | null
  /** neu = Vorschlag, vorhanden = Mannschaft ist schon gebucht, kein_platz = nichts frei */
  status: 'neu' | 'vorhanden' | 'kein_platz'
  reason?: string
}
export interface PlanInput {
  monday: string
  slots: PlanSlot[]
  fields: PlanField[]
  unavailable: Unavailable[]
  /** Bestehende Buchungen der Woche (alle Arten) */
  bookings: PlanBooking[]
  /** Trainings der Vorwochen (z. B. letzte 4 Wochen) */
  history: HistoryEntry[]
  /** Mannschaften mit eigener Kabine 1 (Erste Mannschaft) */
  firstTeamIds: Set<string>
}

/** Kabine bleibt nach dem Ende noch so lange belegt (Duschen/Umziehen). */
export const CABIN_AFTER_MINUTES = 30
export const NO_FIELD_FREE = 'Kein Platz frei'
export const FIELD_SHARED = 'Platz geteilt'
/** Höchstens so viele Mannschaften gleichzeitig auf einem Platz (wie im Feldplan). */
export const MAX_SHARE = 3
export const FIELD_BLOCKED = 'Gebuchter Platz ist nicht bespielbar – bitte umbuchen'

const TRAINING_CABINS = ['2', '3', '4', '5']
const HOME_CABINS = ['2', '3']
const GUEST_CABINS = ['4', '5']
const FIRST_CABIN = '1'

/** Kabinennummern einer Buchung, auch aus Freitext wie „2/3“. */
export function cabinsOf(b: Pick<PlanBooking, 'cabin' | 'cabin_guest'>): string[] {
  return [b.cabin, b.cabin_guest].flatMap((c) => (c ?? '').split(/[^0-9A-Za-z]+/).filter(Boolean))
}

interface CabinUse {
  venue: string
  date: string
  from: number
  to: number
  cabins: string[]
}
type Times = Pick<PlanBooking, 'start_time' | 'end_time' | 'with_buffer'>
const cabinWindow = (b: Times): [number, number] => {
  const [from, to] = occupied(b)
  return [from, to + CABIN_AFTER_MINUTES]
}
const overlaps = (a: [number, number], b: [number, number]) => a[0] < b[1] && b[0] < a[1]

function usesOf(bookings: PlanBooking[], fieldVenue: Map<string, string>): CabinUse[] {
  return bookings.flatMap((b) => {
    const cabins = cabinsOf(b)
    const venue = fieldVenue.get(b.field_id)
    if (!cabins.length || !venue) return []
    const [from, to] = cabinWindow(b)
    return [{ venue, date: b.date, from, to, cabins }]
  })
}

function freeCabin(
  options: string[],
  venue: string,
  date: string,
  win: [number, number],
  uses: CabinUse[],
) {
  const busy = new Set(
    uses
      .filter((u) => u.venue === venue && u.date === date && overlaps([u.from, u.to], win))
      .flatMap((u) => u.cabins),
  )
  return options.find((c) => !busy.has(c)) ?? null
}

/** Kabinen für ein Heimspiel: Heim 2/3 (Erste Mannschaft 1), Gäste 4/5; `null`, wenn alle belegt. */
export function assignGameCabins(
  game: Times & { field_id: string; date: string; firstTeam: boolean },
  existing: PlanBooking[],
  fieldVenue: Map<string, string>,
): { cabin: string | null; cabin_guest: string | null } {
  const venue = fieldVenue.get(game.field_id) ?? ''
  const win = cabinWindow(game)
  const uses = usesOf(existing, fieldVenue)
  const cabin = freeCabin(
    game.firstTeam ? [FIRST_CABIN, ...HOME_CABINS] : HOME_CABINS,
    venue,
    game.date,
    win,
    uses,
  )
  const cabin_guest = freeCabin(GUEST_CABINS, venue, game.date, win, uses)
  return { cabin, cabin_guest }
}

/** Schlägt für jede feste Trainingszeit der Woche einen Platz und eine Kabine vor. */
export function planWeek(input: PlanInput): Proposal[] {
  const { monday, fields, firstTeamIds } = input
  const fieldVenue = new Map(fields.map((f) => [f.id, f.venue_id]))
  const surfaceOf = new Map(fields.map((f) => [f.id, f.surface]))
  const blocked = new Set(input.unavailable.map((u) => `${u.field_id}|${u.date}`))
  const booked: PlanBooking[] = [...input.bookings]
  const history: HistoryEntry[] = [...input.history]
  const result: Proposal[] = []

  const todo = input.slots.map((s) => ({
    slot: s,
    date: addDays(monday, s.weekday - 1),
    range: occupied({ start_time: s.start_time, end_time: s.end_time, with_buffer: true }),
  }))

  const pickCabin = (s: PlanSlot, date: string, fieldId: string) => {
    if (!s.cabin_auto) return null
    const win = cabinWindow({ start_time: s.start_time, end_time: s.end_time, with_buffer: true })
    const options = firstTeamIds.has(s.team_id)
      ? [FIRST_CABIN, ...TRAINING_CABINS]
      : TRAINING_CABINS
    return freeCabin(options, fieldVenue.get(fieldId) ?? '', date, win, usesOf(booked, fieldVenue))
  }

  // Schon gebuchte Trainings der Mannschaft übernehmen
  for (let i = todo.length - 1; i >= 0; i--) {
    const { slot, date, range } = todo[i]
    const own = input.bookings.find(
      (b) =>
        b.team_id === slot.team_id &&
        b.date === date &&
        fieldVenue.get(b.field_id) === slot.venue_id &&
        overlaps(occupied(b), range),
    )
    if (own) {
      result.push({
        ...base(slot, date),
        field_id: own.field_id,
        cabin: own.cabin,
        status: 'vorhanden',
        ...(blocked.has(`${own.field_id}|${date}`) ? { reason: FIELD_BLOCKED } : {}),
      })
      history.push({ team_id: slot.team_id, field_id: own.field_id })
      todo.splice(i, 1)
    }
  }

  const usage = (t: (typeof todo)[number], fieldId: string) =>
    booked.filter(
      (b) => b.field_id === fieldId && b.date === t.date && overlaps(occupied(b), t.range),
    )
  const usable = (t: (typeof todo)[number]) =>
    fields.filter((f) => f.venue_id === t.slot.venue_id && !blocked.has(`${f.id}|${t.date}`))
  const candidates = (t: (typeof todo)[number]) => usable(t).filter((f) => !usage(t, f.id).length)
  /** Plätze, die nur mit anderen Trainings belegt und noch nicht voll sind. */
  const shareable = (t: (typeof todo)[number]) =>
    usable(t).filter((f) => {
      const u = usage(t, f.id)
      return u.length < MAX_SHARE && u.every((b) => b.kind === 'training')
    })

  while (todo.length) {
    // Mannschaft mit den wenigsten freien Plätzen zuerst, dann früher am Tag
    const scored = todo.map((t, i) => ({ t, i, options: candidates(t) }))
    scored.sort(
      (a, b) =>
        a.options.length - b.options.length ||
        a.t.date.localeCompare(b.t.date) ||
        toMin(a.t.slot.start_time) - toMin(b.t.slot.start_time) ||
        a.i - b.i,
    )
    const { t, i, options } = scored[0]
    todo.splice(i, 1)
    const { slot, date } = t
    let shared = false
    if (!options.length) {
      const fallback = shareable(t)
      const least = Math.min(...fallback.map((f) => usage(t, f.id).length))
      options.push(...fallback.filter((f) => usage(t, f.id).length === least))
      shared = options.length > 0
    }
    if (!options.length) {
      result.push({
        ...base(slot, date),
        field_id: null,
        cabin: null,
        status: 'kein_platz',
        reason: NO_FIELD_FREE,
      })
      continue
    }
    const mine = history.filter((h) => h.team_id === slot.team_id)
    const surfaceCount = (s: Surface) => mine.filter((h) => surfaceOf.get(h.field_id) === s).length
    const fieldCount = (id: string) => mine.filter((h) => h.field_id === id).length
    const field = [...options].sort(
      (a, b) =>
        surfaceCount(a.surface) - surfaceCount(b.surface) ||
        fieldCount(a.id) - fieldCount(b.id) ||
        a.priority - b.priority,
    )[0]
    const cabin = pickCabin(slot, date, field.id)
    result.push({
      ...base(slot, date),
      field_id: field.id,
      cabin,
      status: 'neu',
      ...(shared ? { reason: FIELD_SHARED } : {}),
    })
    history.push({ team_id: slot.team_id, field_id: field.id })
    booked.push({
      field_id: field.id,
      date,
      start_time: slot.start_time,
      end_time: slot.end_time,
      with_buffer: true,
      team_id: slot.team_id,
      kind: 'training',
      cabin,
      cabin_guest: null,
    })
  }

  const order = new Map(input.slots.map((s, i) => [s.id, i]))
  return result.sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      toMin(a.start_time) - toMin(b.start_time) ||
      (order.get(a.slotId) ?? 0) - (order.get(b.slotId) ?? 0),
  )
}

const base = (s: PlanSlot, date: string) => ({
  slotId: s.id,
  team_id: s.team_id,
  date,
  start_time: s.start_time,
  end_time: s.end_time,
})
