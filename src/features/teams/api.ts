import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Database } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../auth/useAuth'
import { canEditTeam } from './canEditTeam'

type Tables = Database['public']['Tables']
export type Team = Tables['teams']['Row']
export type Player = Tables['players']['Row']
export type PlayerInput = Pick<
  Player,
  'first_name' | 'last_name' | 'birth_date' | 'captain_role' | 'squad_role' | 'home_club'
>
export type PlayerNote = Tables['player_notes']['Row'] & { profiles: { full_name: string } | null }

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export function useCurrentSeason() {
  return useQuery({
    queryKey: ['seasons', 'current'],
    queryFn: async () =>
      check(await supabase.from('seasons').select('*').eq('is_current', true).maybeSingle()),
  })
}

/** Alle Mannschaften der aktuellen Saison, sortiert. */
export function useTeams() {
  const season = useCurrentSeason()
  const seasonId = season.data?.id
  const teams = useQuery({
    queryKey: ['teams', seasonId ?? ''],
    enabled: !!seasonId,
    queryFn: async () =>
      check(
        await supabase
          .from('teams')
          .select('*')
          .eq('season_id', seasonId!)
          .order('sort_order')
          .order('name'),
      ),
  })
  return {
    season: season.data ?? null,
    teams: teams.data ?? [],
    isLoading: season.isLoading || (!!seasonId && teams.isLoading),
    error: season.error ?? teams.error,
  }
}

/** IDs der Mannschaften, denen der angemeldete Nutzer zugeordnet ist. */
export function useMyTeamIds() {
  const { state } = useAuth()
  const userId = state.status === 'signedIn' ? state.session.user.id : null
  return useQuery({
    queryKey: ['my-team-ids', userId],
    enabled: !!userId,
    queryFn: async () =>
      (
        check(await supabase.from('team_trainers').select('team_id').eq('profile_id', userId!)) ??
        []
      ).map((r) => r.team_id),
  })
}

/** Darf der angemeldete Nutzer diese Mannschaft bearbeiten? (nur Oberfläche, RLS sichert ab) */
export function useCanEditTeam(teamId: string | undefined) {
  const { isAdmin } = useAuth()
  const mine = useMyTeamIds()
  return !!teamId && canEditTeam(teamId, mine.data ?? [], isAdmin)
}

export function useTeam(teamId: string | undefined) {
  return useQuery({
    queryKey: ['team', teamId],
    enabled: !!teamId,
    queryFn: async () =>
      check(await supabase.from('teams').select('*').eq('id', teamId!).maybeSingle()),
  })
}

export function usePlayers(teamId: string | undefined) {
  return useQuery({
    queryKey: ['players', teamId],
    enabled: !!teamId,
    queryFn: async () =>
      check(
        await supabase
          .from('players')
          .select('*')
          .eq('team_id', teamId!)
          .order('last_name')
          .order('first_name'),
      ),
  })
}

/** Aktive Spieler je Mannschaft der aktuellen Saison (für die Startseite). */
export function useActivePlayerCounts(teamIds: string[]) {
  return useQuery({
    queryKey: ['player-counts', teamIds],
    enabled: teamIds.length > 0,
    queryFn: async () => {
      const rows = check(
        await supabase
          .from('players')
          .select('team_id')
          .in('team_id', teamIds)
          .eq('is_active', true)
          .eq('squad_role', 'spieler'),
      )
      const counts: Record<string, number> = {}
      for (const r of rows ?? []) counts[r.team_id] = (counts[r.team_id] ?? 0) + 1
      return counts
    },
  })
}

export function useSavePlayer(teamId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (p: PlayerInput & { id?: string; is_active?: boolean }) => {
      const { id, ...values } = p
      if (id) {
        check(await supabase.from('players').update(values).eq('id', id))
      } else {
        check(await supabase.from('players').insert({ ...values, team_id: teamId }))
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['players', teamId] })
      void qc.invalidateQueries({ queryKey: ['player'] })
      void qc.invalidateQueries({ queryKey: ['player-counts'] })
    },
  })
}

/** Löscht eine Person samt Anwesenheit und Notizen (kaskadiert in der Datenbank). */
export function useDeletePlayer(teamId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (playerId: string) => {
      check(await supabase.from('players').delete().eq('id', playerId))
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['players', teamId] })
      void qc.invalidateQueries({ queryKey: ['player-counts'] })
      void qc.invalidateQueries({ queryKey: ['matrix'] })
      void qc.invalidateQueries({ queryKey: ['attendance'] })
    },
  })
}

export function useSeason(seasonId: string | undefined) {
  return useQuery({
    queryKey: ['season', seasonId],
    enabled: !!seasonId,
    queryFn: async () =>
      check(await supabase.from('seasons').select('*').eq('id', seasonId!).maybeSingle()),
  })
}

export function usePlayer(playerId: string | undefined) {
  return useQuery({
    queryKey: ['player', playerId],
    enabled: !!playerId,
    queryFn: async () =>
      check(await supabase.from('players').select('*').eq('id', playerId!).maybeSingle()),
  })
}

/** Anwesenheitswerte eines Spielers in einer Saison (View player_attendance_stats). */
export function usePlayerStats(playerId: string | undefined, seasonId: string | undefined) {
  return useQuery({
    queryKey: ['player-stats', playerId, seasonId],
    enabled: !!playerId && !!seasonId,
    queryFn: async () =>
      check(
        await supabase
          .from('player_attendance_stats')
          .select('*')
          .eq('player_id', playerId!)
          .eq('season_id', seasonId!)
          .maybeSingle(),
      ),
  })
}

/** Notizen zu einem Spieler (nur für Trainer der Mannschaft und Admins lesbar, RLS). */
export function usePlayerNotes(playerId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['player-notes', playerId],
    enabled: !!playerId && enabled,
    queryFn: async () =>
      (check(
        await supabase
          .from('player_notes')
          .select('*, profiles(full_name)')
          .eq('player_id', playerId!)
          .order('created_at', { ascending: false }),
      ) ?? []) as PlayerNote[],
  })
}

export function useSaveNote(playerId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, body }: { id?: string; body: string }) => {
      if (id) check(await supabase.from('player_notes').update({ body }).eq('id', id))
      else check(await supabase.from('player_notes').insert({ player_id: playerId, body }))
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['player-notes', playerId] }),
  })
}

export function useDeleteNote(playerId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      check(await supabase.from('player_notes').delete().eq('id', id))
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['player-notes', playerId] }),
  })
}

/** Farbe der Mannschaft im Feldplan ändern (Trainer der Mannschaft oder Admin, RPC). */
export function useSetTeamColor(teamId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (color: string) => {
      const res = await supabase.rpc('set_team_color', { p_team_id: teamId, p_color: color })
      if (res.error) throw new Error(res.error.message)
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['team', teamId] })
      void qc.invalidateQueries({ queryKey: ['teams'] })
      void qc.invalidateQueries({ queryKey: ['field-bookings'] })
    },
  })
}
