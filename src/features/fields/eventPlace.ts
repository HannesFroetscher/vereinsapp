import { bookingsForEvent, type Booking } from './grid'

export type PlaceEvent = {
  id: string
  team_id: string
  starts_at: string
  ends_at: string | null
  location: string | null
}

type VenueLite = { name: string; fields: { id: string; name: string }[] }

/** Platz eines Termins: gebuchte Felder („Moos · Kunstrasen“), sonst der eingetragene Ort. */
export function eventPlace(e: PlaceEvent, bookings: Booking[], venues: VenueLite[]): string | null {
  const labelOf = (fieldId: string) => {
    for (const v of venues) {
      const f = v.fields.find((x) => x.id === fieldId)
      if (f) return `${v.name} · ${f.name}`
    }
    return null
  }
  const labels = [
    ...new Set(
      bookingsForEvent(e, bookings)
        .map((b) => {
          const l = labelOf(b.field_id)
          return l && b.is_request ? `${l} (Wunsch)` : l
        })
        .filter((l): l is string => !!l),
    ),
  ]
  if (labels.length) return labels.join(' + ')
  return e.location?.trim() || null
}
