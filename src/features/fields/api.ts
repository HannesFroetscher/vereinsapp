import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { TablesInsert } from '../../lib/database.types'
import { addDays, toUtcIso, weekdayOf } from '../../lib/zonedTime'
import type { Booking } from './grid'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export interface BookingTeam {
  name: string
  color: string | null
  field_need: string
  /** Trainer der Mannschaft (für den Hinweis „bitte absprechen“) */
  team_trainers?: { profiles: { full_name: string } | null }[]
}
export type BookingRow = Booking & { teams: BookingTeam | null; created_by?: string | null }

export const fieldKeys = {
  fields: ['fields'] as const,
  bookings: (from: string, to: string) => ['field-bookings', from, to] as const,
  openWeeks: (from: string, to: string) => ['field-open-weeks', from, to] as const,
}

/** Anlagen mit ihren Plätzen, sortiert wie im Excel. */
export function useVenues() {
  return useQuery({
    queryKey: fieldKeys.fields,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const venues = check(await supabase.from('venues').select('*').order('sort_order')) ?? []
      const fields = check(await supabase.from('fields').select('*').order('sort_order')) ?? []
      return venues.map((v) => ({
        ...v,
        fields: fields
          .filter((f) => f.venue_id === v.id)
          .map((f) => ({ ...f, surface: f.surface as 'naturrasen' | 'kunstrasen' })),
      }))
    },
  })
}

const BOOKING_COLS =
  'id, field_id, date, start_time, end_time, team_id, kind, cabin, cabin_guest, with_buffer, note, event_id, is_request, created_by, teams(name, color, field_need, team_trainers(profiles(full_name)))'

/** Buchungen von `from` bis einschließlich `to` (YYYY-MM-DD). */
export function useBookings(from: string, to: string) {
  return useQuery({
    queryKey: fieldKeys.bookings(from, to),
    queryFn: async () =>
      (check(
        await supabase
          .from('field_bookings')
          .select(BOOKING_COLS)
          .gte('date', from)
          .lte('date', to)
          .order('start_time'),
      ) ?? []) as BookingRow[],
  })
}

/** Wochen (Montag), die der Admin zur Buchung durch Trainer geöffnet hat. */
export function useOpenWeeks(from: string, to: string) {
  return useQuery({
    queryKey: fieldKeys.openWeeks(from, to),
    queryFn: async () =>
      new Set(
        (
          check(
            await supabase
              .from('field_open_weeks')
              .select('week_start')
              .gte('week_start', from)
              .lte('week_start', to),
          ) ?? []
        ).map((w) => w.week_start),
      ),
  })
}

export function useSetWeekOpen() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ monday, open }: { monday: string; open: boolean }) => {
      if (open) check(await supabase.from('field_open_weeks').upsert({ week_start: monday }))
      else check(await supabase.from('field_open_weeks').delete().eq('week_start', monday))
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['field-open-weeks'] }),
  })
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['field-bookings'] })
  }
}

export function useSaveBookings() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (rows: TablesInsert<'field_bookings'>[]) => {
      check(await supabase.from('field_bookings').insert(rows))
    },
    onSettled: invalidate,
  })
}

/**
 * Platz buchen und dazu gleich einen Termin im Kalender anlegen (`event`), oder mit einem
 * bestehenden verknüpfen (`rows[].event_id`). Scheitert die Buchung, wird der neue Termin wieder
 * entfernt.
 */
export function useBookWithEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      event,
      rows,
    }: {
      event?: TablesInsert<'events'>
      rows: TablesInsert<'field_bookings'>[]
    }) => {
      let eventId: string | null = null
      if (event) {
        const created = check(await supabase.from('events').insert(event).select('id').single())
        eventId = created!.id
      }
      const res = await supabase
        .from('field_bookings')
        .insert(eventId ? rows.map((r) => ({ ...r, event_id: eventId })) : rows)
      if (res.error) {
        if (eventId) await supabase.from('events').delete().eq('id', eventId)
        throw new Error(res.error.message)
      }
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['field-bookings'] })
      void qc.invalidateQueries({ queryKey: ['events'] })
      void qc.invalidateQueries({ queryKey: ['today-events'] })
    },
  })
}

