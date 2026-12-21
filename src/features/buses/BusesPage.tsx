import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText } from '../../components/ui/form'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { addDays, toUtcIso, toZoned, todayZoned, weekdayOf } from '../../lib/zonedTime'
import { eventLabel, isGame } from '../attendance/eventLabels'
import { useAuth } from '../auth/useAuth'
import { dayParam, fmtDay } from '../planning/games'
import {
  useAwayGames,
  useBuses,
  useBusTrips,
  useDeleteTrip,
  useUpdateBus,
  type AwayGame,
  type BusTrip,
} from './api'
import { TripDialog } from './TripDialog'

const short = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`
/** „Sa., 09.01.2027 08:30“ bzw. nur Uhrzeit am selben Tag */
const when = (iso: string, sameDay?: string) => {
  const z = toZoned(iso)
  return z.date === sameDay ? z.time : `${fmtDay(z.date)} ${z.time}`
}

/** `/busse` – Busplanung für Auswärtsspiele (alle lesen, Admin plant). */
export function BusesPage() {
  const [params, setParams] = useSearchParams()
  const { isAdmin } = useAuth()
  const today = todayZoned()
  const raw = dayParam(params.get('woche'), today)
  const monday = addDays(raw, 1 - weekdayOf(raw))
  const sunday = addDays(monday, 6)
  const games = useAwayGames(monday, sunday)
  const buses = useBuses()
  // einen Tag Rand, damit Fahrten über den Wochenwechsel als Konflikt erkannt werden
  const trips = useBusTrips(
    toUtcIso(addDays(monday, -1), '00:00'),
    toUtcIso(addDays(sunday, 2), '00:00'),
  )
  const del = useDeleteTrip()
  const [dialog, setDialog] = useState<{ game: AwayGame; trip?: BusTrip } | null>(null)
  const go = (d: string) => setParams({ woche: d }, { replace: true })
  const busName = (id: string) => buses.data?.find((b) => b.id === id)?.name ?? 'Bus'

  const weekTrips = (trips.data ?? []).filter((t) => {
    const d = toZoned(t.depart_at).date
    return d >= monday && d <= sunday
  })
  const gameOf = (eventId: string) => games.data?.find((g) => g.id === eventId)

  return (
    <main className="mx-auto w-full max-w-5xl p-4 md:p-8">
      <Link to="/kalender" className="mb-2 inline-block text-sm text-primary underline">
        ← Kalender
      </Link>
      <PageHeader title="Busübersicht" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button variant="ghost" aria-label="Vorige Woche" onClick={() => go(addDays(monday, -7))}>
            ←
          </Button>
          <p className="whitespace-nowrap font-semibold" aria-live="polite">
            Woche {short(monday)} – {short(sunday)}
            {sunday.slice(0, 4)}
          </p>
          <Button variant="ghost" aria-label="Nächste Woche" onClick={() => go(addDays(monday, 7))}>
            →
          </Button>
        </div>
        <Button variant="secondary" onClick={() => go(today)}>
          Diese Woche
        </Button>
      </div>
      <ErrorText>
        {games.error?.message ?? trips.error?.message ?? buses.error?.message ?? del.error?.message}
      </ErrorText>
      {games.isLoading || trips.isLoading || buses.isLoading ? (
        <Spinner />
      ) : (
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 font-semibold">
              Auswärtsspiele, Mannschaftstage und sonstige Termine
            </h2>
            {!games.data?.length && (
              <EmptyState>Keine Auswärtsspiele oder Mannschaftstage in dieser Woche.</EmptyState>
            )}
            <ul className="space-y-2">
              {(games.data ?? []).map((g) => {
                const z = toZoned(g.starts_at)
                const mine = (trips.data ?? []).filter((t) => t.event_id === g.id)
                return (
                  <li key={g.id}>
                    <Card>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold">
                            {g.teams?.name}
                            {g.opponent ? ` bei ${g.opponent}` : ''}
                          </p>
                          <p className="text-sm text-slate-600">
                            {fmtDay(z.date)}, {isGame(g.type) ? 'Anstoß ' : ''}
                            {z.time} · {eventLabel[g.type]}
                            {g.location ? ` · ${g.location}` : ''}
                          </p>
                        </div>
                        {isAdmin && mine.length < (buses.data ?? []).length && (
                          <Button variant="secondary" onClick={() => setDialog({ game: g })}>
                            Bus zuordnen
                          </Button>
                        )}
                      </div>
                      {mine.length === 0 ? (
                        <p className="mt-2 text-sm text-amber-800">Noch kein Bus eingeplant</p>
                      ) : (
                        <ul className="mt-2 space-y-1">
                          {mine.map((t) => (
                            <li
                              key={t.id}
                              className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-1 text-sm"
                            >
                              <span className="font-semibold">🚌 {busName(t.bus_id)}</span>
                              <span>
                                Abfahrt {when(t.depart_at, z.date)} · zurück{' '}
                                {when(t.return_at, z.date)}
                              </span>
                              {t.note && <span className="text-slate-600">· {t.note}</span>}
                              {isAdmin && (
                                <span className="ml-auto flex gap-1">
                                  <Button
                                    variant="ghost"
                                    className="min-h-9 text-sm"
                                    onClick={() => setDialog({ game: g, trip: t })}
                                  >
                                    Bearbeiten
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    className="min-h-9 text-sm"
                                    aria-label={`${busName(t.bus_id)} entfernen`}
                                    disabled={del.isPending}
                                    onClick={() => del.mutate(t.id)}
                                  >
                                    ×
                                  </Button>
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </Card>
                  </li>
                )
              })}
            </ul>
          </section>

          <section>
            <h2 className="mb-2 font-semibold">Wochenübersicht je Bus</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {(buses.data ?? []).map((b) => {
                const list = weekTrips.filter((t) => t.bus_id === b.id)
                return (
                  <Card key={b.id}>
                    <p className="font-semibold">
                      {b.name}
                      {b.seats ? (
                        <span className="text-sm font-normal text-slate-600">
                          {' '}
                          · {b.seats} Plätze
                        </span>
                      ) : null}
                    </p>
                    {!list.length ? (
                      <p className="text-sm text-slate-600">frei</p>
                    ) : (
                      <ul className="mt-1 space-y-1 text-sm">
                        {list.map((t) => {
                          const g = t.event_id ? gameOf(t.event_id) : undefined
                          return (
                            <li key={t.id}>
                              {when(t.depart_at)}–{when(t.return_at, toZoned(t.depart_at).date)}
                              {g
                                ? ` · ${g.teams?.name}${g.location ? ` → ${g.location}` : ''}`
                                : t.club_events
                                  ? ` · Verein: ${t.club_events.title}`
                                  : ''}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </Card>
                )
              })}
            </div>
          </section>

          {isAdmin && <BusAdmin buses={buses.data ?? []} />}
        </div>
      )}
      {dialog && (
        <TripDialog
          game={dialog.game}
          trip={dialog.trip}
          buses={buses.data ?? []}
          trips={trips.data ?? []}
          onClose={() => setDialog(null)}
        />
      )}
    </main>
  )
}

/** Busse umbenennen und Sitzplätze eintragen (nur Admin). */
function BusAdmin({ buses }: { buses: { id: string; name: string; seats: number | null }[] }) {
  const update = useUpdateBus()
  return (
    <section>
      <h2 className="mb-2 font-semibold">Busse verwalten</h2>
      <ErrorText>{update.error?.message}</ErrorText>
      <ul className="space-y-2">
        {buses.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-2">
            <input
              aria-label={`Name ${b.name}`}
              className="min-h-11 flex-1 rounded-lg border border-slate-300 px-3"
              defaultValue={b.name}
              maxLength={60}
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name && name !== b.name) update.mutate({ id: b.id, name })
              }}
            />
            <input
              aria-label={`Sitzplätze ${b.name}`}
              type="number"
              min={1}
              max={99}
              placeholder="Plätze"
              className="min-h-11 w-24 rounded-lg border border-slate-300 px-3"
              defaultValue={b.seats ?? ''}
              onBlur={(e) => {
                const seats = e.target.value ? Number(e.target.value) : null
                if (seats !== b.seats) update.mutate({ id: b.id, seats })
              }}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
