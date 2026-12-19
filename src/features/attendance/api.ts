import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Database } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { applyTimeChange } from './seriesEdit'

type Tables = Database['public']['Tables']
export type EventRow = Tables['events']['Row']
export type EventInsert = Tables['events']['Insert']
export type EventValues = Pick<
  EventRow,
  'type' | 'starts_at' | 'ends_at' | 'location' | 'opponent' | 'is_home' | 'note'
>
export type AttendanceRow = Tables['attendance']['Row']
export type Scope = 'single' | 'following'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

/** Termine einer Mannschaft im Zeitraum [fromIso, toIso), aufsteigend. */
export function useEvents(teamId: string | undefined, fromIso: string, toIso: string) {
  return useQuery({
    queryKey: ['events', teamId, fromIso, toIso],
    enabled: !!teamId,
    queryFn: async () =>
      check(
        await supabase
          .from('events')
          .select('*')
          .eq('team_id', teamId!)
          .gte('starts_at', fromIso)
          .lt('starts_at', toIso)
          .order('starts_at'),
      ) ?? [],
  })
}

export function useEvent(eventId: string | undefined) {
  return useQuery({
    queryKey: ['event', eventId],
    enabled: !!eventId,
    queryFn: async () =>
      check(await supabase.from('events').select('*').eq('id', eventId!).maybeSingle()),
  })
}

function useInvalidateEvents() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['events'] })
    void qc.invalidateQueries({ queryKey: ['event'] })
    void qc.invalidateQueries({ queryKey: ['today-events'] })
    void qc.invalidateQueries({ queryKey: ['team-stats'] })
    void qc.invalidateQueries({ queryKey: ['matrix'] })
  }
}

/** Legt einen oder mehrere Termine an (Serie: gleiche series_id). */
export function useCreateEvents() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: async (rows: EventInsert[]) => {
      check(await supabase.from('events').insert(rows))
    },
    onSuccess: invalidate,
  })
}

/**
 * Ändert einen Termin oder – bei Serienterminen mit scope 'following' – diesen und alle
 * folgenden derselben Serie. Bei 'following' bleibt das Datum jedes Termins erhalten;
 * Uhrzeit, Art, Ort, Gegner, Heim/Auswärts und Notiz werden übernommen.
 */
export function useUpdateEvent() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: async (args: {
      event: EventRow
      values: EventValues
      scope: Scope
      startTime: string
      endTime: string
    }) => {
      const { event, values, scope } = args
      if (scope === 'single' || !event.series_id) {
        check(await supabase.from('events').update(values).eq('id', event.id))
        return
      }
      const following =
        check(
          await supabase
            .from('events')
            .select('*')
            .eq('series_id', event.series_id)
            .gte('starts_at', event.starts_at)
            .order('starts_at'),
        ) ?? []
      const times = new Map(
        applyTimeChange(following, args.startTime, args.endTime).map((t) => [t.id, t]),
      )
      const rows = following.map((e) => ({
        ...e,
        type: values.type,
        location: values.location,
        opponent: values.opponent,
        is_home: values.is_home,
        note: values.note,
        starts_at: times.get(e.id)!.starts_at,
        ends_at: times.get(e.id)!.ends_at,
      }))
      check(await supabase.from('events').upsert(rows, { onConflict: 'id' }))
    },
    onSuccess: invalidate,
  })
}

/** Löscht einen Termin oder diesen und alle folgenden der Serie (Anwesenheit kaskadiert). */
export function useDeleteEvent() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: async ({ event, scope }: { event: EventRow; scope: Scope }) => {
      if (scope === 'single' || !event.series_id) {
        check(await supabase.from('events').delete().eq('id', event.id))
      } else {
        check(
          await supabase
            .from('events')
            .delete()
            .eq('series_id', event.series_id)
            .gte('starts_at', event.starts_at),
        )
      }
    },
    onSuccess: invalidate,
  })
}
