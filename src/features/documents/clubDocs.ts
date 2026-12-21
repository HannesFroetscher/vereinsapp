import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import { safeFileName } from '../training/api'

/** „Wichtige Dokumente“: Admins laden hoch, alle lesen (Tabelle club_documents, Bucket dokumente). */
const BUCKET = 'dokumente'
const KEY = ['club-documents'] as const
export type ClubDocument = Tables<'club_documents'> & { url: string | null }

export const CLUB_DOC_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]
export const CLUB_DOC_ACCEPT = CLUB_DOC_TYPES.join(',')
const MAX_BYTES = 50 * 1024 * 1024

export function clubDocProblem(file: File): string | null {
  if (file.size > MAX_BYTES) return 'Die Datei ist größer als 50 MB.'
  if (file.type && !CLUB_DOC_TYPES.includes(file.type))
    return 'Erlaubt sind PDF, Bilder (PNG, JPG, GIF, WebP), Word (.docx) und Excel (.xlsx).'
  return null
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

/** Alle Dokumente, alphabetisch nach Titel, mit 1 Stunde gültigem Link. */
export function useClubDocuments() {
  return useQuery({
    queryKey: KEY,
    staleTime: 30 * 60_000,
    queryFn: async (): Promise<ClubDocument[]> => {
      const rows =
        check(
          await supabase.from('club_documents').select('*').order('title', { ascending: true }),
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

/** Dokument mit Datei anlegen; scheitert der Upload, wird der Eintrag wieder gelöscht. */
export function useAddClubDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { title: string; file: File }) => {
      const problem = clubDocProblem(v.file)
      if (problem) throw new Error(problem)
      const id = check(
        await supabase.from('club_documents').insert({ title: v.title }).select('id').single(),
      )!.id
      const path = `wichtig/${id}/${Date.now()}_${safeFileName(v.file.name)}`
      const up = await supabase.storage
        .from(BUCKET)
        .upload(path, v.file, { contentType: v.file.type || undefined })
      if (up.error) {
        await supabase.from('club_documents').delete().eq('id', id)
        throw new Error(up.error.message)
      }
      check(
        await supabase
          .from('club_documents')
          .update({ file_path: path, file_type: v.file.type || null })
          .eq('id', id),
      )
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteClubDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (doc: ClubDocument) => {
      if (doc.file_path) {
        const res = await supabase.storage.from(BUCKET).remove([doc.file_path])
        if (res.error) throw new Error(res.error.message)
      }
      const res = check(
        await supabase.from('club_documents').delete().eq('id', doc.id).select('id'),
      )
      if (!res?.length) throw new Error('Dokument konnte nicht gelöscht werden.')
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: KEY }),
  })
}
