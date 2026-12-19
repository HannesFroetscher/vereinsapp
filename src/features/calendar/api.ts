import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

/** Termine mehrerer Mannschaften im Zeitraum [fromIso, toIso), mit Mannschaftsnamen. */
export function useCalendarEvents(teamIds: string[], fromIso: string, toIso: string) {
  return useQuery({
    queryKey: ['events', 'calendar', teamIds, fromIso, toIso],
    enabled: teamIds.length > 0,
    queryFn: async () => {
      const res = await supabase
        .from('events')
        .select('*, teams(name)')
        .in('team_id', teamIds)
        .gte('starts_at', fromIso)
        .lt('starts_at', toIso)
        .order('starts_at')
      if (res.error) throw new Error(res.error.message)
      return res.data ?? []
    },
  })
}
