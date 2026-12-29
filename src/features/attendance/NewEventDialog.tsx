import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Button } from '../../components/ui/Button'
import { Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { toZoned } from '../../lib/zonedTime'
import { useSaveTrip } from '../buses/api'
import { useAuth } from '../auth/useAuth'
import { bookingError, isWeekOpen, useSaveBookings } from '../fields/api'
import {
  DEFAULT_TRAINING_MINUTES,
  fieldAsRequest,
  fromMin,
  toMin,
  type FieldNeed,
} from '../fields/grid'
import { useTeam } from '../teams/api'
import { useCreateEvents } from './api'
import { EventForm, type EventFormResult } from './EventForm'
import { bookingKind } from './eventLabels'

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
  const team = useTeam(teamId || undefined)
  const [teamError, setTeamError] = useState('')
  const [warnings, setWarnings] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const create = useCreateEvents()
  const saveTrip = useSaveTrip()
  const saveBookings = useSaveBookings()
  const qc = useQueryClient()
  const { isAdmin } = useAuth()
  const [requested, setRequested] = useState(false)

  async function save(r: EventFormResult) {
    if (!teamId) {
      setTeamError('Bitte eine Mannschaft wählen.')
      return
    }
    setBusy(true)
    try {
      const [eventId] = await create.mutateAsync([{ ...r.values, team_id: teamId }])
      const problems: string[] = []
      let asked = false
      if (r.bus && eventId) {
        // mehrere Busse: je Bus eine Fahrt mit gleicher Abfahrt und Rückkehr
        for (const busId of r.bus.busIds) {
          try {
            await saveTrip.mutateAsync({
              bus_id: busId,
              event_id: eventId,
              depart_at: r.bus.departAt,
              return_at: r.bus.returnAt,
              note: r.bus.note,
            })
          } catch (e) {
            problems.push(`Bus nicht gebucht: ${(e as Error).message}`)
          }
        }
      }
      if (r.veo && eventId) {
        const res = await supabase.from('camera_reservations').insert({ event_id: eventId })
        if (res.error) problems.push(`Veo-Kamera nicht reserviert: ${res.error.message}`)
        void qc.invalidateQueries({ queryKey: ['camera'] })
      }
      if (r.fieldId && eventId) {
        const start = toZoned(r.values.starts_at)
        const end = r.endTime || fromMin(toMin(start.time) + DEFAULT_TRAINING_MINUTES)
        const kind = bookingKind(r.values.type)
        try {
          // Trainer: in nicht freigegebenen Wochen (und für Sonstiges) nur als Wunsch
          const asRequest = fieldAsRequest(isAdmin, isAdmin || (await isWeekOpen(start.date)), kind)
          // ganzes Feld: beide Hälften gemeinsam (scheitert eine, wird keine gebucht)
          const fieldIds = r.partnerFieldId ? [r.fieldId, r.partnerFieldId] : [r.fieldId]
          await saveBookings.mutateAsync(
            fieldIds.map((field_id) => ({
              field_id,
              date: start.date,
              start_time: start.time,
              end_time: end,
              team_id: teamId,
              kind,
              with_buffer: true,
              event_id: eventId,
              is_request: asRequest,
            })),
          )
          asked = asRequest
        } catch (e) {
          problems.push(`Platz nicht gebucht: ${bookingError((e as Error).message)}`)
        }
      }
      if (problems.length) setWarnings(problems)
      else if (asked) setRequested(true)
      else onClose()
    } catch {
      // Fehlermeldung zeigt das Formular (create.error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Neuer Termin" onClose={onClose}>
      {requested ? (
        <div className="space-y-3">
          <p className="font-semibold">Der Termin wurde gespeichert.</p>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
            Der Platz ist als <strong>Wunsch</strong> eingetragen. Der Admin bestätigt ihn; bis
            dahin steht er im Feldplan gestrichelt.
          </p>
          <Button onClick={onClose}>Schließen</Button>
        </div>
      ) : warnings ? (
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
            Bus, Kamera und Platz kannst du in der Termin-Ansicht bzw. unter „Feldplan“ nachtragen.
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
            fieldNeed={team.data?.field_need as FieldNeed | undefined}
            defaultDate={defaultDate}
            onSave={(r) => void save(r)}
          />
        </>
      )}
    </Modal>
  )
}
