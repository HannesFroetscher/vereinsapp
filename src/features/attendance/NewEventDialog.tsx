import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { toZoned } from '../../lib/zonedTime'
import { useSaveTrip } from '../buses/api'
import { bookingError, useSaveBookings } from '../fields/api'
import { DEFAULT_TRAINING_MINUTES, fromMin, toMin } from '../fields/grid'
import { useCreateEvents } from './api'
import { EventForm, type EventFormResult } from './EventForm'
import { isGame } from './eventLabels'

/**
 * „Neuer Termin“ (Termine einer Mannschaft und Kalender): legt den Termin an und bucht auf Wunsch
 * gleich einen Bus und einen Platz (Buchung mit `event_id`). Scheitert Bus oder Platz, bleibt der
 * Termin bestehen und der Dialog sagt, was fehlt.
 */
export function NewEventDialog({
  teams,
  defaultDate,
  onClose,
}: {
  /** Mannschaften, für die angelegt werden darf; bei mehreren erscheint eine Auswahl */
  teams: { id: string; name: string }[]
  defaultDate?: string
  onClose: () => void
}) {
  const [teamId, setTeamId] = useState(teams.length === 1 ? teams[0].id : '')
  const [teamError, setTeamError] = useState('')
  const [warnings, setWarnings] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const create = useCreateEvents()
  const saveTrip = useSaveTrip()
  const saveBookings = useSaveBookings()

  async function save(r: EventFormResult) {
    if (!teamId) {
      setTeamError('Bitte eine Mannschaft wählen.')
      return
    }
    setBusy(true)
    try {
      const [eventId] = await create.mutateAsync([{ ...r.values, team_id: teamId }])
      const problems: string[] = []
      if (r.bus && eventId) {
        try {
          await saveTrip.mutateAsync({
            bus_id: r.bus.busId,
            event_id: eventId,
            depart_at: r.bus.departAt,
            return_at: r.bus.returnAt,
            note: r.bus.note,
          })
        } catch (e) {
          problems.push(`Bus nicht gebucht: ${(e as Error).message}`)
        }
      }
      if (r.fieldId && eventId) {
        const start = toZoned(r.values.starts_at)
        const end = r.endTime || fromMin(toMin(start.time) + DEFAULT_TRAINING_MINUTES)
        const type = r.values.type
        try {
          await saveBookings.mutateAsync([
            {
              field_id: r.fieldId,
              date: start.date,
              start_time: start.time,
              end_time: end,
              team_id: teamId,
              kind: isGame(type)
                ? 'spiel'
                : type === 'training' || type === 'hallentraining'
                  ? 'training'
                  : 'sonstiges',
              with_buffer: true,
              event_id: eventId,
            },
          ])
        } catch (e) {
          problems.push(`Platz nicht gebucht: ${bookingError((e as Error).message)}`)
        }
      }
      if (problems.length) setWarnings(problems)
      else onClose()
    } catch {
      // Fehlermeldung zeigt das Formular (create.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Neuer Termin" onClose={onClose}>
      {warnings ? (
        <div className="space-y-3">
          <p className="font-semibold">Der Termin wurde gespeichert.</p>
          <ul
            role="alert"
            className="space-y-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <p className="text-sm text-slate-600">
            Bus und Platz kannst du in der Termin-Ansicht bzw. unter „Feldplan“ nachtragen.
          </p>
          <Button onClick={onClose}>Schließen</Button>
        </div>
      ) : (
        <>
          {teams.length > 1 && (
            <div className="mb-3">
              <Field label="Mannschaft">
                <select
                  className={inputClass}
                  value={teamId}
                  onChange={(e) => {
                    setTeamId(e.target.value)
                    setTeamError('')
                  }}
                >
                  <option value="">Bitte wählen …</option>
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          <EventForm
            busy={busy}
            error={teamError || create.error?.message}
            onCancel={onClose}
            allowBus
            allowField
            defaultDate={defaultDate}
            onSave={(r) => void save(r)}
          />
        </>
      )}
    </Modal>
  )
}
