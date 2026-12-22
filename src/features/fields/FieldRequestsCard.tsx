import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText } from '../../components/ui/form'
import { formatDate, todayZoned, toUtcIso } from '../../lib/zonedTime'
import {
  bookingError,
  trainerNames,
  useConfirmRequest,
  useDeleteRequest,
  useFieldRequests,
  useVenues,
  type BookingRow,
} from './api'
import { fromMin, occupied, toMin } from './grid'

/**
 * „Feldanfragen“ für den Admin: offene Wünsche der Trainer, mit Bestätigen (ein Klick) und
 * Ablehnen. Wünsche für denselben Platz und dieselbe Zeit werden als „Überschneidung“ markiert.
 * Erscheint nur, wenn es offene Wünsche gibt.
 */
export function FieldRequestsCard({ linkToPlan = false }: { linkToPlan?: boolean }) {
  const requests = useFieldRequests(todayZoned())
  const venues = useVenues()
  const confirm = useConfirmRequest()
  const reject = useDeleteRequest()
  const list = requests.data ?? []
  if (list.length === 0) return null

  const fieldName = (id: string) => {
    for (const v of venues.data ?? []) {
      const f = v.fields.find((x) => x.id === id)
      if (f) return `${v.name} · ${f.name}`
    }
    return ''
  }
  const clashes = (b: BookingRow) =>
    list.some(
      (o) =>
        o.id !== b.id &&
        o.field_id === b.field_id &&
        o.date === b.date &&
        occupied(o)[0] < occupied(b)[1] &&
        occupied(o)[1] > occupied(b)[0],
    )
  const pending = confirm.isPending || reject.isPending

  return (
    <Card className="mb-4 ring-2 ring-amber-300" aria-label="Feldanfragen">
      <h2 className="mb-2 flex items-center gap-2 font-semibold">
        <span className="inline-flex min-w-6 justify-center rounded-full bg-amber-500 px-2 text-sm text-white">
          {list.length}
        </span>
        Feldanfragen
      </h2>
      <ErrorText>{bookingError(confirm.error?.message ?? reject.error?.message)}</ErrorText>
      <ul className="divide-y divide-slate-100">
        {list.map((b) => {
          const trainers = trainerNames(b)
          return (
            <li key={b.id} className="flex flex-wrap items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {b.teams?.name ?? 'Wunsch'}
                  {clashes(b) && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs font-semibold text-amber-900">
                      Überschneidung mit anderem Wunsch
                    </span>
                  )}
                </p>
                <p className="text-sm text-slate-600">
                  <Link to={`/felder?datum=${b.date}`} className="hover:text-primary">
                    {formatDate(toUtcIso(b.date, '12:00'))}, {fromMin(toMin(b.start_time))}–
                    {fromMin(toMin(b.end_time))} · {fieldName(b.field_id)}
                  </Link>
                  {trainers ? ` · ${trainers}` : ''}
                </p>
              </div>
              <Button
                disabled={pending}
                aria-label={`Wunsch ${b.teams?.name ?? ''} bestätigen`}
                onClick={() => {
                  reject.reset()
                  confirm.mutate(b.id)
                }}
              >
                ✓ Bestätigen
              </Button>
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => {
                  confirm.reset()
                  if (window.confirm('Wunsch ablehnen und entfernen?')) reject.mutate(b.id)
                }}
              >
                Ablehnen
              </Button>
            </li>
          )
        })}
      </ul>
      {linkToPlan && (
        <Link to="/felder" className="mt-2 inline-block text-sm font-semibold text-primary">
          Zur Feldeinteilung →
        </Link>
      )}
    </Card>
  )
}
