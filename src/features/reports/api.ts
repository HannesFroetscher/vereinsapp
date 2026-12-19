import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { addDays, toUtcIso } from '../../lib/zonedTime'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export interface ReportValues {
  goals_for: number | null
  goals_against: number | null
  report: string | null
}

/** Ergebnis und Spielbericht eines Spiel-Termins speichern (Trainer der Mannschaft). */
export function useSaveReport(eventId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: ReportValues) => {
      const res = check(await supabase.from('events').update(v).eq('id', eventId).select('id'))
      if (!res?.length) throw new Error('Bericht konnte nicht gespeichert werden.')
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['event', eventId] })
      void qc.invalidateQueries({ queryKey: ['week-games'] })
    },
  })
}

export interface WeekGame {
  id: string
  type: 'meisterschaft' | 'freundschaftsspiel' | 'turnier'
  starts_at: string
  opponent: string | null
  is_home: boolean | null
  location: string | null
  goals_for: number | null
  goals_against: number | null
  report: string | null
  teams: { name: string; sort_order: number } | null
}

/** Alle Spiele (MS, FS, Turnier) der Woche ab Montag `monday` (Rom-Zeit). */
export function useWeekGames(monday: string) {
  return useQuery({
    queryKey: ['week-games', monday],
    queryFn: async () =>
      (check(
        await supabase
          .from('events')
          .select(
            'id, type, starts_at, opponent, is_home, location, goals_for, goals_against, report, teams(name, sort_order)',
          )
          .in('type', ['meisterschaft', 'freundschaftsspiel', 'turnier'])
          .gte('starts_at', toUtcIso(monday, '00:00'))
          .lt('starts_at', toUtcIso(addDays(monday, 7), '00:00'))
          .order('starts_at'),
      ) ?? []) as WeekGame[],
  })
}

/** Gespeicherte KI-Zusammenfassung der Woche (falls vorhanden). */
export function useWeekSummary(monday: string) {
  return useQuery({
    queryKey: ['week-summary', monday],
    queryFn: async () =>
      check(
        await supabase
          .from('game_report_summaries')
          .select('summary, model, created_at')
          .eq('week_start', monday)
          .maybeSingle(),
      ),
  })
}
