import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { TablesInsert } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { toUtcIso } from '../../lib/zonedTime'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export const planningKeys = {
  unavailable: (from: string, to: string) => ['field-unavailable', from, to] as const,
  slots: (seasonId: string) => ['training-slots', seasonId] as const,
  games: (from: string, to: string) => ['planning-games', from, to] as const,
}

/** Nicht bespielbare Plätze von `from` bis `to` (je Platz und Tag). */
export function useUnavailable(from: string, to: string) {
  return useQuery({
    queryKey: planningKeys.unavailable(from, to),
    queryFn: async () =>
      check(
        await supabase
          .from('field_unavailable')
          .select('field_id, date, note')
          .gte('date', from)
          .lte('date', to),
      ) ?? [],
  })
}

/** Plätze an Tagen auf bespielbar / nicht bespielbar setzen. */
export function useSetUnavailable() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      items,
      unavailable,
    }: {
      items: { field_id: string; date: string }[]
      unavailable: boolean
    }) => {
      if (!items.length) return
      if (unavailable) {
        check(await supabase.from('field_unavailable').upsert(items, { ignoreDuplicates: true }))
      } else {
        for (const it of items) {
          check(
            await supabase
              .from('field_unavailable')
              .delete()
              .eq('field_id', it.field_id)
              .eq('date', it.date),
          )
        }
      }
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['field-unavailable'] }),
  })
}

/** Reihenfolge (Priorität) der Plätze speichern. */
export function useSetPriorities() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (items: { id: string; priority: number }[]) => {
      for (const it of items) {
        check(await supabase.from('fields').update({ priority: it.priority }).eq('id', it.id))
      }
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['fields'] }),
  })
}

/** Feste Trainingszeiten einer Saison. */
export function useTrainingSlots(seasonId: string | undefined) {
  return useQuery({
    queryKey: planningKeys.slots(seasonId ?? ''),
    enabled: !!seasonId,
    queryFn: async () =>
      check(
        await supabase
          .from('team_training_slots')
          .select('*')
          .eq('season_id', seasonId!)
          .order('weekday')
          .order('start_time'),
      ) ?? [],
  })
}

export function useAddTrainingSlots() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (rows: TablesInsert<'team_training_slots'>[]) => {
      check(await supabase.from('team_training_slots').insert(rows))
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['training-slots'] }),
  })
}

export function useDeleteTrainingSlot() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      check(await supabase.from('team_training_slots').delete().eq('id', id))
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['training-slots'] }),
  })
}

export const GAME_TYPES = ['meisterschaft', 'freundschaftsspiel', 'turnier'] as const

/** Spiele aller Mannschaften von `from` bis einschließlich `to` (YYYY-MM-DD). */
export function useWeekGames(from: string, to: string) {
  return useQuery({
    queryKey: planningKeys.games(from, to),
    queryFn: async () =>
      check(
        await supabase
          .from('events')
          .select(
            'id, team_id, type, starts_at, ends_at, is_home, opponent, location, teams(name, field_need)',
          )
          .in('type', [...GAME_TYPES])
          .gte('starts_at', toUtcIso(from, '00:00'))
          .lte('starts_at', toUtcIso(to, '23:59'))
          .order('starts_at'),
      ) ?? [],
  })
}
export type WeekGame = NonNullable<ReturnType<typeof useWeekGames>['data']>[number]

/**
 * Legt ein Spiel an (falls `event` keine id hat) und bucht bei Heimspielen die Plätze mit
 * Kabinen. Bricht die Buchung ab, wird ein neu angelegter Termin wieder gelöscht.
 */
export function useSaveGame() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      event,
      bookings,
    }: {
      event: TablesInsert<'events'>
      bookings: Omit<TablesInsert<'field_bookings'>, 'event_id'>[]
    }) => {
      let eventId = event.id
      const created = !eventId
      if (!created) {
        // vorhandenes Spiel: als Heimspiel markieren und Ende an die Spieldauer anpassen
        check(
          await supabase
            .from('events')
            .update({ is_home: event.is_home, ends_at: event.ends_at })
            .eq('id', eventId!),
        )
      } else {
        const row = check(await supabase.from('events').insert(event).select('id').single())
        if (!row) throw new Error('Termin konnte nicht angelegt werden.')
        eventId = row.id
      }
      if (bookings.length) {
        const res = await supabase
          .from('field_bookings')
          .insert(bookings.map((b) => ({ ...b, event_id: eventId })))
        if (res.error) {
          if (created) {
            const undo = await supabase.from('events').delete().eq('id', eventId!)
            if (undo.error)
              throw new Error(
                `${res.error.message} (Der Termin wurde angelegt, konnte aber nicht wieder entfernt werden – bitte im Kalender löschen.)`,
              )
          }
          throw new Error(res.error.message)
        }
      }
      return eventId
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['planning-games'] })
      void qc.invalidateQueries({ queryKey: ['field-bookings'] })
      for (const key of ['events', 'event', 'away-games', 'adjacent-events', 'today-events'])
        void qc.invalidateQueries({ queryKey: [key] })
    },
  })
}
