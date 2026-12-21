import { useBookings, useVenues } from './api'
import { eventPlace, type PlaceEvent } from './eventPlace'

/**
 * Liefert für Termine im Datumsbereich [fromDate, toDate] (YYYY-MM-DD) den Platz (siehe
 * `eventPlace`). Nutzt dieselbe Zuordnung wie die Termin-Ansicht (verknüpfte Buchung oder
 * Buchung der Mannschaft zur selben Zeit).
 */
export function useEventPlace(fromDate: string, toDate: string) {
  const bookings = useBookings(fromDate, toDate)
  const venues = useVenues()
  return (e: PlaceEvent) => eventPlace(e, bookings.data ?? [], venues.data ?? [])
}