/** Vorlage für den Termin, der zu einer Buchung angelegt wird (Mannschaft und Zeit kommen aus der Buchung). */
export type EventTemplate = Omit<TablesInsert<'events'>, 'team_id' | 'starts_at' | 'ends_at'>

/** Terminart passend zur Buchungsart, wenn kein Vorbild-Termin da ist. */
export const eventTypeForKind = (kind: string | null | undefined) =>
  kind === 'spiel' ? 'meisterschaft' : kind === 'training' ? 'training' : 'sonstiges'

/**
 * Bucht Plätze (z. B. beide Hälften eines ganzen Feldes) und verknüpft sie mit einem Termin der
 * Mannschaft: ein vorhandener Termin, der sich zeitlich überschneidet, wird übernommen, sonst wird
 * einer aus `template` angelegt. Scheitert die Buchung, wird ein neu angelegter Termin wieder
 * gelöscht. Buchungen ohne Mannschaft (Sperre, Sonstiges) bleiben ohne Termin.
 */
export async function bookLinked(
  rows: TablesInsert<'field_bookings'>[],
  template: EventTemplate,
): Promise<void> {
  const first = rows[0]
  if (!first?.team_id) {
    check(await supabase.from('field_bookings').insert(rows))
    return
  }
  const from = toUtcIso(first.date, first.start_time.slice(0, 5))
  const to = toUtcIso(first.date, first.end_time.slice(0, 5))
  const existing = check(
    await supabase
      .from('events')
      .select('id, starts_at, ends_at')
      .eq('team_id', first.team_id)
      .gte('starts_at', toUtcIso(first.date, '00:00'))
      .lt('starts_at', toUtcIso(addDays(first.date, 1), '00:00')),
  )
  const match = (existing ?? []).find(
    (e) =>
      e.starts_at < to &&
      (e.ends_at ?? new Date(Date.parse(e.starts_at) + 90 * 60_000).toISOString()) > from,
  )
  let eventId = match?.id
  let created = false
  if (!eventId) {
    eventId = check(
      await supabase
        .from('events')
        .insert({ ...template, team_id: first.team_id, starts_at: from, ends_at: to })
        .select('id')
        .single(),
    )!.id
    created = true
  }
  const res = await supabase
    .from('field_bookings')
    .insert(rows.map((r) => ({ ...r, event_id: eventId })))
  if (res.error) {
    if (created) await supabase.from('events').delete().eq('id', eventId)
    throw new Error(res.error.message)
  }
}

/** Wie `useSaveBookings`, legt aber zu Mannschaftsbuchungen gleich den Termin an (`bookLinked`). */
export function useSaveBookingsLinked() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      rows,
      template,
    }: {
      rows: TablesInsert<'field_bookings'>[]
      template: EventTemplate
    }) => bookLinked(rows, template),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['field-bookings'] })
      void qc.invalidateQueries({ queryKey: ['events'] })
      void qc.invalidateQueries({ queryKey: ['today-events'] })
    },
  })
}

export function useUpdateBooking() {
  const invalidate = useInvalidate()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...values }: Partial<Booking> & { id: string }) => {
      const res = check(
        await supabase.from('field_bookings').update(values).eq('id', id).select('id'),
      )
      if (!res?.length) throw new Error('Buchung konnte nicht geändert werden.')
    },
    // der verknüpfte Termin (und sein Bus) zieht in der Datenbank mit
    onSettled: () => {
      invalidate()
      for (const key of ['events', 'event', 'today-events', 'bus-trips', 'away-games'])
        void qc.invalidateQueries({ queryKey: [key] })
    },
  })
}

/**
 * Buchung löschen (mehrere IDs: beide Hälften eines ganzen Feldes). Ist sie mit einem Termin verknüpft (`event_id`) und hängt keine andere Buchung
 * mehr an diesem Termin (z. B. die zweite Hälfte eines ganzen Feldes), wird der Termin samt
 * Präsenzen ebenfalls gelöscht.
 */
