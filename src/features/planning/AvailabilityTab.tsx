import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText } from '../../components/ui/form'
import { Spinner } from '../../components/ui/Spinner'
import { addDays } from '../../lib/zonedTime'
import { useBookings, useVenues } from '../fields/api'
import { useSetPriorities, useSetUnavailable, useUnavailable } from './api'
import { fmtDay } from './games'
import { OtherBookingsCard } from './OtherBookingsCard'

const DAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

/** Schritt 1: welche Plätze sind in dieser Woche bespielbar? Dazu die Reihenfolge der Plätze. */
export function AvailabilityTab({ monday }: { monday: string }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const venues = useVenues()
  const unavailable = useUnavailable(days[0], days[6])
  const bookings = useBookings(days[0], days[6])
  const setUn = useSetUnavailable()
  const setPrio = useSetPriorities()
  const off = new Set((unavailable.data ?? []).map((u) => `${u.field_id}|${u.date}`))
  const allFields = (venues.data ?? []).flatMap((v) => v.fields)
  const conflicts = (bookings.data ?? []).filter(
    (b) => b.kind !== 'sperre' && !b.is_request && off.has(`${b.field_id}|${b.date}`),
  )

  if (venues.isLoading || unavailable.isLoading) return <Spinner />

  const toggle = (fieldId: string, date: string) =>
    setUn.mutate({
      items: [{ field_id: fieldId, date }],
      unavailable: !off.has(`${fieldId}|${date}`),
    })
  const toggleWeek = (fieldId: string) => {
    const allOff = days.every((d) => off.has(`${fieldId}|${d}`))
    setUn.mutate({ items: days.map((d) => ({ field_id: fieldId, date: d })), unavailable: !allOff })
  }

  const byPriority = [...allFields].sort((a, b) => a.priority - b.priority)
  const move = (id: string, dir: -1 | 1) => {
    const i = byPriority.findIndex((f) => f.id === id)
    const j = i + dir
    if (j < 0 || j >= byPriority.length) return
    const order = [...byPriority]
    ;[order[i], order[j]] = [order[j], order[i]]
    setPrio.mutate(order.map((f, k) => ({ id: f.id, priority: (k + 1) * 10 })))
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-1 font-semibold">Bespielbare Plätze</h2>
        <p className="mb-3 text-sm text-slate-600">
          Tippe auf einen Tag, um den Platz als nicht bespielbar zu markieren (z. B. Schnee,
          Pflege). Nicht bespielbare Plätze können an diesem Tag nicht gebucht werden.
        </p>
        <ErrorText>{unavailable.error?.message ?? setUn.error?.message}</ErrorText>
        {conflicts.length > 0 && (
          <div
            role="alert"
            className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"
          >
            <p className="font-semibold">
              Buchungen auf nicht bespielbaren Plätzen – bitte umbuchen:
            </p>
            <ul className="list-disc pl-5">
              {conflicts.map((b) => (
                <li key={b.id}>
                  {fmtDay(b.date)}, {b.start_time.slice(0, 5)} ·{' '}
                  {b.teams?.name ?? 'ohne Mannschaft'} ·{' '}
                  {allFields.find((f) => f.id === b.field_id)?.name}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th className="text-left font-medium">Platz</th>
                {days.map((d, i) => (
                  <th key={d} className="font-medium" title={fmtDay(d)}>
                    {DAY_SHORT[i]} {d.slice(8, 10)}.
                  </th>
                ))}
                <th className="sr-only">Ganze Woche</th>
              </tr>
            </thead>
            <tbody>
              {(venues.data ?? []).map((v) =>
                v.fields.map((f, idx) => (
                  <tr key={f.id}>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 bg-white pr-2 text-left font-normal whitespace-nowrap"
                    >
                      {idx === 0 && (
                        <span className="block text-xs font-bold uppercase text-primary">
                          {v.name}
                        </span>
                      )}
                      {f.name}
                    </th>
                    {days.map((d) => {
                      const isOff = off.has(`${f.id}|${d}`)
                      return (
                        <td key={d}>
                          <button
                            type="button"
                            aria-pressed={!isOff}
                            aria-label={`${v.name} ${f.name} ${fmtDay(d)}: ${isOff ? 'nicht bespielbar' : 'bespielbar'}`}
                            disabled={setUn.isPending}
                            onClick={() => toggle(f.id, d)}
                            className={`min-h-10 w-full rounded-md text-base font-bold ${isOff ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-800'}`}
                          >
                            {isOff ? '✕' : '✓'}
                          </button>
                        </td>
                      )
                    })}
                    <td>
                      <Button
                        variant="ghost"
                        className="whitespace-nowrap text-xs"
                        disabled={setUn.isPending}
                        onClick={() => toggleWeek(f.id)}
                      >
                        Woche
                      </Button>
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <OtherBookingsCard monday={monday} />

      <Card>
        <h2 className="mb-1 font-semibold">Reihenfolge der Plätze (Priorität)</h2>
        <p className="mb-3 text-sm text-slate-600">
          Bei gleich fairer Verteilung bekommt der obere Platz zuerst ein Training.
        </p>
        <ErrorText>{setPrio.error?.message}</ErrorText>
        <ol className="space-y-1">
          {byPriority.map((f, i) => {
            const venue = venues.data?.find((v) => v.id === f.venue_id)?.name ?? ''
            return (
              <li key={f.id} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1">
                <span className="w-6 text-sm text-slate-500">{i + 1}.</span>
                <span className="flex-1">
                  {venue} · {f.name}
                  <span className="ml-2 text-xs text-slate-500">
                    {f.surface === 'kunstrasen' ? 'Kunstrasen' : 'Naturrasen'}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  aria-label={`${f.name} nach oben`}
                  disabled={i === 0 || setPrio.isPending}
                  onClick={() => move(f.id, -1)}
                >
                  ↑
                </Button>
                <Button
                  variant="ghost"
                  aria-label={`${f.name} nach unten`}
                  disabled={i === byPriority.length - 1 || setPrio.isPending}
                  onClick={() => move(f.id, 1)}
                >
                  ↓
                </Button>
              </li>
            )
          })}
        </ol>
      </Card>
    </div>
  )
}
