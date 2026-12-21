import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesInsert } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'

export type ClubEvent = Tables<'club_events'>
export type ClubEventKind = ClubEvent['kind']

export const clubKindLabel: Record<ClubEventKind, string> = {
  sitzung: 'Sitzung',
  fortbildung: 'Fortbildung',
  veranstaltung: 'Veranstaltung',
  sonstiges: 'Sonstiges',
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

/** Vereinstermine im Zeitraum [fromIso, toIso); `onlyImportant` für die Startseite. */
export function useClubEvents(fromIso: string, toIso: string, onlyImportant = false) {
  return useQuery({
    queryKey: ['club-events', fromIso, toIso, onlyImportant],
    queryFn: async () => {
      let q = supabase
        .from('club_events')
        .select('*')
        .gte('starts_at', fromIso)
        .lt('starts_at', toIso)
        .order('starts_at')
      if (onlyImportant) q = q.eq('important', true)
      return check(await q) ?? []
    },
  })
}

export function useSaveClubEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...row }: TablesInsert<'club_events'>) => {
      if (id) {
        const res = check(await supabase.from('club_events').update(row).eq('id', id).select('id'))
        if (!res?.length) throw new Error('Termin konnte nicht geändert werden.')
      } else check(await supabase.from('club_events').insert(row))
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['club-events'] }),
  })
}

export function useDeleteClubEvent() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const res = check(await supabase.from('club_events').delete().eq('id', id).select('id'))
      if (!res?.length) throw new Error('Termin konnte nicht gelöscht werden.')
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['club-events'] }),
  })
}

export type RsvpStatus = 'zusage' | 'absage'
export interface ClubResponse {
  user_id: string
  status: RsvpStatus
  name: string
}

/** Zu- und Absagen zu einem Vereinstermin, mit Namen. */
export function useClubResponses(eventId: string) {
  return useQuery({
    queryKey: ['club-responses', eventId],
    queryFn: async (): Promise<ClubResponse[]> => {
      const rows =
        check(
          await supabase
            .from('club_event_responses')
            .select('user_id, status')
            .eq('event_id', eventId),
        ) ?? []
      if (!rows.length) return []
      const profiles =
        check(
          await supabase
            .from('profiles')
            .select('id, full_name')
            .in(
              'id',
              rows.map((r) => r.user_id),
            ),
        ) ?? []
      const names = new Map(profiles.map((p) => [p.id, p.full_name || 'Ohne Namen']))
      return rows
        .map((r) => ({
          user_id: r.user_id,
          status: r.status as RsvpStatus,
          name: names.get(r.user_id) ?? 'Ohne Namen',
        }))
        .sort((a, b) => a.name.localeCompare(b.name, 'de'))
    },
  })
}

/** Eigene Rückmeldung setzen; `null` nimmt sie zurück. */
export function useSetClubResponse(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: RsvpStatus | null }) => {
      if (status === null) {
        check(
          await supabase
            .from('club_event_responses')
            .delete()
            .eq('event_id', eventId)
            .eq('user_id', userId),
        )
        return
      }
      check(
        await supabase.from('club_event_responses').upsert({
          event_id: eventId,
          user_id: userId,
          status,
          updated_at: new Date().toISOString(),
        }),
      )
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['club-responses', eventId] }),
  })
}

export interface ClubResponseChange {
  id: number
  name: string
  old_status: RsvpStatus | null
  new_status: RsvpStatus | null
  changed_at: string
}

/** Verlauf der Zu-/Absagen (nur Admins dürfen ihn lesen). */
export function useClubResponseLog(eventId: string, enabled: boolean) {
  return useQuery({
    queryKey: ['club-responses', eventId, 'log'],
    enabled,
    queryFn: async (): Promise<ClubResponseChange[]> => {
      const rows =
        check(
          await supabase
            .from('club_event_response_log')
            .select('id, user_id, old_status, new_status, changed_at')
            .eq('event_id', eventId)
            .order('changed_at', { ascending: false }),
        ) ?? []
      if (!rows.length) return []
      const profiles =
        check(
          await supabase
            .from('profiles')
            .select('id, full_name')
            .in('id', [...new Set(rows.map((r) => r.user_id))]),
        ) ?? []
      const names = new Map(profiles.map((p) => [p.id, p.full_name || 'Ohne Namen']))
      return rows.map((r) => ({
        id: r.id,
        name: names.get(r.user_id) ?? 'Ohne Namen',
        old_status: r.old_status as RsvpStatus | null,
        new_status: r.new_status as RsvpStatus | null,
        changed_at: r.changed_at,
      }))
    },
  })
}
