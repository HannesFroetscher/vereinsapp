import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import type { Tables } from '../../lib/database.types'

export type Notification = Tables<'notifications'>

const KEY = ['notifications'] as const

/** Ungelesene Mitteilungen des angemeldeten Benutzers (RLS: nur eigene), alle 60 s neu. */
export function useUnreadNotifications() {
  return useQuery({
    queryKey: KEY,
    refetchInterval: 60_000,
    queryFn: async () => {
      const res = await supabase
        .from('notifications')
        .select('*')
        .is('read_at', null)
        .order('created_at', { ascending: false })
        .limit(50)
      if (res.error) throw new Error(res.error.message)
      return res.data ?? []
    },
  })
}

/** Mitteilungen als gelesen markieren (eine oder alle angegebenen). */
export function useMarkRead() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .in('id', ids)
      if (res.error) throw new Error(res.error.message)
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: KEY }),
  })
}
