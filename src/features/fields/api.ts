import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { TablesInsert } from '../../lib/database.types'
import type { Booking, Window } from './grid'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export interface BookingTeam {
  name: string
  color: string | null
  field_need: string
}
export type BookingRow = Booking & { teams: BookingTeam | null }

export const fieldKeys = {
  fields: ['fields'] as const,
  bookings: (from: string, to: string) => ['field-bookings', from, to] as const,
  windows: (from: string, to: string) => ['field-windows', from, to] as const,
}

/** Anlagen mit ihren Plätzen, sortiert wie im Excel. */
export function useVenues() {
  return useQuery({
    queryKey: fieldKeys.fields,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const venues = check(await supabase.from('venues').select('*').order('sort_order')) ?? []
      const fields = check(await supabase.from('fields').select('*').order('sort_order')) ?? []
      return venues.map((v) => ({ ...v, fields: fields.filter((f) => f.venue_id === v.id) }))
    },
  })
}

const BOOKING_COLS =
  'id, field_id, date, start_time, end_time, team_id, kind, cabin, with_buffer, note, event_id, teams(name, color, field_need)'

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

export function useWindows(from: string, to: string) {
  return useQuery({
    queryKey: fieldKeys.windows(from, to),
    queryFn: async () =>
      (check(
        await supabase
          .from('field_windows')
          .select('id, field_id, date, start_time, end_time')
          .gte('date', from)
          .lte('date', to),
      ) ?? []) as Window[],
  })
}

function useInvalidate() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['field-bookings'] })
    void qc.invalidateQueries({ queryKey: ['field-windows'] })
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

export function useUpdateBooking() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async ({ id, ...values }: Partial<Booking> & { id: string }) => {
      const res = check(
        await supabase.from('field_bookings').update(values).eq('id', id).select('id'),
      )
      if (!res?.length) throw new Error('Buchung konnte nicht geändert werden.')
    },
    onSettled: invalidate,
  })
}

export function useDeleteBooking() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = check(await supabase.from('field_bookings').delete().eq('id', id).select('id'))
      if (!res?.length) throw new Error('Buchung konnte nicht gelöscht werden.')
    },
    onSettled: invalidate,
  })
}

export function useSaveWindows() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (rows: TablesInsert<'field_windows'>[]) => {
      check(await supabase.from('field_windows').insert(rows))
    },
    onSettled: invalidate,
  })
}

export function useDeleteWindow() {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: async (id: string) => {
      check(await supabase.from('field_windows').delete().eq('id', id))
    },
    onSettled: invalidate,
  })
}

/** Datenbankfehler in verständliche Sätze übersetzen (Trigger-Meldungen sind schon deutsch). */
export function bookingError(message: string | undefined) {
  if (!message) return undefined
  if (/row-level security/i.test(message))
    return 'Dafür fehlen die Rechte (nur eigene Mannschaft bzw. Admin).'
  return message
}
