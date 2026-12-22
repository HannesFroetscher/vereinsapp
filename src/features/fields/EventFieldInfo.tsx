import { Link } from 'react-router'
import { toZoned } from '../../lib/zonedTime'
import { useBookings, useVenues } from './api'
import { bookingsForEvent, fromMin, occupied, toMin } from './grid'

/** Bereich „Feld“ in der Termin-Ansicht: zugeteilter Platz mit Kabine oder Hinweis. */
export function EventFieldInfo({
  event,
}: {
  event: { id: string; team_id: string; starts_at: string; ends_at: string | null }
}) {
  const date = toZoned(event.starts_at).date
  const bookings = useBookings(date, date)
  const venues = useVenues()
  if (bookings.isLoading || venues.isLoading) return null
  if (bookings.error || venues.error)
    return <p className="mt-2 text-sm text-red-700">Feldeinteilung konnte nicht geladen werden.</p>

  const all = bookings.data ?? []
  const mine = bookingsForEvent(event, all)
  const fieldLabel = (id: string) => {
    for (const v of venues.data ?? []) {
      const f = v.fields.find((x) => x.id === id)
      if (f) return `${v.name} · ${f.name}`
    }
    return 'Platz'
  }

  return (
    <div className="mt-2 rounded-lg bg-white p-3 text-sm ring-1 ring-slate-200">
      <span className="font-semibold">Feld: </span>
      {mine.length === 0 ? (
        <span className="text-slate-600">Noch kein Feld zugewiesen</span>
      ) : (
        mine.map((b, i) => {
          const others = all.filter(
            (o) =>
              o.id !== b.id &&
              o.field_id === b.field_id &&
              o.team_id !== b.team_id &&
              !o.is_request &&
              occupied(o)[0] < occupied(b)[1] &&
              occupied(o)[1] > occupied(b)[0],
          )
          return (
            <span key={b.id}>
              {i > 0 && ' + '}
              {fieldLabel(b.field_id)} · {fromMin(toMin(b.start_time))}–{fromMin(toMin(b.end_time))}
              {b.cabin ? ` · Kabine ${b.cabin}` : ''}
              {b.is_request ? ' · nur Wunsch, noch nicht bestätigt' : ''}
              {others.length > 0 &&
                ` · geteilt mit ${others.map((o) => o.teams?.name ?? 'Belegung').join(', ')}`}
            </span>
          )
        })
      )}{' '}
      <Link to={`/felder?datum=${date}`} className="text-primary underline">
        Feldplan
      </Link>
    </div>
  )
}
