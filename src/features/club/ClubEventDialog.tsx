import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { TimeInput } from '../../components/ui/TimeInput'
import { Modal } from '../../components/ui/Modal'
import { toUtcIso, toZoned } from '../../lib/zonedTime'
import { SLOT_MINUTES } from '../fields/grid'
import {
  clubKindLabel,
  useDeleteClubEvent,
  useSaveClubEvent,
  type ClubEvent,
  type ClubEventKind,
} from './api'

/** Vereinstermin anlegen oder bearbeiten (nur Admin). */
export function ClubEventDialog({
  date,
  event,
  onClose,
}: {
  date: string
  event?: ClubEvent
  onClose: () => void
}) {
  const save = useSaveClubEvent()
  const del = useDeleteClubEvent()
  const start = event ? toZoned(event.starts_at) : null
  const end = event?.ends_at ? toZoned(event.ends_at) : null
  const [title, setTitle] = useState(event?.title ?? '')
  const [kind, setKind] = useState<ClubEventKind>(event?.kind ?? 'sitzung')
  const [day, setDay] = useState(start?.date ?? date)
  const [from, setFrom] = useState(start?.time ?? '19:00')
  const [to, setTo] = useState(end?.time ?? '')
  const [location, setLocation] = useState(event?.location ?? '')
  const [note, setNote] = useState(event?.note ?? '')
  const [important, setImportant] = useState(event?.important ?? false)
  const [confirm, setConfirm] = useState(false)
  const endBeforeStart = !!to && to <= from
  const valid = title.trim() !== '' && !!day && !!from && !endBeforeStart

  return (
    <Modal title={event ? 'Vereinstermin bearbeiten' : 'Vereinstermin eintragen'} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          save.mutate(
            {
              id: event?.id,
              title: title.trim(),
              kind,
              starts_at: toUtcIso(day, from),
              ends_at: to ? toUtcIso(day, to) : null,
              location: location.trim() || null,
              note: note.trim() || null,
              important,
            },
            { onSuccess: onClose },
          )
        }}
      >
        <Field label="Titel">
          <input
            className={inputClass}
            value={title}
            maxLength={120}
            required
            onChange={(e) => setTitle(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Art">
            <select
              className={inputClass}
              value={kind}
              onChange={(e) => setKind(e.target.value as ClubEventKind)}
            >
              {Object.entries(clubKindLabel).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Datum">
            <input
              type="date"
              className={inputClass}
              value={day}
              required
              onChange={(e) => setDay(e.target.value)}
            />
          </Field>
          <Field label="Beginn">
            <TimeInput
              label="Beginn"
              stepMinutes={SLOT_MINUTES}
              required
              value={from}
              onChange={setFrom}
            />
          </Field>
          <Field label="Ende (optional)">
            <TimeInput label="Ende" stepMinutes={SLOT_MINUTES} value={to} onChange={setTo} />
          </Field>
        </div>
        <Field label="Ort">
          <input
            className={inputClass}
            value={location}
            maxLength={120}
            onChange={(e) => setLocation(e.target.value)}
          />
        </Field>
        <Field label="Notiz">
          <textarea
            className={inputClass}
            rows={3}
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={important}
            onChange={(e) => setImportant(e.target.checked)}
          />
          Wichtig – auf der Startseite unter „Demnächst“ zeigen
        </label>
        {endBeforeStart && <ErrorText>Das Ende muss nach dem Beginn liegen.</ErrorText>}
        <ErrorText>{save.error?.message ?? del.error?.message}</ErrorText>
        <div className="flex flex-wrap justify-end gap-2">
          {event &&
            (confirm ? (
              <Button
                variant="danger"
                disabled={del.isPending}
                onClick={() => del.mutate(event.id, { onSuccess: onClose })}
              >
                Wirklich löschen
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => setConfirm(true)}>
                Löschen
              </Button>
            ))}
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" disabled={!valid || save.isPending}>
            Speichern
          </Button>
        </div>
      </form>
    </Modal>
  )
}
