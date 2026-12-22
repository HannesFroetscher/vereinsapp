import { useQuery } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useCameraReservations } from '../camera/api'

/** Alle Termine (Mannschaft und Verein) mit eingeplantem Bus – für die Symbole in Listen. */
function useEventsWithBus() {
  return useQuery({
    queryKey: ['bus-trips', 'event-ids'],
    queryFn: async () => {
      const res = await supabase.from('bus_trips').select('event_id, club_event_id')
      if (res.error) throw new Error(res.error.message)
      return new Set(res.data.flatMap((t) => [t.event_id, t.club_event_id].filter(Boolean)))
    },
  })
}

/**
 * Kleine Symbole hinter einem Termin in Listen (Start, Präsenzen, Kalender …):
 * 🚌 = Bus eingeplant, 🎥 = Veo-Kamera reserviert.
 */
export function EventIcons({ eventId }: { eventId: string }) {
  const bus = useEventsWithBus()
  const camera = useCameraReservations()
  const hasBus = bus.data?.has(eventId) ?? false
  const hasCamera = camera.data?.has(eventId) ?? false
  if (!hasBus && !hasCamera) return null
  return (
    <span className="ml-1 whitespace-nowrap">
      {hasBus && (
        <span role="img" aria-label="mit Bus" title="Bus eingeplant">
          🚌
        </span>
      )}
      {hasCamera && (
        <span role="img" aria-label="mit Veo-Kamera" title="Veo-Kamera reserviert">
          🎥
        </span>
      )}
    </span>
  )
}
