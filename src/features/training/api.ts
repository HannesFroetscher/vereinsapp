import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { UNIT_FILE_ACCEPT, UNIT_FILE_MAX_BYTES, type TrainingCategoryKey } from './categories'

const BUCKET = 'dokumente'
export type TrainingUnit = Tables<'training_units'> & { url: string | null }

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

/** Anzahl der Übungen je Kategorie (für die Übersicht). */
export function useUnitCounts() {
  return useQuery({
    queryKey: ['training-units', 'counts'],
    queryFn: async () => {
      const rows = check(await supabase.from('training_units').select('category')) ?? []
      const counts: Record<string, number> = {}
      for (const r of rows) counts[r.category] = (counts[r.category] ?? 0) + 1
      return counts
    },
  })
}

/** Übungen einer Kategorie, neueste zuerst, mit 1 Stunde gültigem Link zur Datei. */
export function useUnits(category: TrainingCategoryKey | undefined) {
  return useQuery({
    queryKey: ['training-units', category],
    enabled: !!category,
    staleTime: 30 * 60_000,
    queryFn: async (): Promise<TrainingUnit[]> => {
      const rows =
        check(
          await supabase
            .from('training_units')
            .select('*')
            .eq('category', category!)
            .order('created_at', { ascending: false }),
        ) ?? []
      const paths = rows.map((r) => r.file_path).filter((p): p is string => !!p)
      const urls = new Map<string, string>()
      if (paths.length) {
        const signed = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600)
        if (signed.error) throw new Error(signed.error.message)
        for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl)
      }
      return rows.map((r) => ({ ...r, url: r.file_path ? (urls.get(r.file_path) ?? null) : null }))
    },
  })
}

/** Dateiname für den Speicher: nur einfache Zeichen, Endung bleibt. */
export function safeFileName(name: string) {
  const cleaned = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return (cleaned || 'datei').slice(-100)
}

export function fileProblem(file: File): string | null {
  if (file.size > UNIT_FILE_MAX_BYTES) return 'Die Datei ist größer als 50 MB.'
  if (file.type && !UNIT_FILE_ACCEPT.split(',').includes(file.type))
    return 'Erlaubt sind PDF, Bilder (PNG, JPG, GIF, WebP) und Videos (MP4, WebM).'
  return null
}

/** Inhalt einer Übung (ohne Datei). */
export interface UnitFields {
  title: string
  principles: string | null
  players: string | null
  material: string | null
  procedure: string | null
  coaching: string | null
}

/**
 * Übung anlegen oder ändern, optional mit (neuer) Datei. Neu: scheitert der Upload, wird die
 * Übung wieder gelöscht. Ändern mit neuer Datei: alte Datei wird danach entfernt.
 */
export function useSaveUnit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: {
      existing?: TrainingUnit
      category: TrainingCategoryKey
      fields: UnitFields
      file: File | null
    }) => {
      if (v.file) {
        const problem = fileProblem(v.file)
        if (problem) throw new Error(problem)
      }
      let id = v.existing?.id
      if (id) {
        check(await supabase.from('training_units').update(v.fields).eq('id', id))
      } else {
        id = check(
          await supabase
            .from('training_units')
            .insert({ category: v.category, ...v.fields })
            .select('id')
            .single(),
        )!.id
      }
      if (!v.file) return
      const path = `training/${id}/${Date.now()}_${safeFileName(v.file.name)}`
      const up = await supabase.storage
        .from(BUCKET)
        .upload(path, v.file, { contentType: v.file.type || undefined })
      if (up.error) {
        if (!v.existing) await supabase.from('training_units').delete().eq('id', id)
        throw new Error(up.error.message)
      }
      check(
        await supabase
          .from('training_units')
          .update({ file_path: path, file_type: v.file.type || null })
          .eq('id', id),
      )
      if (v.existing?.file_path) await supabase.storage.from(BUCKET).remove([v.existing.file_path])
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['training-units'] }),
  })
}

export function useDeleteUnit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (unit: TrainingUnit) => {
      if (unit.file_path) {
        const res = await supabase.storage.from(BUCKET).remove([unit.file_path])
        if (res.error) throw new Error(res.error.message)
      }
      const res = check(
        await supabase.from('training_units').delete().eq('id', unit.id).select('id'),
      )
      if (!res?.length) throw new Error('Übung konnte nicht gelöscht werden.')
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['training-units'] }),
  })
}
