import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { supabase } from '../../lib/supabase'
import { formatDate, toUtcIso, toZoned } from '../../lib/zonedTime'
import type { Tables } from '../../lib/database.types'
import { eventLabel, isGame, type EventType } from '../attendance/eventLabels'
import {
  bookingError,
  useBookWithEvent,
  useSaveBookings,
  useUpdateBooking,
  trainerNames,
  useVenues,
  type BookingRow,
} from './api'
import { WholeFieldOption } from './WholeFieldOption'
import {
  DEFAULT_TRAINING_MINUTES,
  fieldNeedWarning,
  fromMin,
  occupied,
  OTHER_SUGGESTIONS,
  partnerField,
  SLOT_MINUTES,
  toMin,
  type FieldInfo,
  type FieldNeed,
} from './grid'

type Team = Pick<Tables<'teams'>, 'id' | 'name' | 'field_need'>
type Kind = 'training' | 'spiel' | 'sperre' | 'sonstiges'

const KINDS: [Kind, string][] = [
  ['training', 'Training'],
  ['spiel', 'Spiel (MS/FS)'],
  ['sperre', 'Platz gesperrt'],
  ['sonstiges', 'Sonstiges (Musikkapelle, Camp, Externe …)'],
]
/** Trainer buchen Trainings und Spiele; alles andere trägt der Admin ein. */
const TRAINER_KINDS = KINDS.filter(([k]) => k === 'training' || k === 'spiel')

/** Termine einer Mannschaft an einem Tag (zum Verknüpfen). */
function useTeamEvents(teamId: string, date: string) {
  return useQuery({
    queryKey: ['events', 'field-link', teamId, date],
    enabled: !!teamId,
    queryFn: async () => {
      const res = await supabase
        .from('events')
        .select('id, type, starts_at, ends_at, opponent')
        .eq('team_id', teamId)
        .gte('starts_at', toUtcIso(date, '00:00'))
        .lt('starts_at', toUtcIso(date, '23:59'))
        .order('starts_at')
      if (res.error) throw new Error(res.error.message)
      return res.data ?? []
    },
  })
}

/** Text für den Hinweis „bitte absprechen“: „U13 (Trainer: Toni Testtrainer)“ */
function whoText(rows: BookingRow[]) {
  const names = rows.map((b) => {
    const name = b.teams?.name ?? (b.kind === 'sonstiges' ? (b.note ?? 'Sonstiges') : 'Belegung')
    const t = trainerNames(b)
    return t ? `${name} (Trainer: ${t})` : name
  })
  // ganzes Feld: dieselbe Mannschaft auf beiden Hälften nur einmal nennen
  return [...new Set(names)].join(', ')
}

/**
 * Buchung anlegen oder (Admin) bearbeiten. Trainer: nur eigene Mannschaft, Training oder
 * Spiel, Ende höchstens `maxEnd`. Spiele auf einer Platzhälfte können das ganze Feld buchen. In einer nicht freigegebenen Woche (`weekOpen` false) tragen Trainer
 * einen Feldwunsch ein, den der Admin bestätigt.
 */
