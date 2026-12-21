import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { ErrorText } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { addDays, formatDate, todayZoned, toUtcIso, weekdayOf } from '../../lib/zonedTime'
import { useAuth } from '../auth/useAuth'
import { useMyTeamIds, useTeams } from '../teams/api'
import {
  bookingError,
  useBookings,
  useDeleteBooking,
  useOpenWeeks,
  useSetWeekOpen,
  useVenues,
  type BookingRow,
} from './api'
import { useUnavailable } from '../planning/api'
import { BookingDialog } from './BookingDialog'
import { CopyWeekDialog } from './CopyWeekDialog'
import { DayGrid } from './DayGrid'
import { fromMin, gridRange, toMin, trainerMaxEnd, type FieldInfo } from './grid'

type Dialog =
  | { type: 'book'; date: string; fieldId: string; start: number; maxEnd?: number }
  | { type: 'edit'; booking: BookingRow }
  | { type: 'details'; booking: BookingRow }
  | { type: 'copy' }

const KIND_LABEL = {
  training: 'Training',
  spiel: 'Spiel',
  sperre: 'Platz gesperrt',
  sonstiges: 'Sonstiges',
}

/** `/felder` – Feldeinteilung als Raster (Tag oder Woche). */
export function FieldsPage() {
  const [params, setParams] = useSearchParams()
  const today = todayZoned()
  const date = params.get('datum') ?? today
  const [week, setWeek] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const { isAdmin } = useAuth()
  const { teams } = useTeams()
  const myIds = useMyTeamIds().data
  const venues = useVenues()
  const del = useDeleteBooking()

  const monday = addDays(date, 1 - weekdayOf(date))
  const days = week ? Array.from({ length: 7 }, (_, i) => addDays(monday, i)) : [date]
  const from = days[0]
  const to = days.at(-1)!
  const bookings = useBookings(from, to)
  const unavailable = useUnavailable(from, to)
  const openWeeks = useOpenWeeks(addDays(from, 1 - weekdayOf(from)), to)
  const setOpen = useSetWeekOpen()
  const weekOpen = openWeeks.data?.has(monday) ?? false

  const fields: FieldInfo[] = useMemo(
    () => (venues.data ?? []).flatMap((v) => v.fields),
    [venues.data],
  )
  const myTeams = useMemo(() => teams.filter((t) => (myIds ?? []).includes(t.id)), [teams, myIds])
  const canEdit = (b: BookingRow) =>
    isAdmin || (b.kind === 'training' && !!b.team_id && (myIds ?? []).includes(b.team_id))

  const go = (d: string) => setParams({ datum: d }, { replace: true })
  const step = week ? 7 : 1

  const fieldName = (id: string) => {
    for (const v of venues.data ?? []) {
      const f = v.fields.find((x) => x.id === id)
      if (f) return `${v.name} · ${f.name}`
    }
    return ''
  }

  return (
    <main className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <PageHeader title="Feldeinteilung" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button variant="ghost" aria-label="Zurück" onClick={() => go(addDays(date, -step))}>
            ←
          </Button>
          <input
            type="date"
            aria-label="Datum"
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-2"
            value={date}
            onChange={(e) => e.target.value && go(e.target.value)}
          />
          <Button variant="ghost" aria-label="Vor" onClick={() => go(addDays(date, step))}>
            →
          </Button>
        </div>
        <div role="tablist" className="inline-flex rounded-lg bg-slate-100 p-1">
          {(
            [
              [false, 'Tag'],
              [true, 'Woche'],
            ] as const
          ).map(([w, label]) => (
            <button
              key={label}
              role="tab"
              type="button"
              aria-selected={week === w}
              onClick={() => setWeek(w)}
              className={`min-h-9 rounded-md px-3 text-sm font-semibold ${week === w ? 'bg-white shadow-sm' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <Link
          to={`/felder/druck?woche=${monday}`}
          className="inline-flex min-h-11 items-center rounded-lg bg-white px-4 py-2 font-semibold text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50"
        >
          🖨 Woche drucken
        </Link>
        {isAdmin && (
          <Button variant="secondary" onClick={() => setDialog({ type: 'copy' })}>
            Woche kopieren
          </Button>
        )}
        {isAdmin && (
          <Button
            variant={weekOpen ? 'secondary' : 'primary'}
            disabled={setOpen.isPending || openWeeks.isLoading}
            onClick={() => setOpen.mutate({ monday, open: !weekOpen })}
          >
            {weekOpen ? 'Woche für Trainer schließen' : 'Woche für Trainer öffnen'}
          </Button>
        )}
      </div>

      <p
        className={`mb-3 rounded-lg px-3 py-2 text-sm ${weekOpen ? 'bg-green-50 text-green-900' : 'bg-slate-100 text-slate-700'}`}
        role="status"
      >
        {weekOpen
          ? 'Diese Woche ist für Trainer zur Buchung geöffnet.'
          : 'Diese Woche ist für Trainer noch nicht zur Buchung geöffnet.'}{' '}
        {isAdmin
          ? 'Leeres Kästchen antippen = Buchung ab dieser Zeit. Buchung antippen für Details, Bearbeiten oder „Platz teilen“.'
          : weekOpen && myTeams.length > 0
            ? 'Freie (hellgrüne) Kästchen antippen, um für deine Mannschaft zu buchen.'
            : 'Buchung antippen für Details.'}
      </p>
      <ErrorText>{setOpen.error?.message}</ErrorText>
      <ErrorText>{venues.error?.message ?? bookings.error?.message}</ErrorText>

      <div className="space-y-6">
        {days.map((d) => {
          const dayBookings = (bookings.data ?? []).filter((b) => b.date === d)
          const range = gridRange(d, dayBookings)
          const dayOpen = openWeeks.data?.has(addDays(d, 1 - weekdayOf(d))) ?? false
          const trainerEnd = (fieldId: string, m: number) =>
            trainerMaxEnd(fieldId, m, dayBookings, range[0], range[1])
          const clickable = isAdmin || (dayOpen && myTeams.length > 0)
          return (
            <section key={d}>
              <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
                {formatDate(toUtcIso(d, '12:00'))}
              </h2>
              <DayGrid
                date={d}
                venues={venues.data ?? []}
                bookings={dayBookings}
                unavailableFieldIds={
                  new Set(
                    (unavailable.data ?? []).filter((u) => u.date === d).map((u) => u.field_id),
                  )
                }
                isClickable={
                  isAdmin
                    ? undefined
                    : (fieldId, m) => {
                        const e = trainerEnd(fieldId, m)
                        return e !== null && e > m
                      }
                }
                onCellClick={
                  clickable
                    ? (fieldId, m) => {
                        if (isAdmin) setDialog({ type: 'book', date: d, fieldId, start: m })
                        else
                          setDialog({
                            type: 'book',
                            date: d,
                            fieldId,
                            start: m,
                            maxEnd: trainerEnd(fieldId, m) ?? m,
                          })
                      }
                    : undefined
                }
                onBookingClick={(b) => {
                  del.reset()
                  setDialog({ type: 'details', booking: b })
                }}
              />
              {(() => {
                if (!dialog || !('date' in dialog) || dialog.date !== d) return null
                return (
                  <BookingDialog
                    date={d}
                    fieldId={dialog.fieldId}
                    start={dialog.start}
                    isAdmin={isAdmin}
                    teams={isAdmin ? teams : myTeams}
                    fields={fields}
                    dayBookings={dayBookings}
                    maxEnd={dialog.maxEnd}
                    range={range}
                    onClose={() => setDialog(null)}
                  />
                )
              })()}
            </section>
          )
        })}
      </div>

      {dialog?.type === 'details' && (
        <Modal title="Buchung" onClose={() => setDialog(null)}>
          {(() => {
            const b = dialog.booking
            return (
              <div className="space-y-2">
                <p className="text-lg font-semibold">
                  {b.teams?.name ??
                    (b.kind === 'sonstiges' && b.note ? b.note : KIND_LABEL[b.kind])}
                </p>
                <p>
                  {formatDate(toUtcIso(b.date, '12:00'))}, {fromMin(toMin(b.start_time))}–
                  {fromMin(toMin(b.end_time))}
                </p>
                <p>{fieldName(b.field_id)}</p>
                <p className="text-sm text-slate-600">
                  {KIND_LABEL[b.kind]}
                  {b.cabin ? ` · Kabine ${b.cabin}` : ''}
                  {b.cabin_guest ? ` · Gäste ${b.cabin_guest}` : ''}
                  {b.note && b.kind !== 'sonstiges' ? ` · ${b.note}` : ''}
                </p>
                <ErrorText>{bookingError(del.error?.message)}</ErrorText>
                {canEdit(b) && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {isAdmin && (
                      <Button onClick={() => setDialog({ type: 'edit', booking: b })}>
                        Bearbeiten
                      </Button>
                    )}
                    {isAdmin && b.kind !== 'sperre' && (
                      <Button
                        variant="secondary"
                        onClick={() =>
                          setDialog({
                            type: 'book',
                            date: b.date,
                            fieldId: b.field_id,
                            start: toMin(b.start_time),
                          })
                        }
                      >
                        Platz teilen
                      </Button>
                    )}
                    <Button
                      variant="danger"
                      disabled={del.isPending}
                      onClick={() => {
                        const shared =
                          !!b.event_id &&
                          (bookings.data ?? []).some(
                            (o) => o.id !== b.id && o.event_id === b.event_id,
                          )
                        const msg =
                          b.event_id && !shared
                            ? 'Buchung und den verknüpften Termin im Kalender (mit erfassten Präsenzen) wirklich löschen?'
                            : 'Buchung wirklich löschen?'
                        if (window.confirm(msg))
                          del.mutate(b.id, { onSuccess: () => setDialog(null) })
                      }}
                    >
                      Löschen
                    </Button>
                  </div>
                )}
              </div>
            )
          })()}
        </Modal>
      )}
      {dialog?.type === 'edit' && (
        <BookingDialog
          date={dialog.booking.date}
          fieldId={dialog.booking.field_id}
          start={toMin(dialog.booking.start_time)}
          existing={dialog.booking}
          isAdmin
          teams={teams}
          fields={fields}
          dayBookings={(bookings.data ?? []).filter((b) => b.date === dialog.booking.date)}
          range={gridRange(
            dialog.booking.date,
            (bookings.data ?? []).filter((b) => b.date === dialog.booking.date),
          )}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === 'copy' && (
        <CopyWeekDialog monday={monday} onClose={() => setDialog(null)} />
      )}
    </main>
  )
}