export function useDeleteBooking() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = check(
        await supabase.from('field_bookings').delete().in('id', ids).select('id, event_id'),
      )
      if (!res?.length) throw new Error('Buchung konnte nicht gelöscht werden.')
      const eventId = res[0].event_id
      if (!eventId) return
      const rest = check(
        await supabase.from('field_bookings').select('id').eq('event_id', eventId).limit(1),
      )
      if (rest?.length) return
      const gone = check(await supabase.from('events').delete().eq('id', eventId).select('id'))
      if (!gone?.length)
        throw new Error('Buchung gelöscht, der Termin im Kalender aber nicht. Bitte dort löschen.')
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['field-bookings'] })
      void qc.invalidateQueries({ queryKey: ['events'] })
      void qc.invalidateQueries({ queryKey: ['event'] })
      void qc.invalidateQueries({ queryKey: ['today-events'] })
      void qc.invalidateQueries({ queryKey: ['matrix'] })
      void qc.invalidateQueries({ queryKey: ['team-stats'] })
    },
  })
}

/** Datenbankfehler in verständliche Sätze übersetzen (Trigger-Meldungen sind schon deutsch). */
export function bookingError(message: string | undefined) {
  if (!message) return undefined
  if (/row-level security/i.test(message))
    return 'Dafür fehlen die Rechte (nur eigene Mannschaft bzw. Admin).'
  return message
}

/** Ist die Woche von `date` zur Buchung durch Trainer freigegeben? */
export async function isWeekOpen(date: string) {
  const monday = addDays(date, 1 - weekdayOf(date))
  const rows = check(
    await supabase.from('field_open_weeks').select('week_start').eq('week_start', monday),
  )
  return (rows ?? []).length > 0
}

/** Feste Buchungen (ohne Feldwünsche) – für Raster-Logik, Planung und Ausdruck. */
export const confirmedOnly = <T extends { is_request: boolean }>(rows: T[]) =>
  rows.filter((b) => !b.is_request)

/** Trainernamen einer Buchung, z. B. „Toni Testtrainer, Tina Testtrainerin“. */
export function trainerNames(b: BookingRow) {
  return (b.teams?.team_trainers ?? [])
    .map((t) => t.profiles?.full_name)
    .filter((n): n is string => !!n)
    .join(', ')
}

/** Offene Feldwünsche ab heute (für die Feldanfragen des Admins). */
export function useFieldRequests(fromDate: string) {
  return useQuery({
    queryKey: ['field-bookings', 'requests', fromDate],
    // „Benachrichtigung“ des Admins: regelmäßig nachsehen
    refetchInterval: 60_000,
    queryFn: async () =>
      (check(
        await supabase
          .from('field_bookings')
          .select(BOOKING_COLS)
          .eq('is_request', true)
          .gte('date', fromDate)
          .order('date')
          .order('start_time'),
      ) ?? []) as BookingRow[],
  })
}

/**
 * Feldwunsch bestätigen (nur Admin; die Datenbank prüft die Belegung). Mehrere IDs = ganzes Feld:
 * beide Hälften oder keine.
 */
export function useConfirmRequest() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const rows = check(
        await supabase
          .from('field_bookings')
          .update({ is_request: false })
          .in('id', ids)
          .select('id'),
      )
      if (!rows?.length) throw new Error('Wunsch konnte nicht bestätigt werden.')
    },
    onSettled: invalidate,
  })
}

/** Feldwunsch ablehnen bzw. zurückziehen: nur die Buchung, der Termin bleibt. */
export function useDeleteRequest() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const rows = check(
        await supabase
          .from('field_bookings')
          .delete()
          .in('id', ids)
          .eq('is_request', true)
          .select('id'),
      )
      if (!rows?.length) throw new Error('Wunsch konnte nicht entfernt werden.')
    },
    onSettled: invalidate,
  })
}

/**
 * Platz eines bestehenden Termins ändern (`null` = Platz entfernen). Die Datenbank ersetzt die
 * Buchungen des Termins; Trainer bekommen in nicht freigegebenen Wochen einen Wunsch.
 * `wholeField`: bei einer Platzhälfte auch die andere Hälfte.
 */
export function useChangeEventField() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      eventId,
      fieldId,
      wholeField = false,
    }: {
      eventId: string
      fieldId: string | null
      wholeField?: boolean
    }) => {
      const res = await supabase.rpc('change_event_field', {
        p_event_id: eventId,
        p_field_id: fieldId as string,
        p_whole_field: wholeField,
      })
      if (res.error) throw new Error(res.error.message)
    },
    onSettled: () => {
      for (const key of ['field-bookings', 'events', 'event', 'today-events'])
        void qc.invalidateQueries({ queryKey: [key] })
    },
  })
}
