import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import type { Tables } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { likePattern, periodStart, type Change, type Period } from './activity'

export type Activity = Pick<
  Tables<'activity_log'>,
  'id' | 'at' | 'user_name' | 'area' | 'action' | 'summary'
> & { details: Change[] }

export type ActivityFilter = { userId: string; area: string; period: Period; search: string }
const PAGE = 50

/** Logbuch, neueste zuerst, seitenweise (nur Admins, RLS). */
export function useActivity(filter: ActivityFilter) {
  return useInfiniteQuery({
    queryKey: ['admin', 'activity', filter],
    refetchOnMount: 'always',
    placeholderData: keepPreviousData, // Liste bleibt beim Filtern stehen
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<Activity[]> => {
      let q = supabase
        .from('activity_log')
        .select('id, at, user_name, area, action, summary, details')
        .order('at', { ascending: false })
        .limit(PAGE)
      const from = periodStart(filter.period)
      if (from) q = q.gte('at', from)
      if (filter.userId) q = q.eq('user_id', filter.userId)
      if (filter.area) q = q.eq('area', filter.area)
      if (filter.search.trim()) q = q.ilike('search', likePattern(filter.search))
      if (pageParam) q = q.lt('at', pageParam)
      const { data, error } = await q
      if (error) throw new Error(error.message)
      return data.map((r) => ({ ...r, details: r.details as unknown as Change[] }))
    },
    getNextPageParam: (last) => (last.length < PAGE ? undefined : last[last.length - 1].at),
  })
}
