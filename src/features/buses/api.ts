import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TablesInsert, TablesUpdate } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { toUtcIso } from '../../lib/zonedTime'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export function useBuses() {
  return useQuery({
    queryKey: ['buses'],
    staleTime: 10 * 60_000,
    queryFn: async () =>
      check(await supabase.from('buses').select('*').order('sort_order').order('name')) ?? [],
  })
}

export function useUpdateBus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...values }: TablesUpdate<'buses'> & { id: string }) => {
      check(await supabase.from('buses').update(values).eq('id', id))
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['buses'] }),
  })
}

const TRIP_COLS =
  'id, bus_id, event_id, club_event_id, depart_at, return_at, note, club_events(title), events(type, opponent, location, teams(name))'

/** Busfahrten, die im Zeitraum [fromIso, toIso) abfahren. */
export function useBusTrips(fromIso: string, toIso: string) {
  return useQuery({
    queryKey: ['bus-trips', fromIso, toIso],
    queryFn: async () =>
      check(
        await supabase
          .from('bus_trips')
          .select(TRIP_COLS)
          .gte('depart_at', fromIso)
          .lt('depart_at', toIso)
          .order('depart_at'),
      ) ?? [],
  })
}
export type BusTrip = NonNullable<ReturnType<typeof useBusTrips>['data']>[number]

/** Busfahrten eines Mannschaftstermins bzw. (club = true) eines Vereinstermins. */
export function useEventBusTrips(eventId: string | undefined, club = false) {
  return useQuery({
    queryKey: ['bus-trips', club ? 'club' : 'event', eventId],
    enabled: !!eventId,
    queryFn: async () =>
      check(
        await supabase
          .from('bus_trips')
          .select(TRIP_COLS)
          .eq(club ? 'club_event_id' : 'event_id', eventId!)
          .order('depart_at'),
      ) ?? [],
  })
}

/**
 * Termine aller Mannschaften mit möglicher Busfahrt von `from` bis einschließlich `to`:
 * Auswärtsspiele, Mannschaftstage und sonstige Termine.
 */
export function useAwayGames(from: string, to: string) {
  return useQuery({
    queryKey: ['away-games', from, to],
    queryFn: async () =>
      check(
        await supabase
          .from('events')
          .select('id, team_id, type, starts_at, ends_at, is_home, opponent, location, teams(name)')
          .or(
            'and(is_home.eq.false,type.in.(meisterschaft,freundschaftsspiel,turnier)),type.in.(mannschaftstag,sonstiges)',
          )
          .gte('starts_at', toUtcIso(from, '00:00'))
          .lte('starts_at', toUtcIso(to, '23:59'))
          .order('starts_at'),
      ) ?? [],
  })
}
export type AwayGame = NonNullable<ReturnType<typeof useAwayGames>['data']>[number]

function useInvalidateTrips() {
  const qc = useQueryClient()
  return () => void qc.invalidateQueries({ queryKey: ['bus-trips'] })
}

export function useSaveTrip() {
  const invalidate = useInvalidateTrips()
  return useMutation({
    mutationFn: async ({ id, ...row }: TablesInsert<'bus_trips'>) => {
      if (id) check(await supabase.from('bus_trips').update(row).eq('id', id))
      else check(await supabase.from('bus_trips').insert(row))
    },
    onSettled: invalidate,
  })
}

export function useDeleteTrip() {
  const invalidate = useInvalidateTrips()
  return useMutation({
    mutationFn: async (id: string) => {
      check(await supabase.from('bus_trips').delete().eq('id', id))
    },
    onSettled: invalidate,
  })
}
