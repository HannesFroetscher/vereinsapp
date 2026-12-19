import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { addDays, formatDate, toUtcIso } from '../../lib/zonedTime'
import { useDeleteWindow, useSaveWindows } from './api'
import { fromMin, SLOT_MINUTES, toMin, type FieldInfo, type Window } from './grid'

/** Admin: Zeitfenster zur Buchung durch Trainer freigeben (einmalig oder wöchentlich). */
export function WindowDialog({
  date,
  fieldId,
  start: initialStart,
  fields,
  existing,
  range,
  onClose,
}: {
  date: string
  fieldId: string
  start: number
  fields: FieldInfo[]
  /** Freigaben dieses Platzes an diesem Tag, die das angeklickte Kästchen enthalten */
  existing: Window[]
  range: [number, number]
  onClose: () => void
}) {
  const save = useSaveWindows()
  const del = useDeleteWindow()
  const [selected, setSelected] = useState<string[]>([fieldId])
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(Math.min(initialStart + 4 * 60, range[1]))
  const [until, setUntil] = useState('')

  const options: number[] = []
  for (let m = Math.min(range[0], 6 * 60); m <= Math.max(range[1], 23 * 60); m += SLOT_MINUTES)
    options.push(m)

  function submit() {
    const dates = [date]
    if (until) for (let d = addDays(date, 7); d <= until; d = addDays(d, 7)) dates.push(d)
    const rows = dates.flatMap((d) =>
      selected.map((f) => ({
        field_id: f,
        date: d,
        start_time: fromMin(start),
        end_time: fromMin(end),
      })),
    )
    save.mutate(rows, { onSuccess: onClose })
  }

  return (
    <Modal title="Zeitfenster freigeben" onClose={onClose}>
      {existing.length > 0 && (
        <div className="mb-4 space-y-2 rounded-lg bg-green-50 p-3 text-sm">
          {existing.map((w) => (
            <div key={w.id} className="flex items-center justify-between gap-2">
              <span>
                Freigegeben {fromMin(toMin(w.start_time))}–{fromMin(toMin(w.end_time))}
              </span>
              <Button
                variant="ghost"
                className="text-red-700"
                disabled={del.isPending}
                onClick={() => del.mutate(w.id, { onSuccess: onClose })}
              >
                Freigabe entfernen
              </Button>
            </div>
          ))}
        </div>
      )}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <p className="text-sm text-slate-600">
          Trainer können in freigegebenen, freien Kästchen selbst für ihre Mannschaft buchen.
        </p>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">Plätze</legend>
          <div className="grid grid-cols-2 gap-1">
            {fields.map((f) => (
              <label key={f.id} className="flex min-h-10 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selected.includes(f.id)}
                  onChange={(e) =>
                    setSelected((s) =>
                      e.target.checked ? [...s, f.id] : s.filter((x) => x !== f.id),
                    )
                  }
                />
                {f.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Von">
            <select
              className={inputClass}
              value={start}
              onChange={(e) => setStart(Number(e.target.value))}
            >
              {options.slice(0, -1).map((m) => (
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
              {options
                .filter((m) => m > start)
                .map((m) => (
                  <option key={m} value={m}>
                    {fromMin(m)}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        <Field
          label={`Jede Woche wiederholen bis (leer = nur ${formatDate(toUtcIso(date, '12:00'))})`}
        >
          <input
            type="date"
            className={inputClass}
            value={until}
            min={addDays(date, 7)}
            onChange={(e) => setUntil(e.target.value)}
          />
        </Field>
        <ErrorText>{save.error?.message ?? del.error?.message}</ErrorText>
        <div className="flex gap-2">
          <Button type="submit" disabled={save.isPending || selected.length === 0 || end <= start}>
            Freigeben
          </Button>
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
        </div>
      </form>
    </Modal>
  )
}
