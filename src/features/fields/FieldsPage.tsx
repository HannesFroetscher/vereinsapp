import { useEffect, useMemo, useState } from 'react'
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
  trainerNames,
  useBookings,
  useConfirmRequest,
  useDeleteRequest,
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
import { FieldRequestsCard } from './FieldRequestsCard'
import {
  bookingGroup,
  fromMin,
  gridRange,
  SLOT_MINUTES,
  toMin,
  trainerMaxEnd,
  type FieldInfo,
} from './grid'

type Dialog =
  | {
      type: 'book'
      date: string
      fieldId: string
      start: number
      maxEnd?: number
      /** Trainer: Woche freigegeben? Sonst Wunsch */
      open?: boolean
    }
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
  // immer ganze Woche (Mo–So); ?datum= wählt die Woche und scrollt zu diesem Tag
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const { isAdmin, state } = useAuth()
  const { teams } = useTeams()
  const myIds = useMyTeamIds().data
  const venues = useVenues()
  const del = useDeleteBooking()
  const confirm = useConfirmRequest()
  const reject = useDeleteRequest()

  const monday = addDays(date, 1 - weekdayOf(date))
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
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
    isAdmin ||
    (!!b.team_id &&
      (myIds ?? []).includes(b.team_id) &&
      // wie die Datenbank: Trainings, Wünsche und selbst eingetragene Spiele
      (b.kind === 'training' ||
        b.is_request ||
        (b.kind === 'spiel' && !!b.created_by && b.created_by === state.session?.user.id)))
  const resetMutations = () => {
    del.reset()
    confirm.reset()
    reject.reset()
  }

  const go = (d: string) => setParams({ datum: d }, { replace: true })
  /** Woche weiterschalten: Ansicht beginnt oben beim Montag */
  const goWeek = (d: string) => {
    go(addDays(d, 1 - weekdayOf(d)))
    window.scrollTo({ top: 0 })
  }
  /** Heute: aktuelle Woche, zum heutigen Tag scrollen (auch wenn das Datum schon gewählt ist) */
  const goToday = () => {
    go(today)
    requestAnimationFrame(() =>
      document.getElementById(`tag-${today}`)?.scrollIntoView({ block: 'start' }),
    )
  }
  const step = 7
  const scrollTo = params.get('datum')
  useEffect(() => {
    if (!scrollTo || scrollTo === monday) return
    document.getElementById(`tag-${scrollTo}`)?.scrollIntoView({ block: 'start' })
  }, [scrollTo, monday, venues.isSuccess])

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
          <Button variant="ghost" aria-label="Zurück" onClick={() => goWeek(addDays(date, -step))}>
            ←
          </Button>
          <input
            type="date"
            aria-label="Datum"
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-2"
            value={date}
            onChange={(e) => e.target.value && go(e.target.value)}
          />
          <Button variant="ghost" aria-label="Vor" onClick={() => goWeek(addDays(date, step))}>
            →
          </Button>
          <Button variant="secondary" onClick={goToday}>
            Heute
          </Button>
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
          : 'Die Feldbuchung für diese Woche ist noch nicht freigegeben.'}{' '}
        {isAdmin
          ? 'Leeres Kästchen antippen = Buchung ab dieser Zeit. Buchung antippen für Details, Bearbeiten oder „Platz teilen“. Gestrichelt = Wunsch eines Trainers (antippen zum Bestätigen).'
          : myTeams.length === 0
            ? 'Buchung antippen für Details.'
            : weekOpen
              ? 'Freie (hellgrüne) Kästchen antippen, um für deine Mannschaft zu buchen.'
              : 'Kästchen antippen, um einen Feldwunsch einzutragen. Der Admin bestätigt ihn. Gestrichelt = Wunsch.'}
      </p>
      {isAdmin && <FieldRequestsCard />}
      <ErrorText>{setOpen.error?.message}</ErrorText>
      <ErrorText>{venues.error?.message ?? bookings.error?.message}</ErrorText>

      <div className="space-y-6">
        {days.map((d) => {
          const dayBookings = (bookings.data ?? []).filter((b) => b.date === d)
          const range = gridRange(d, dayBookings)
          const dayOpen = openWeeks.data?.has(addDays(d, 1 - weekdayOf(d))) ?? false
          const firm = dayBookings.filter((b) => !b.is_request)
          const trainerEnd = (fieldId: string, m: number) =>
            trainerMaxEnd(fieldId, m, firm, range[0], range[1])
          // Trainer: in freigegebenen Wochen buchen (auch belegte Felder, mit Hinweis),
          // sonst Wunsch eintragen
          const clickable = isAdmin || myTeams.length > 0
          return (
            <section
              key={d}
              id={`tag-${d}`}
              aria-label={formatDate(toUtcIso(d, '12:00'))}
              className="scroll-mt-4"
            >
              <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
                {formatDate(toUtcIso(d, '12:00'))}
                {d === today && (
                  <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs text-white normal-case">
                    Heute
                  </span>
                )}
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
                isClickable={isAdmin ? undefined : (_fieldId, m) => m >= range[0] + SLOT_MINUTES}
                isFree={
                  isAdmin || !dayOpen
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
                            maxEnd: range[1],
                            open: dayOpen,
                          })
                      }
                    : undefined
                }
                onBookingClick={(b) => {
                  resetMutations()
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
                    weekOpen={isAdmin || dialog.open !== false}
                    onClose={() => setDialog(null)}
                  />
                )
              })()}
            </section>
          )
        })}
      </div>

      {dialog?.type === 'details' && (
        <Modal
          title={dialog.booking.is_request ? 'Feldwunsch' : 'Buchung'}
          onClose={() => setDialog(null)}
        >
          {(() => {
            const b = dialog.booking
            const trainers = trainerNames(b)
            // Ganzes Feld: beide Hälften gemeinsam bestätigen, ablehnen, zurückziehen. Feste
            // Buchungen löscht der Admin einzeln (so kann er eine Hälfte freigeben).
            const group = bookingGroup(b, bookings.data ?? [])
            const ids = group.map((o) => o.id)
            const deleteIds = isAdmin && !b.is_request ? [b.id] : ids
            const dayOpen = openWeeks.data?.has(addDays(b.date, 1 - weekdayOf(b.date))) ?? false
            const mine = !!b.team_id && (myIds ?? []).includes(b.team_id)
            return (
              <div className="space-y-2">
                {b.is_request && (
                  <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-800">
                    Das ist nur ein <strong>Wunsch</strong> – noch nicht vom Admin bestätigt.
                  </p>
                )}
                <p className="text-lg font-semibold">
                  {b.teams?.name ??
                    (b.kind === 'sonstiges' && b.note ? b.note : KIND_LABEL[b.kind])}
                </p>
                <p>
                  {formatDate(toUtcIso(b.date, '12:00'))}, {fromMin(toMin(b.start_time))}–
                  {fromMin(toMin(b.end_time))}
                </p>
                <p>{group.map((o) => fieldName(o.field_id)).join(' + ')}</p>
                <p className="text-sm text-slate-600">
                  {KIND_LABEL[b.kind]}
                  {b.cabin ? ` · Kabine ${b.cabin}` : ''}
                  {b.cabin_guest ? ` · Gäste ${b.cabin_guest}` : ''}
                  {b.note && b.kind !== 'sonstiges' ? ` · ${b.note}` : ''}
                </p>
                {trainers && <p className="text-sm text-slate-600">Trainer: {trainers}</p>}
                <ErrorText>
                  {bookingError(
                    del.error?.message ?? confirm.error?.message ?? reject.error?.message,
                  )}
                </ErrorText>
                {isAdmin && b.is_request && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      disabled={confirm.isPending}
                      onClick={() => confirm.mutate(ids, { onSuccess: () => setDialog(null) })}
                    >
                      ✓ Wunsch bestätigen
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => setDialog({ type: 'edit', booking: b })}
                    >
                      Bearbeiten
                    </Button>
                    <Button
                      variant="danger"
                      disabled={reject.isPending}
                      onClick={() => {
                        if (window.confirm('Wunsch ablehnen und entfernen?'))
                          reject.mutate(ids, { onSuccess: () => setDialog(null) })
                      }}
                    >
                      Ablehnen
                    </Button>
                  </div>
                )}
                {!isAdmin && myTeams.length > 0 && !mine && b.kind !== 'sperre' && (
                  <div className="pt-2">
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setDialog({
                          type: 'book',
                          date: b.date,
                          fieldId: b.field_id,
                          start: toMin(b.start_time),
                          maxEnd: gridRange(
                            b.date,
                            (bookings.data ?? []).filter((o) => o.date === b.date),
                          )[1],
                          open: dayOpen,
                        })
                      }
                    >
                      {dayOpen ? 'Hier trotzdem buchen' : 'Hier auch Wunsch eintragen'}
                    </Button>
                  </div>
                )}
                {canEdit(b) && !(isAdmin && b.is_request) && (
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
                            (o) => !deleteIds.includes(o.id) && o.event_id === b.event_id,
                          )
                        const msg =
                          b.event_id && !shared
                            ? 'Buchung und den verknüpften Termin im Kalender (mit erfassten Präsenzen) wirklich löschen?'
                            : 'Buchung wirklich löschen?'
                        if (window.confirm(msg))
                          del.mutate(deleteIds, { onSuccess: () => setDialog(null) })
                      }}
                    >
                      {b.is_request ? 'Wunsch zurückziehen' : 'Löschen'}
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
