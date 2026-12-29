import { useMemo, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { TimeInput } from '../../components/ui/TimeInput'
import { todayZoned } from '../../lib/zonedTime'
import { SLOT_MINUTES } from '../fields/grid'
import type { EventInsert } from './api'
import { eventLabel, WEEKDAYS, type EventType } from './eventLabels'
import { generateSeries } from './recurrence'

interface Props {
  teamId: string
  /** Vorschlag für das Enddatum, z. B. Saisonende */
  defaultTo: string
  busy: boolean
  error?: string
  onSave: (rows: EventInsert[]) => void
  onCancel: () => void
}

/** Trainingsserie: Wochentage, Uhrzeit, Start- und Enddatum. */
export function SeriesForm({ teamId, defaultTo, busy, error, onSave, onCancel }: Props) {
  const [type, setType] = useState<EventType>('training')
  const [weekdays, setWeekdays] = useState<number[]>([])
  const [startTime, setStartTime] = useState('17:00')
  const [endTime, setEndTime] = useState('18:30')
  const [from, setFrom] = useState(todayZoned())
  const [to, setTo] = useState(defaultTo)
  const [location, setLocation] = useState('')

  const preview = useMemo(() => {
    try {
      if (weekdays.length === 0)
        return { dates: [], problem: 'Bitte mindestens einen Wochentag wählen.' }
      if (!from || !to) return { dates: [], problem: 'Bitte Start- und Enddatum angeben.' }
      if (from > to) return { dates: [], problem: 'Das Enddatum liegt vor dem Startdatum.' }
      return { dates: generateSeries({ weekdays, startTime, endTime, from, to }), problem: '' }
    } catch (e) {
      return { dates: [], problem: (e as Error).message }
    }
  }, [weekdays, startTime, endTime, from, to])

  function toggleDay(d: number) {
    setWeekdays((w) => (w.includes(d) ? w.filter((x) => x !== d) : [...w, d].sort()))
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (preview.problem || preview.dates.length === 0) return
    const seriesId = crypto.randomUUID()
    onSave(
      preview.dates.map((d) => ({
        team_id: teamId,
        type,
        starts_at: d.starts_at,
        ends_at: d.ends_at,
        location: location.trim() || null,
        series_id: seriesId,
      })),
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Field label="Terminart">
        <select
          className={inputClass}
          value={type}
          onChange={(e) => setType(e.target.value as EventType)}
        >
          <option value="training">{eventLabel.training}</option>
          <option value="hallentraining">{eventLabel.hallentraining}</option>
        </select>
      </Field>
      <fieldset>
        <legend className="mb-1 block text-sm font-medium">Wochentage</legend>
        <div className="flex flex-wrap gap-1.5">
          {WEEKDAYS.map((d) => {
            const on = weekdays.includes(d.value)
            return (
              <button
                key={d.value}
                type="button"
                aria-pressed={on}
                onClick={() => toggleDay(d.value)}
                className={`h-11 w-11 rounded-lg font-semibold ring-1 ${
                  on ? 'bg-primary text-white ring-primary' : 'bg-white ring-slate-300'
                }`}
              >
                {d.short}
              </button>
            )
          })}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Beginn">
          <TimeInput
            label="Beginn"
            stepMinutes={SLOT_MINUTES}
            required
            value={startTime}
            onChange={setStartTime}
          />
        </Field>
        <Field label="Ende">
          <TimeInput
            label="Ende"
            stepMinutes={SLOT_MINUTES}
            required
            value={endTime}
            onChange={setEndTime}
          />
        </Field>
        <Field label="Startdatum">
          <input
            type="date"
            required
            className={inputClass}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label="Enddatum">
          <input
            type="date"
            required
            className={inputClass}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
      </div>
      <Field label="Ort (optional)">
        <input
          className={inputClass}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </Field>
      {preview.problem ? (
        <ErrorText>{preview.problem}</ErrorText>
      ) : (
        <p className="text-sm text-slate-700" aria-live="polite">
          Es werden <strong>{preview.dates.length}</strong> Termine angelegt.
        </p>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !!preview.problem || preview.dates.length === 0}>
          Termine anlegen
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Abbrechen
        </Button>
      </div>
    </form>
  )
}
