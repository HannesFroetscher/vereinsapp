import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Database } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'

type Tables = Database['public']['Tables']
export type Season = Tables['seasons']['Row']
export type Team = Tables['teams']['Row']
export type Profile = Tables['profiles']['Row']
export type AppRole = Database['public']['Enums']['app_role']
export type ProfileWithTeams = Profile & { team_ids: string[] }

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export const adminKeys = {
  seasons: ['seasons'] as const,
  teams: (seasonId: string) => ['teams', seasonId] as const,
  trainers: ['admin', 'trainers'] as const,
}

// ---------- Saisonen ----------
export function useSeasons() {
  return useQuery({
    queryKey: adminKeys.seasons,
    queryFn: async () =>
      check(await supabase.from('seasons').select('*').order('starts_on', { ascending: false })),
  })
}

export function useSaveSeason() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (s: { id?: string; name: string; starts_on: string; ends_on: string }) => {
      if (s.id) {
        check(await supabase.from('seasons').update(s).eq('id', s.id))
      } else {
        check(await supabase.from('seasons').insert(s))
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.seasons }),
  })
}

export function useSetCurrentSeason() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      // Atomar in einer DB-Funktion (siehe Migration set_current_season).
      check(await supabase.rpc('set_current_season', { p_season_id: id }))
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

// ---------- Mannschaften ----------
export function useTeamsOfSeason(seasonId: string | undefined) {
  return useQuery({
    queryKey: adminKeys.teams(seasonId ?? ''),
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
}

export function useSaveTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (t: {
      id?: string
      season_id: string
      name: string
      sort_order: number
      color?: string | null
      field_need?: string
    }) => {
      if (t.id) {
        check(
          await supabase
            .from('teams')
            .update({
              name: t.name,
              sort_order: t.sort_order,
              ...(t.color !== undefined && { color: t.color }),
              ...(t.field_need && { field_need: t.field_need }),
            })
            .eq('id', t.id),
        )
      } else {
        check(await supabase.from('teams').insert(t))
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['teams'] }),
  })
}

export function useDeleteTeam() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      check(await supabase.from('teams').delete().eq('id', id))
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

// ---------- Trainer ----------
export function useTrainers() {
  return useQuery({
    queryKey: adminKeys.trainers,
    queryFn: async (): Promise<ProfileWithTeams[]> => {
      const rows = check(
        await supabase.from('profiles').select('*, team_trainers(team_id)').order('full_name'),
      )
      return (rows ?? []).map(({ team_trainers, ...p }) => ({
        ...p,
        team_ids: (team_trainers ?? []).map((t) => t.team_id),
      }))
    },
  })
}

type ManageBody =
  | {
      action: 'create'
      username: string
      password: string
      full_name: string
      role: AppRole
      team_ids: string[]
    }
  | { action: 'update'; user_id: string; username?: string; password?: string }
  | { action: 'delete'; user_id: string }

/** Konten anlegen, Benutzername/Passwort ändern, löschen (Edge Function manage-user, nur Admins). */
export function useManageUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (body: ManageBody) => {
      const { data, error } = await supabase.functions.invoke<{ user_id?: string; error?: string }>(
        'manage-user',
        { body },
      )
      if (error) {
        // Fehlermeldung der Function aus der Antwort lesen, falls vorhanden.
        const ctx = (error as { context?: Response }).context
        const res = ctx ? await ctx.json().catch(() => null) : null
        throw new Error(res?.error ?? 'Aktion fehlgeschlagen.')
      }
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  })
}

/** Setzt die Mannschaften eines Trainers für die angegebenen Mannschaften (andere Saisonen bleiben). */
export function useSetTrainerTeams() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { profileId: string; teamIds: string[]; scopeTeamIds: string[] }) => {
      const remove = v.scopeTeamIds.filter((id) => !v.teamIds.includes(id))
      if (remove.length > 0) {
        check(
          await supabase
            .from('team_trainers')
            .delete()
            .eq('profile_id', v.profileId)
            .in('team_id', remove),
        )
      }
      if (v.teamIds.length > 0) {
        check(
          await supabase.from('team_trainers').upsert(
            v.teamIds.map((team_id) => ({ team_id, profile_id: v.profileId })),
            { ignoreDuplicates: true },
          ),
        )
      }
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

export function useSetRole() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { profileId: string; role: AppRole }) => {
      check(await supabase.from('profiles').update({ role: v.role }).eq('id', v.profileId))
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: adminKeys.trainers }),
  })
}
