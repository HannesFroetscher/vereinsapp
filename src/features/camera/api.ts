import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'

/** Alle Spiele (IDs), für die die Veo-Kamera reserviert ist. */
export function useCameraReservations() {
  return useQuery({
    queryKey: ['camera'],
    queryFn: async () => {
      const res = await supabase.from('camera_reservations').select('event_id, note')
      if (res.error) throw new Error(res.error.message)
      return new Map((res.data ?? []).map((r) => [r.event_id, r.note]))
    },
  })
}

/** Hat zur Zeit dieses Spiels ein anderes Spiel die Kamera? (Text wie „U13 am 05.01. 15:00“) */
export function useCameraConflict(eventId: string, enabled = true) {
  return useQuery({
    queryKey: ['camera', 'conflict', eventId],
    enabled,
    queryFn: async () => {
      const res = await supabase.rpc('camera_conflict', { p_event_id: eventId })
      if (res.error) throw new Error(res.error.message)
      return (res.data as string | null) ?? null
    },
  })
}

/** Veo-Kamera reservieren oder freigeben. */
export function useSetCamera() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ eventId, on }: { eventId: string; on: boolean }) => {
      const res = on
        ? await supabase.from('camera_reservations').insert({ event_id: eventId })
        : await supabase.from('camera_reservations').delete().eq('event_id', eventId)
      if (res.error) throw new Error(res.error.message)
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['camera'] }),
  })
}
