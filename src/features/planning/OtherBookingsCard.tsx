import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { addDays } from '../../lib/zonedTime'
import {
  bookingError,
  useBookings,
  useDeleteBooking,
  useSaveBookings,
  useVenues,
} from '../fields/api'
import { fromMin, OTHER_SUGGESTIONS, toMin } from '../fields/grid'
import { fmtDay } from './games'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const TIMES = Array.from({ length: (23 - 7) * 4 + 1 }, (_, i) => 7 * 60 + i * 15)

/**
 * Wochenplanung, Schritt 1: „Sonstiges“ (Trainingslager, JuniorCamp, externe Mannschaften …)
 * für mehrere Plätze und Tage auf einmal in den Feldplan eintragen. Die Einträge belegen den
 * Platz, die Trainingsverteilung in Schritt 3 lässt ihn dann frei.
 */
export function OtherBookingsCard({ monday }: { monday: string }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const venues = useVenues()
  const bookings = useBookings(days[0], days[6])
  const save = useSaveBookings()
  const del = useDeleteBooking()

  const [what, setWhat] = useState('')
  const [fieldIds, setFieldIds] = useState<string[]>([])
  const [dates, setDates] = useState<string[]>([])
  const [start, setStart] = useState(9 * 60)
  const [end, setEnd] = useState(17 * 60)
  const [formError, setFormError] = useState('')
  const [done, setDone] = useState('')

  const fieldLabel = (id: string) => {
    for (const v of venues.data ?? []) {
      const f = v.fields.find((x) => x.id === id)
      if (f) return `${v.name} · ${f.name}`
    }
    return 'Platz'
  }
  const others = (bookings.data ?? [])
    .filter((b) => b.kind === 'sonstiges' && !b.team_id)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.start_time.localeCompare(b.start_time) ||
        fieldLabel(a.field_id).localeCompare(fieldLabel(b.field_id)),
    )

  const toggle = (list: string[], set: (l: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  function submit(e: FormEvent) {
    e.preventDefault()
    setDone('')
    const text = what.trim()
    if (!text) return setFormError('Bitte angeben, was eingetragen wird.')
    if (!fieldIds.length) return setFormError('Bitte mindestens einen Platz wählen.')
    if (!dates.length) return setFormError('Bitte mindestens einen Tag wählen.')
    if (end <= start) return setFormError('Das Ende muss nach dem Beginn liegen.')
    setFormError('')
    const rows = dates.flatMap((date) =>
      fieldIds.map((field_id) => ({
        field_id,
        date,
        start_time: fromMin(start),
        end_time: fromMin(end),
        team_id: null,
        kind: 'sonstiges' as const,
        with_buffer: false,
        note: text,
      })),
    )
    save.mutate(rows, {
      onSuccess: () => {
        setDone(
          `${rows.length} ${rows.length === 1 ? 'Eintrag' : 'Einträge'} „${text}“ gespeichert.`,
        )
        setFieldIds([])
        setDates([])
      },
    })
  }

  return (
    <Card>
      <h2 className="mb-1 font-semibold">Sonstiges eintragen</h2>
      <p className="mb-3 text-sm text-slate-600">
        Trainingslager, JuniorCamp, externe Mannschaften usw. Belegt die gewählten Plätze an den
        gewählten Tagen; die Trainingsverteilung lässt sie dann frei.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Was wird eingetragen?">
          <input
            className={inputClass}
            value={what}
            list="planning-other-suggestions"
            onChange={(e) => setWhat(e.target.value)}
          />
          <datalist id="planning-other-suggestions">
            {OTHER_SUGGESTIONS.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </Field>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Plätze</legend>
          <div className="space-y-1">
            {(venues.data ?? []).map((v) => (
              <div key={v.id} className="flex flex-wrap items-center gap-1">
                <span className="w-16 text-xs font-bold uppercase text-primary">{v.name}</span>
                {v.fields.map((f) => {
                  const on = fieldIds.includes(f.id)
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(fieldIds, setFieldIds, f.id)}
                      className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${on ? 'bg-primary text-white' : 'bg-slate-100 text-slate-700'}`}
                    >
                      {f.name}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Tage</legend>
          <div className="flex flex-wrap gap-1">
            {days.map((d, i) => {
              const on = dates.includes(d)
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(dates, setDates, d)}
                  className={`min-h-11 min-w-11 rounded-lg px-2 font-semibold ${on ? 'bg-primary text-white' : 'bg-slate-100 text-slate-700'}`}
                >
                  {WEEKDAYS[i]} {d.slice(8, 10)}.
                </button>
              )
            })}
            <Button
              variant="ghost"
              className="text-sm"
              onClick={() => setDates(dates.length === 7 ? [] : days)}
            >
              {dates.length === 7 ? 'Keinen' : 'Ganze Woche'}
            </Button>
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Von">
            <select
              className={inputClass}
              value={start}
              onChange={(e) => setStart(Number(e.target.value))}
            >
              {TIMES.map((m) => (
                <option key={m} value={m}>
                  {fromMin(m)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Bis">
            <select
              className={inputClass}
              value={end}
              onChange={(e) => setEnd(Number(e.target.value))}
            >
              {TIMES.filter((m) => m > start).map((m) => (
                <option key={m} value={m}>
                  {fromMin(m)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <ErrorText>{formError || bookingError(save.error?.message)}</ErrorText>
        {done && (
          <p role="status" className="text-sm font-semibold text-green-700">
            {done}
          </p>
        )}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Speichert …' : 'Eintragen'}
        </Button>
      </form>

      {others.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-1 text-sm font-semibold">Sonstiges in dieser Woche</h3>
          <ErrorText>{del.error?.message}</ErrorText>
          <ul className="space-y-1">
            {others.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-1 text-sm"
              >
                <span className="flex-1">
                  {fmtDay(b.date)}, {fromMin(toMin(b.start_time))}–{fromMin(toMin(b.end_time))} ·{' '}
                  {fieldLabel(b.field_id)} · <strong>{b.note ?? 'Sonstiges'}</strong>
                </span>
                <Button
                  variant="ghost"
                  aria-label={`${b.note ?? 'Sonstiges'} am ${fmtDay(b.date)} auf ${fieldLabel(b.field_id)} löschen`}
                  disabled={del.isPending}
                  onClick={() => del.mutate([b.id])}
                >
                  ✕
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
