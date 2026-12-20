import { Link } from 'react-router'
import { toZoned } from '../../lib/zonedTime'
import { useBuses, useEventBusTrips } from './api'

/** Bereich „Bus“ in der Termin-Ansicht eines Auswärtsspiels. */
export function EventBusInfo({ event }: { event: { id: string; starts_at: string } }) {
  const trips = useEventBusTrips(event.id)
  const buses = useBuses()
  if (trips.isLoading || buses.isLoading) return null
  if (trips.error)
    return <p className="mt-2 text-sm text-red-700">Busplanung konnte nicht geladen werden.</p>
  const monday = toZoned(event.starts_at).date
  return (
    <div className="mt-2 rounded-lg bg-white p-3 text-sm ring-1 ring-slate-200">
      <span className="font-semibold">Bus: </span>
      {!trips.data?.length ? (
        <span className="text-slate-600">Noch kein Bus eingeplant</span>
      ) : (
        trips.data.map((t, i) => (
          <span key={t.id}>
            {i > 0 && ' · '}
            {buses.data?.find((b) => b.id === t.bus_id)?.name ?? 'Bus'}, Abfahrt{' '}
            {toZoned(t.depart_at).time}
            {t.note ? ` (${t.note})` : ''}
          </span>
        ))
      )}{' '}
      <Link to={`/busse?woche=${monday}`} className="text-primary underline">
        Busplanung
      </Link>
    </div>
  )
}
