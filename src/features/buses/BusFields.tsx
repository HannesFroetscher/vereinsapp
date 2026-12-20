import { Field, inputClass } from '../../components/ui/form'
import { addDays, toUtcIso } from '../../lib/zonedTime'
import { fromMin, toMin } from '../fields/grid'
import { useBuses, useBusTrips } from './api'
import { busBusy, type BusChoice } from './trips'

const clamp = (m: number) => Math.min(Math.max(m, 0), 23 * 60 + 45)

/** Abschnitt „Bus buchen“ im Formular für neue Termine. `value` null = kein Bus. */
export function BusFields({
  date,
  startTime,
  value,
  onChange,
}: {
  date: string
  startTime: string
  value: BusChoice | null
  onChange: (v: BusChoice | null) => void
}) {
  const buses = useBuses()
  const trips = useBusTrips(
    toUtcIso(addDays(date, -1), '00:00'),
    toUtcIso(addDays(date, 2), '00:00'),
  )
  const busyOf = (id: string, b: BusChoice) =>
    busBusy(
      id,
      toUtcIso(date, b.depart),
      toUtcIso(b.returnNextDay ? addDays(date, 1) : date, b.back),
      trips.data ?? [],
    )

  if (!value) {
    return (
      <label className="flex min-h-11 items-center gap-2 rounded-lg bg-slate-50 px-3">
        <input
          type="checkbox"
          className="h-5 w-5"
          checked={false}
          onChange={() => {
            const start = startTime ? toMin(startTime) : 9 * 60
            const draft: BusChoice = {
              busId: '',
              depart: fromMin(clamp(start - 60)),
              back: fromMin(clamp(start + 4 * 60)),
              returnNextDay: false,
              note: '',
            }
            const free = (buses.data ?? []).find((b) => !busyOf(b.id, draft))
            onChange({ ...draft, busId: free?.id ?? '' })
          }}
        />
        🚌 Bus buchen
      </label>
    )
  }
  const set = (patch: Partial<BusChoice>) => onChange({ ...value, ...patch })
  const conflict = value.busId ? busyOf(value.busId, value) : undefined
  return (
    <fieldset className="space-y-3 rounded-lg bg-slate-50 p-3">
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" className="h-5 w-5" checked onChange={() => onChange(null)} />
        🚌 Bus buchen
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Bus">
          <select
            className={inputClass}
            value={value.busId}
            onChange={(e) => set({ busId: e.target.value })}
          >
            <option value="">– wählen –</option>
            {(buses.data ?? []).map((b) => {
              const busy = busyOf(b.id, value)
              return (
                <option key={b.id} value={b.id} disabled={!!busy}>
                  {b.name}
                  {b.seats ? ` (${b.seats} Plätze)` : ''}
                  {busy ? ' – unterwegs' : ''}
                </option>
              )
            })}
          </select>
        </Field>
        <Field label="Abfahrt">
          <input
            type="time"
            className={inputClass}
            value={value.depart}
            onChange={(e) => e.target.value && set({ depart: e.target.value })}
          />
        </Field>
        <Field label="Rückkehr">
          <input
            type="time"
            className={inputClass}
            value={value.back}
            onChange={(e) => e.target.value && set({ back: e.target.value })}
          />
        </Field>
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={value.returnNextDay}
          onChange={(e) => set({ returnNextDay: e.target.checked })}
        />
        Rückkehr erst am nächsten Tag
      </label>
      <Field label="Notiz zum Bus (z. B. Treffpunkt)">
        <input
          className={inputClass}
          value={value.note}
          maxLength={300}
          onChange={(e) => set({ note: e.target.value })}
        />
      </Field>
      {conflict && (
        <p role="alert" className="text-sm text-red-700">
          Dieser Bus ist in der Zeit schon unterwegs.
        </p>
      )}
    </fieldset>
  )
}
