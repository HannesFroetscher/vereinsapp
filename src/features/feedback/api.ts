import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'

/** Feedback an den Verein: Trainer sehen ihr eigenes, Admins alles (RLS). */
export type Feedback = Tables<'feedback'> & { author: string | null }
const KEY = ['feedback'] as const

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export function useFeedback() {
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Feedback[]> => {
      const rows =
        check(
          await supabase.from('feedback').select('*').order('created_at', { ascending: false }),
        ) ?? []
      const ids = [...new Set(rows.map((r) => r.user_id).filter((id): id is string => !!id))]
      const names = new Map<string, string>()
      if (ids.length) {
        const profiles =
          check(await supabase.from('profiles').select('id, full_name').in('id', ids)) ?? []
        for (const p of profiles) names.set(p.id, p.full_name)
      }
      return rows.map((r) => ({ ...r, author: r.user_id ? (names.get(r.user_id) ?? null) : null }))
    },
  })
}

export function useSendFeedback() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { message: string; userId: string | null }) => {
      check(await supabase.from('feedback').insert({ message: v.message, user_id: v.userId }))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useSetFeedbackDone() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: string; done: boolean }) => {
      const rows = check(
        await supabase.from('feedback').update({ done: v.done }).eq('id', v.id).select('id'),
      )
      if (!rows?.length) throw new Error('Konnte nicht gespeichert werden.')
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** Feedback endgültig löschen (nur Admin, RLS). */
export function useDeleteFeedback() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const rows = check(await supabase.from('feedback').delete().eq('id', id).select('id'))
      if (!rows?.length) throw new Error('Konnte nicht gelöscht werden.')
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}
