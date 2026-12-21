import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText } from '../../components/ui/form'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { addDays, toUtcIso, toZoned, todayZoned } from '../../lib/zonedTime'
import { eventLabel } from '../attendance/eventLabels'
import { useAuth } from '../auth/useAuth'
import { monthGrid, monthTitle, shiftMonth } from '../calendar/monthGrid'
import { dayParam, fmtDay } from '../planning/games'
import { useBuses, useBusTrips, useUpdateBus, type BusTrip } from './api'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

/** Ziel einer Fahrt: „U11 · Meisterschaft bei X“ bzw. „Verein: Titel“. */
function tripTarget(t: BusTrip) {
  if (t.club_events) return `Verein: ${t.club_events.title}`
  const e = t.events
  if (!e) return ''
  return [
    e.teams?.name,
    `${eventLabel[e.type]}${e.opponent ? ` bei ${e.opponent}` : ''}`,
    e.location,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Alle Tage, an denen der Bus unterwegs ist (Abfahrt bis Rückkehr). */
function tripDays(t: BusTrip) {
  const from = toZoned(t.depart_at).date
  const to = toZoned(t.return_at).date
  const days: string[] = []
  for (let d = from; d <= to && days.length < 14; d = addDays(d, 1)) days.push(d)
  return days
}

/**
 * `/busse` – Busübersicht als Monatsansicht: an welchen Tagen welche Busse reserviert sind.
 * Gebucht wird in der Termin-Ansicht bzw. in der Vereinstermin-Karte im Kalender.
 */
export function BusesPage() {
  const [params, setParams] = useSearchParams()
  const { isAdmin } = useAuth()
  const today = todayZoned()
  // ?tag=YYYY-MM-DD (auch alte Links ?woche=…) wählt Monat und Tag
  const start = dayParam(params.get('tag') ?? params.get('woche'), today)
  const [month, setMonth] = useState(start.slice(0, 7))
  const [selected, setSelected] = useState(start)
  const weeks = monthGrid(month)
  const first = weeks[0][0]
  const last = weeks[weeks.length - 1][6]
  const buses = useBuses()
  // Rand davor, damit mehrtägige Fahrten aus dem Vormonat erscheinen
  const trips = useBusTrips(
    toUtcIso(addDays(first, -7), '00:00'),
    toUtcIso(addDays(last, 1), '00:00'),
  )
  const busName = (id: string) => buses.data?.find((b) => b.id === id)?.name ?? 'Bus'

  const byDay = new Map<string, BusTrip[]>()
  for (const t of trips.data ?? [])
    for (const d of tripDays(t)) byDay.set(d, [...(byDay.get(d) ?? []), t])
  const goMonth = (m: string) => {
    setMonth(m)
    setParams({}, { replace: true })
  }
  const dayTrips = byDay.get(selected) ?? []

  return (
    <main className="mx-auto w-full max-w-5xl p-4 md:p-8">
      <Link to="/kalender" className="mb-2 inline-block text-sm text-primary underline">
        ← Kalender
      </Link>
      <PageHeader title="Busübersicht" />
      <div className="mb-3 flex items-center justify-center gap-1">
        <Button
          variant="ghost"
          aria-label="Voriger Monat"
          onClick={() => goMonth(shiftMonth(month, -1))}
        >
          ←
        </Button>
        <p className="min-w-40 text-center font-semibold" aria-live="polite">
          {monthTitle(month)}
        </p>
        <Button
          variant="ghost"
          aria-label="Nächster Monat"
          onClick={() => goMonth(shiftMonth(month, 1))}
        >
          →
        </Button>
      </div>
      <ErrorText>{trips.error?.message ?? buses.error?.message}</ErrorText>
      {trips.isLoading || buses.isLoading ? (
        <Spinner />
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
            <div className="grid grid-cols-7 border-b border-slate-200 text-center text-xs font-semibold text-slate-500">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-2">
                  {w}
                </div>
              ))}
            </div>
            <div role="grid" aria-label={`Busse ${monthTitle(month)}`}>
              {weeks.map((week) => (
                <div key={week[0]} role="row" className="grid grid-cols-7">
                  {week.map((d) => {
                    const list = byDay.get(d) ?? []
                    const busIds = [...new Set(list.map((t) => t.bus_id))]
                    const inMonth = d.startsWith(month)
                    return (
                      <button
                        key={d}
                        type="button"
                        role="gridcell"
                        aria-selected={d === selected}
                        aria-label={`${fmtDay(d)}, ${list.length ? `${busIds.length} ${busIds.length === 1 ? 'Bus' : 'Busse'} reserviert` : 'frei'}`}
                        onClick={() => setSelected(d)}
                        className={`flex min-h-14 flex-col items-stretch gap-0.5 border-b border-l border-slate-100 p-1 text-left md:min-h-20 ${
                          inMonth ? '' : 'bg-slate-50 text-slate-400'
                        } ${d === selected ? 'ring-2 ring-primary ring-inset' : ''} ${
                          list.length && inMonth ? 'bg-amber-50' : ''
                        }`}
                      >
                        <span
                          className={`self-end text-xs ${
                            d === today
                              ? 'flex h-6 w-6 items-center justify-center rounded-full bg-primary font-bold text-white'
                              : ''
                          }`}
                        >
                          {Number(d.slice(8))}
                        </span>
                        {busIds.length > 0 && (
                          <span className="text-center text-xs font-semibold text-amber-900 md:hidden">
                            🚌{busIds.length > 1 ? ` ${busIds.length}` : ''}
                          </span>
                        )}
                        <span className="hidden flex-col gap-0.5 md:flex">
                          {busIds.map((id) => (
                            <span
                              key={id}
                              className="truncate rounded bg-amber-100 px-1 text-[11px] text-amber-900"
                            >
                              🚌 {busName(id)}
                            </span>
                          ))}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          <section className="mt-4" aria-label="Busse am gewählten Tag">
            <h2 className="mb-2 font-semibold">{fmtDay(selected)}</h2>
            {!dayTrips.length ? (
              <EmptyState>Alle Busse frei.</EmptyState>
            ) : (
              <ul className="space-y-2">
                {dayTrips.map((t) => (
                  <li key={t.id} className="rounded-lg bg-white p-3 text-sm ring-1 ring-slate-200">
                    <p className="font-semibold">
                      🚌 {busName(t.bus_id)} · {toZoned(t.depart_at).time}–
                      {toZoned(t.return_at).time}
                      {toZoned(t.return_at).date !== toZoned(t.depart_at).date &&
                        ` (bis ${fmtDay(toZoned(t.return_at).date)})`}
                    </p>
                    <p className="text-slate-600">
                      {t.event_id ? (
                        <Link
                          to={`/anwesenheit/termin/${t.event_id}`}
                          className="text-primary underline"
                        >
                          {tripTarget(t)}
                        </Link>
                      ) : (
                        tripTarget(t)
                      )}
                      {t.note ? ` · ${t.note}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {isAdmin && (
            <div className="mt-6">
              <BusAdmin buses={buses.data ?? []} />
            </div>
          )}
        </>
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
