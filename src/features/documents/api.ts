import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

/** Privater Speicher für Trainer-Dokumente (lesen alle, ändern nur Admins; siehe Migration). */
const BUCKET = 'dokumente'
export const PHILOSOPHY_FILE = 'trainingsphilosophie.pdf'
const key = (name: string) => ['document', name] as const

/** Dokument mit Änderungsdatum und einem 1 Stunde gültigen Link; `null`, wenn noch keines da ist. */
export function useDocument(name: string) {
  return useQuery({
    queryKey: key(name),
    queryFn: async () => {
      const list = await supabase.storage.from(BUCKET).list('', { search: name })
      if (list.error) throw new Error(list.error.message)
      const file = (list.data ?? []).find((f) => f.name === name)
      if (!file) return null
      const signed = await supabase.storage.from(BUCKET).createSignedUrl(name, 3600)
      if (signed.error) throw new Error(signed.error.message)
      return { url: signed.data.signedUrl, updatedAt: file.updated_at ?? file.created_at ?? null }
    },
    staleTime: 30 * 60_000,
  })
}

export function useUploadDocument(name: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      if (file.type && file.type !== 'application/pdf')
        throw new Error('Bitte eine PDF-Datei wählen.')
      if (file.size > 20 * 1024 * 1024) throw new Error('Die Datei ist größer als 20 MB.')
      const res = await supabase.storage
        .from(BUCKET)
        .upload(name, file, { upsert: true, contentType: 'application/pdf', cacheControl: '60' })
      if (res.error) throw new Error(res.error.message)
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: key(name) }),
  })
}

export function useDeleteDocument(name: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const res = await supabase.storage.from(BUCKET).remove([name])
      if (res.error) throw new Error(res.error.message)
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: key(name) }),
  })
}
