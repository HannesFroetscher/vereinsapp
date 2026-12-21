import { Field, inputClass } from '../../components/ui/form'
import { EXTRA_PLACES, PLACE_PREFIX } from '../../config/club'
import { useBookings, useVenues } from './api'
import { occupied, toMin } from './grid'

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
}: {
  date: string
  startTime: string
  endTime: string
  value: string
  onChange: (fieldId: string) => void
}) {
  const venues = useVenues()
  const bookings = useBookings(date, date)
  const from = toMin(startTime || '00:00')
  const to = endTime ? toMin(endTime) : from + 90
  const busy = (fieldId: string) =>
    (bookings.data ?? []).filter(
      (b) => b.field_id === fieldId && occupied(b)[0] < to && occupied(b)[1] > from,
    ).length

  return (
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
  )
}
