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
