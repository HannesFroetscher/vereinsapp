import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesInsert } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'

/** Profil und Trainerdaten (Kontakt, Lizenzen, Historie). Lesen/Schreiben: die Person selbst und Admins (RLS). */
export type TrainerDetails = Tables<'trainer_details'>
export type TrainerLicense = Tables<'trainer_licenses'>
export type TrainerStation = Tables<'trainer_history'>

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

const keys = {
  profile: (id: string) => ['profile', id] as const,
  details: (id: string) => ['trainer-details', id] as const,
  licenses: (id: string) => ['trainer-licenses', id] as const,
  history: (id: string) => ['trainer-history', id] as const,
}

export function useProfile(id: string | undefined) {
  return useQuery({
    queryKey: keys.profile(id ?? ''),
    enabled: !!id,
    queryFn: async () =>
      check(await supabase.from('profiles').select('*').eq('id', id!).maybeSingle()),
  })
}

export function useSaveFullName() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: string; full_name: string }) => {
      const rows = check(
        await supabase
          .from('profiles')
          .update({ full_name: v.full_name })
          .eq('id', v.id)
          .select('id'),
      )
      if (!rows?.length) throw new Error('Name konnte nicht gespeichert werden.')
    },
    onSuccess: () => qc.invalidateQueries(),
  })
}

export function useTrainerDetails(id: string | undefined) {
  return useQuery({
    queryKey: keys.details(id ?? ''),
    enabled: !!id,
    queryFn: async () =>
      check(await supabase.from('trainer_details').select('*').eq('profile_id', id!).maybeSingle()),
  })
}

export function useSaveTrainerDetails() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: TablesInsert<'trainer_details'>) => {
      check(
        await supabase
          .from('trainer_details')
          .upsert({ ...v, updated_at: new Date().toISOString() }),
      )
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: keys.details(v.profile_id) }),
  })
}

export function useLicenses(id: string | undefined) {
  return useQuery({
    queryKey: keys.licenses(id ?? ''),
    enabled: !!id,
    queryFn: async () =>
      check(
        await supabase
          .from('trainer_licenses')
          .select('*')
          .eq('profile_id', id!)
          .order('issued_on', { ascending: false, nullsFirst: false }),
      ) ?? [],
  })
}

export function useHistory(id: string | undefined) {
  return useQuery({
    queryKey: keys.history(id ?? ''),
    enabled: !!id,
    queryFn: async () =>
      check(
        await supabase
          .from('trainer_history')
          .select('*')
          .eq('profile_id', id!)
          .order('period', { ascending: false }),
      ) ?? [],
  })
}

export function useAddLicense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: TablesInsert<'trainer_licenses'>) => {
      check(await supabase.from('trainer_licenses').insert(v))
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: keys.licenses(v.profile_id) }),
  })
}

export function useAddStation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: TablesInsert<'trainer_history'>) => {
      check(await supabase.from('trainer_history').insert(v))
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: keys.history(v.profile_id) }),
  })
}

export function useDeleteRow(table: 'trainer_licenses' | 'trainer_history') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { id: string; profile_id: string }) => {
      const rows = check(await supabase.from(table).delete().eq('id', v.id).select('id'))
      if (!rows?.length) throw new Error('Eintrag konnte nicht gelöscht werden.')
    },
    onSuccess: (_d, v) =>
      qc.invalidateQueries({
        queryKey: (table === 'trainer_licenses' ? keys.licenses : keys.history)(v.profile_id),
      }),
  })
}
