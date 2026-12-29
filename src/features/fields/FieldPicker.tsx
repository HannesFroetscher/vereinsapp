import { Field, inputClass } from '../../components/ui/form'
import { EXTRA_PLACES, PLACE_PREFIX } from '../../config/club'
import { addDays, weekdayOf } from '../../lib/zonedTime'
import { useAuth } from '../auth/useAuth'
import { trainerNames, useBookings, useOpenWeeks, useVenues, type BookingRow } from './api'
import { fieldAsRequest, occupied, partnerField, toMin } from './grid'
import { WholeFieldOption } from './WholeFieldOption'

const who = (rows: BookingRow[]) =>
  [
    ...new Set(
      rows.map((b) => {
        const name =
          b.teams?.name ?? (b.kind === 'sonstiges' ? (b.note ?? 'Sonstiges') : 'Belegung')
        const t = trainerNames(b)
        return t ? `${name} (Trainer: ${t})` : name
      }),
    ),
  ].join(', ')

/**
 * Auswahl „Platz (optional)“ beim Anlegen eines Termins. Zeigt je Platz, wie viele Buchungen sich
 * mit der gewählten Zeit überschneiden; ob gebucht werden darf, prüft die Datenbank.
 * Plätze „Ohne Feldplan“ (z. B. St. Leonhard) liefern `ort:<Name>` und werden nur als Ort gespeichert.
 */
export function FieldPicker({
  date,
  startTime,
  endTime,
  value,
  onChange,
  kind = 'training',
  whole,
  eventId,
  current,
}: {
  date: string
  startTime: string
  endTime: string
  value: string
  onChange: (fieldId: string) => void
  /** Trainings und Spiele buchen Trainer in freigegebenen Wochen fest, Sonstiges nur als Wunsch */
  kind?: 'training' | 'spiel' | 'sonstiges'
  /** Häkchen „Ganzes Feld“ bei einer Platzhälfte (fehlt = nicht anbieten) */
  whole?: { checked: boolean; needsWhole: boolean; onChange: (checked: boolean) => void }
  /** Beim Bearbeiten: eigene Buchungen dieses Termins nicht als Belegung zählen */
  eventId?: string
  /** Beim Bearbeiten: bisherige Platzbuchung des Termins (Hinweis „nur Wunsch“) */
  current?: { fieldId: string; isRequest: boolean; whole: boolean }
}) {
  const { isAdmin } = useAuth()
  const venues = useVenues()
  const bookings = useBookings(date, date)
  const monday = date ? addDays(date, 1 - weekdayOf(date)) : ''
  const openWeeks = useOpenWeeks(monday, monday)
  const weekOpen = openWeeks.data?.has(monday) ?? false
  const from = toMin(startTime || '00:00')
  const to = endTime ? toMin(endTime) : from + 90
  const overlapping = (fieldId: string) =>
    (bookings.data ?? []).filter(
      (b) =>
        b.field_id === fieldId &&
        (!eventId || b.event_id !== eventId) &&
        occupied(b)[0] < to &&
        occupied(b)[1] > from,
    )
  const busy = (fieldId: string) => overlapping(fieldId).filter((b) => !b.is_request).length
  const isField = !!value && !value.startsWith(PLACE_PREFIX)
  const fields = (venues.data ?? []).flatMap((v) => v.fields)
  const field = isField ? fields.find((f) => f.id === value) : undefined
  const partner = whole && isField ? partnerField(value, fields) : null
  const chosen = isField
    ? [...overlapping(value), ...(partner && whole?.checked ? overlapping(partner.id) : [])]
    : []
  const firm = chosen.filter((b) => !b.is_request)
  const wishes = chosen.filter((b) => b.is_request)
  const unchanged =
    !!current && current.fieldId === value && current.whole === (whole?.checked ?? false)
  const request =
    isField && !unchanged && !openWeeks.isLoading && fieldAsRequest(isAdmin, weekOpen, kind)

  return (
    <div>
      <Field label="Platz (optional)">
        <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">– kein Platz –</option>
          {(venues.data ?? []).map((v) => (
            <optgroup key={v.id} label={v.name}>
              {v.fields.map((f) => {
                const n = busy(f.id)
                return (
                  <option key={f.id} value={f.id}>
                    {f.name}
                    {n ? ` – belegt (${n})` : ''}
                    {n < 3 && overlapping(f.id).length > n ? ' – Wunsch vorhanden' : ''}
                  </option>
                )
              })}
            </optgroup>
          ))}
          <optgroup label="Ohne Feldplan">
            {EXTRA_PLACES.map((p) => (
              <option key={p} value={`${PLACE_PREFIX}${p}`}>
                {p}
              </option>
            ))}
          </optgroup>
        </select>
      </Field>
      {whole && field && partner && (
        <div className="mt-2">
          <WholeFieldOption
            field={field}
            partner={partner}
            needsWhole={whole.needsWhole}
            checked={whole.checked}
            onChange={whole.onChange}
          />
        </div>
      )}
      {unchanged && current?.isRequest && (
        <p className="mt-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-800">
          Dieser Platz ist bisher nur als <strong>Wunsch</strong> eingetragen (noch nicht vom Admin
          bestätigt).
        </p>
      )}
      {request && (
        <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
          {weekOpen
            ? 'Plätze für andere Termine als Training und Spiel vergibt der Admin.'
            : 'Die Feldbuchung für diesen Zeitraum ist noch nicht freigegeben.'}{' '}
          Der Platz wird als <strong>Wunsch</strong> eingetragen – der Admin bestätigt ihn.
        </p>
      )}
      {!isAdmin && isField && wishes.length > 0 && (
        <p className="mt-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-800" role="alert">
          Für diesen Platz und Zeitraum ist bereits ein Wunsch hinterlegt ({who(wishes)}). Du kannst
          trotzdem eintragen – der Admin sieht beide.
        </p>
      )}
      {!isAdmin && firm.length > 0 && (
        <p className="mt-2 rounded-lg bg-red-50 p-3 text-sm text-red-900" role="alert">
          <strong>Achtung:</strong> Das Feld ist in dieser Zeit schon von {who(firm)} belegt. Bitte
          sprich dich mit diesem Trainer ab.
        </p>
      )}
    </div>
  )
}