export function BookingDialog({
  date,
  fieldId,
  start: initialStart,
  existing,
  isAdmin,
  teams,
  fields,
  dayBookings,
  maxEnd,
  range,
  weekOpen = true,
  onClose,
}: {
  date: string
  fieldId: string
  start: number
  existing?: BookingRow
  isAdmin: boolean
  teams: Team[]
  fields: FieldInfo[]
  dayBookings: BookingRow[]
  maxEnd?: number
  range: [number, number]
  /** Woche zur Buchung durch Trainer freigegeben? Sonst trägt ein Trainer einen Wunsch ein. */
  weekOpen?: boolean
  onClose: () => void
}) {
  const request = !isAdmin && !existing && !weekOpen
  const save = useSaveBookings()
  const update = useUpdateBooking()
  const bookWithEvent = useBookWithEvent()
  const venues = useVenues()
  const [teamId, setTeamId] = useState(existing?.team_id ?? (teams.length === 1 ? teams[0].id : ''))
  const [field, setField] = useState(existing?.field_id ?? fieldId)
  const [kind, setKind] = useState<Kind>(existing?.kind ?? 'training')
  const [start, setStart] = useState(existing ? toMin(existing.start_time) : initialStart)
  const limit = isAdmin ? 24 * 60 - SLOT_MINUTES : (maxEnd ?? initialStart + SLOT_MINUTES)
  const [end, setEnd] = useState(
    existing ? toMin(existing.end_time) : Math.min(initialStart + DEFAULT_TRAINING_MINUTES, limit),
  )
  const [cabin, setCabin] = useState(existing?.cabin ?? '')
  const [cabinGuest, setCabinGuest] = useState(existing?.cabin_guest ?? '')
  const [withBuffer, setWithBuffer] = useState(existing?.with_buffer ?? true)
  const [note, setNote] = useState(existing?.note ?? '')
  const [eventId, setEventId] = useState(existing?.event_id ?? '')
  // Spiel auf ganzem Feld: ohne eigene Wahl gilt der Feldbedarf der Mannschaft
  const [wholeChoice, setWholeChoice] = useState<boolean | null>(null)
  // neue Buchung: '' = automatisch (passender Termin, sonst neuer), 'neu' oder Termin-ID;
  // Mannschaftsbuchungen gibt es nur mit Termin (Termin gelöscht → Buchung gelöscht)
  const [eventChoice, setEventChoice] = useState('')
  const [gameType, setGameType] = useState<EventType>('meisterschaft')
  const events = useTeamEvents(teamId, date)

  const team = teams.find((t) => t.id === teamId)
  const partner = kind === 'spiel' && !existing ? partnerField(field, fields) : null
  const needsWhole = team?.field_need === 'ganz'
  const whole = !!partner && (wholeChoice ?? needsWhole)
  const usedFields = whole ? [field, partner.id] : [field]
  // andere Hälfte, die für diese Mannschaft noch nicht gebucht ist
  const missingHalf = (need: FieldNeed) =>
    kind === 'spiel' && team
      ? fieldNeedWarning(
          need,
          field,
          fields,
          dayBookings.filter((b) => b.id !== existing?.id && !b.is_request),
          team.id,
          start,
          end,
        )
      : null
  const warning = existing ? missingHalf(team?.field_need as FieldNeed) : null
  const [from, to] = occupied({
    start_time: fromMin(start),
    end_time: fromMin(end),
    with_buffer: withBuffer,
  })
  const overlapping = dayBookings.filter(
    (b) =>
      b.id !== existing?.id &&
      usedFields.includes(b.field_id) &&
      occupied(b)[0] < to &&
      occupied(b)[1] > from,
  )
  const shared = overlapping.filter((b) => !b.is_request)
  const wishes = overlapping.filter((b) => b.is_request)

  const startOptions: number[] = []
  const optFrom = isAdmin ? Math.min(range[0], 6 * 60) : range[0]
  const optTo = isAdmin ? Math.max(range[1], 23 * 60) : range[1]
  for (let m = optFrom + (withBuffer ? SLOT_MINUTES : 0); m < optTo; m += SLOT_MINUTES)
    startOptions.push(m)
  const endOptions: number[] = []
  for (let m = start + SLOT_MINUTES; m <= limit && m <= 24 * 60 - SLOT_MINUTES; m += SLOT_MINUTES)
    endOptions.push(m)

  const needsTeam = kind === 'training' || kind === 'spiel'
  const isOther = kind === 'sonstiges'
  const busy = save.isPending || update.isPending || bookWithEvent.isPending
  const error = bookingError(
    save.error?.message ?? update.error?.message ?? bookWithEvent.error?.message,
  )
  // passender Termin derselben Mannschaft (Zeit überschneidet sich; Spiele nur zu Spielen)
  const matching = (events.data ?? []).find((ev) => {
    if (kind === 'spiel' && !isGame(ev.type)) return false
    const s = toMin(toZoned(ev.starts_at).time)
    const e = ev.ends_at ? toMin(toZoned(ev.ends_at).time) : s + DEFAULT_TRAINING_MINUTES
    return s < end && e > start
  })
  const linkEvents = !existing && needsTeam && !!teamId
  const resolvedChoice = eventChoice || (events.isLoading ? 'ohne' : (matching?.id ?? 'neu'))

  function submit() {
    const row = {
      field_id: field,
      date,
      start_time: fromMin(start),
      end_time: fromMin(end),
      team_id: isOther ? null : teamId || null,
      kind,
      cabin: cabin.trim() || null,
      cabin_guest: kind === 'spiel' && isAdmin ? cabinGuest.trim() || null : null,
      with_buffer: withBuffer,
      note: note.trim() || null,
      is_request: existing ? existing.is_request : request,
      event_id: linkEvents
        ? resolvedChoice === 'neu' || resolvedChoice === 'ohne'
          ? null
          : resolvedChoice
        : eventId || null,
    }
    if (existing) {
      update.mutate({ id: existing.id, ...row }, { onSuccess: onClose })
      return
    }
    const rows = [row]
    const other = whole ? missingHalf('ganz') : null
    if (other) rows.push({ ...row, field_id: other.partner.id })
    if (linkEvents && resolvedChoice === 'neu') {
      const fieldInfo = fields.find((f) => f.id === field)
      const venue = venues.data?.find((v) => v.id === fieldInfo?.venue_id)
      bookWithEvent.mutate(
        {
          event: {
            team_id: teamId,
            type: kind === 'spiel' ? gameType : 'training',
            starts_at: toUtcIso(date, fromMin(start)),
            ends_at: toUtcIso(date, fromMin(end)),
            location: venue && !request ? `${venue.name} · ${fieldInfo?.name}` : null,
            is_home: kind === 'spiel' ? true : null,
          },
          rows,
        },
        { onSuccess: onClose },
      )
      return
    }
    save.mutate(rows, { onSuccess: onClose })
  }

  const fieldName = (id: string) => fields.find((f) => f.id === id)?.name ?? ''

  return (
    <Modal
      title={existing ? 'Buchung bearbeiten' : request ? 'Feldwunsch eintragen' : 'Platz buchen'}
      onClose={onClose}
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <p className="text-sm text-slate-600">{formatDate(toUtcIso(date, '12:00'))}</p>
        {request && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
            Die Feldbuchung für diesen Zeitraum ist noch nicht freigegeben. Du kannst den Platz aber
            als <strong>Wunsch</strong> eintragen – der Admin bestätigt ihn dann.
          </p>
        )}
        {(isAdmin || !existing) && (
          <Field label="Art">
            <select
              className={inputClass}
              value={kind}
              onChange={(e) => setKind(e.target.value as Kind)}
            >
              {(isAdmin ? KINDS : TRAINER_KINDS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        )}
        {isOther && (
          <Field label="Was wird eingetragen?">
            <input
              className={inputClass}
              required
              maxLength={200}
              list="feld-sonstiges"
              placeholder="z. B. Musikkapelle Marschprobe"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <datalist id="feld-sonstiges">
              {OTHER_SUGGESTIONS.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          </Field>
        )}
        {!isOther && (
          <Field label="Mannschaft">
            <select
              className={inputClass}
              value={teamId}
              required={needsTeam}
              onChange={(e) => {
                setTeamId(e.target.value)
                setEventId('')
              }}
            >
              <option value="">{needsTeam ? 'Bitte wählen …' : '– keine –'}</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Platz">
          <select
            className={inputClass}
            value={field}
            disabled={!isAdmin}
            onChange={(e) => setField(e.target.value)}
          >
            {fields.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </Field>
        {partner && (
          <WholeFieldOption
            field={{ name: fieldName(field) }}
            partner={partner}
            needsWhole={needsWhole}
            checked={whole}
            onChange={setWholeChoice}
          />
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Beginn">
            <select
              className={inputClass}
              value={start}
              onChange={(e) => {
                const s = Number(e.target.value)
                setStart(s)
                if (end <= s) setEnd(Math.min(s + DEFAULT_TRAINING_MINUTES, limit))
              }}
            >
              {(startOptions.includes(start) ? startOptions : [start, ...startOptions]).map((m) => (
                <option key={m} value={m}>
                  {fromMin(m)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Ende">
            <select
              className={inputClass}
              value={end}
              onChange={(e) => setEnd(Number(e.target.value))}
            >
              {endOptions.map((m) => (
                <option key={m} value={m}>
                  {fromMin(m)} ({(m - start) / SLOT_MINUTES} Kästchen)
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kabine">
            <input
              className={inputClass}
              value={cabin}
              inputMode="numeric"
              maxLength={10}
              onChange={(e) => setCabin(e.target.value)}
            />
          </Field>
          {isAdmin && kind === 'spiel' && (
            <Field label="Kabine Gäste">
              <input
                className={inputClass}
                value={cabinGuest}
                maxLength={10}
                onChange={(e) => setCabinGuest(e.target.value)}
              />
            </Field>
          )}
          {isAdmin && (
            <label className="mt-6 flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={withBuffer}
                onChange={(e) => setWithBuffer(e.target.checked)}
              />
              Graues Kästchen davor (Kabine/Aufbau)
            </label>
          )}
        </div>
        {linkEvents && (
          <Field label="Termin im Kalender">
            <select
              className={inputClass}
              value={resolvedChoice}
              onChange={(e) => setEventChoice(e.target.value)}
            >
              <option value="neu">Neuen Termin anlegen</option>
              {(events.data ?? []).map((ev) => (
                <option key={ev.id} value={ev.id}>
                  Mit {toZoned(ev.starts_at).time} {eventLabel[ev.type]}
                  {ev.opponent ? ` gegen ${ev.opponent}` : ''} verknüpfen
                </option>
              ))}
            </select>
          </Field>
        )}
        {linkEvents && resolvedChoice === 'neu' && kind === 'spiel' && (
          <Field label="Terminart">
            <select
              className={inputClass}
              value={gameType}
              onChange={(e) => setGameType(e.target.value as EventType)}
            >
              {(['meisterschaft', 'freundschaftsspiel', 'turnier'] as const).map((t) => (
                <option key={t} value={t}>
                  {eventLabel[t]}
                </option>
              ))}
            </select>
          </Field>
        )}
        {existing && teamId && (events.data?.length ?? 0) > 0 && (
          <Field label="Termin verknüpfen">
            <select
              className={inputClass}
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
            >
              <option value="">automatisch (gleiche Zeit)</option>
              {events.data!.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {toZoned(ev.starts_at).time} {eventLabel[ev.type]}
                  {ev.opponent ? ` gegen ${ev.opponent}` : ''}
                </option>
              ))}
            </select>
          </Field>
        )}
        {isAdmin && !isOther && (
          <Field label="Notiz">
            <input
              className={inputClass}
              value={note}
              maxLength={200}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        )}
        {warning && (
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
            {team?.name} braucht für Spiele ein ganzes Feld. {fieldName(field)} ist nur eine Hälfte.
          </div>
        )}
        {!isAdmin && wishes.length > 0 && (
          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-800" role="alert">
            Für diesen Platz und Zeitraum ist bereits ein Wunsch hinterlegt ({whoText(wishes)}). Du
            kannst trotzdem eintragen – der Admin sieht beide.
          </p>
        )}
        {!isAdmin && shared.length > 0 && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-900" role="alert">
            <strong>Achtung:</strong> Das Feld ist in dieser Zeit schon von {whoText(shared)}{' '}
            belegt. Bitte sprich dich mit diesem Trainer ab.
          </p>
        )}
        {isAdmin && wishes.length > 0 && (
          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-800">
            Offene Wünsche in dieser Zeit: {whoText(wishes)}.
          </p>
        )}
        {isAdmin && shared.length > 0 && kind !== 'sperre' && (
          <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-900">
            Der Platz ist in dieser Zeit schon belegt (
            {[...new Set(shared.map((b) => b.teams?.name ?? 'Belegung'))].join(', ')}). Er wird
            geteilt (höchstens drei Mannschaften gleichzeitig).
          </p>
        )}
        <ErrorText>{error}</ErrorText>
        <div className="flex gap-2">
          <Button
            type="submit"
            disabled={busy || (needsTeam && !teamId) || (linkEvents && events.isLoading)}
          >
            {existing ? 'Speichern' : request ? 'Als Wunsch eintragen' : 'Buchen'}
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
        </div>
      </form>
    </Modal>
  )
}
