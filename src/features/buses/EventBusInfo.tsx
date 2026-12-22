import { useState } from 'react'
import { Link } from 'react-router'
import { addDays, toUtcIso, toZoned } from '../../lib/zonedTime'
import { useBuses, useBusTrips, useDeleteTrip, useEventBusTrips, type BusTrip } from './api'
import { TripDialog } from './TripDialog'

/**
 * Bereich „Bus“ in der Termin-Ansicht (Auswärtsspiel, Mannschaftstag, Sonstiges). Trainer der
 * Mannschaft und Admins können hier einen Bus buchen, ändern oder entfernen.
 */
export function EventBusInfo({
  event,
  teamName,
  canBook,
  club = false,
}: {
  /** Vereinstermin statt Mannschaftstermin (teamName ist dann der Titel) */
  club?: boolean
  event: { id: string; starts_at: string; opponent: string | null; location: string | null }
  teamName: string
  canBook: boolean
}) {
  const trips = useEventBusTrips(event.id, club)
  const buses = useBuses()
  const day = toZoned(event.starts_at).date
  const around = useBusTrips(
    toUtcIso(addDays(day, -1), '00:00'),
    toUtcIso(addDays(day, 2), '00:00'),
  )
  const del = useDeleteTrip()
  const [dialog, setDialog] = useState<{ trip?: BusTrip } | null>(null)
  if (trips.isLoading || buses.isLoading) return null
  if (trips.error)
    return <p className="mt-2 text-sm text-red-700">Busplanung konnte nicht geladen werden.</p>
  const list = trips.data ?? []
  // Vereinstermine: ohne Bus nur für Admins (die buchen dürfen) anzeigen
  if (club && !list.length && !canBook) return null
  const busName = (id: string) => buses.data?.find((b) => b.id === id)?.name ?? 'Bus'
  return (
    <div className="mt-2 rounded-lg bg-white p-3 text-sm ring-1 ring-slate-200">
      <span className="font-semibold">Bus: </span>
      {!list.length && <span className="text-slate-600">Noch kein Bus gebucht</span>}
      <ul className="space-y-1">
        {list.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-x-2">
            <span>
              🚌 {busName(t.bus_id)}, Abfahrt {toZoned(t.depart_at).time}, zurück{' '}
              {toZoned(t.return_at).time}
              {t.note ? ` (${t.note})` : ''}
            </span>
            {canBook && (
              <>
                <button
                  type="button"
                  className="min-h-9 px-1 font-semibold text-primary"
                  onClick={() => setDialog({ trip: t })}
                >
                  Ändern
                </button>
                <button
                  type="button"
                  aria-label={`${busName(t.bus_id)} entfernen`}
                  className="min-h-9 px-1 font-semibold text-red-700"
                  disabled={del.isPending}
                  onClick={() => del.mutate(t.id)}
                >
                  ×
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-1 flex flex-wrap gap-3">
        {canBook && list.length < (buses.data ?? []).length && (
          <button
            type="button"
            className="min-h-9 font-semibold text-primary underline"
            onClick={() => setDialog({})}
          >
            {list.length ? 'Weiteren Bus buchen' : 'Bus buchen'}
          </button>
        )}
        <Link
          to={`/busse?tag=${day}`}
          className="inline-flex min-h-9 items-center text-primary underline"
        >
          Busplanung
        </Link>
      </div>
      {del.error && <p className="text-red-700">{del.error.message}</p>}
      {dialog && (
        <TripDialog
          game={{ ...event, teams: { name: teamName } }}
          trip={dialog.trip}
          template={dialog.trip ? undefined : list[0]}
          buses={buses.data ?? []}
          trips={around.data ?? []}
          onClose={() => setDialog(null)}
          club={club}
        />
      )}
    </div>
  )
}
