import { useState } from 'react'
import { PLACE_PREFIX } from '../../config/club'
import { toZoned } from '../../lib/zonedTime'
import { bookingError, useBookings, useChangeEventField, useVenues } from '../fields/api'
import { partnerField, type FieldNeed } from '../fields/grid'
import { Button } from '../../components/ui/Button'
import { ErrorText } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { EventBusInfo } from '../buses/EventBusInfo'
import { useCameraConflict, useCameraReservations, useSetCamera } from '../camera/api'
import { useTeam } from '../teams/api'
import { busPossible } from './eventLabels'
import { useDeleteEvent, useUpdateEvent, type EventRow, type Scope } from './api'
import { EventForm, type EventFormResult } from './EventForm'

/** Termin bearbeiten oder löschen (bei Serien: nur diesen / diesen und alle folgenden). */
export function EventEditDialog({ event, onClose }: { event: EventRow; onClose: () => void }) {
  const update = useUpdateEvent()
  const del = useDeleteEvent()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteScope, setDeleteScope] = useState<Scope>('single')
  const isSeries = !!event.series_id
  const team = useTeam(event.team_id)
  const showBus = busPossible(event.type, event.is_home)
  const camera = useCameraReservations()
  const currentVeo = camera.data?.has(event.id) ?? false
  const veoConflict = useCameraConflict(event.id, !camera.isLoading && !currentVeo)
  const setCamera = useSetCamera()
  const changeField = useChangeEventField()
  const venues = useVenues()
  const day = toZoned(event.starts_at).date
  const bookings = useBookings(day, day)
  const linked = (bookings.data ?? []).filter((b) => b.event_id === event.id)
  const currentPartner = linked[0]
    ? partnerField(
        linked[0].field_id,
        (venues.data ?? []).flatMap((v) => v.fields),
      )
    : null
  const currentField = linked[0]
    ? {
        fieldId: linked[0].field_id,
        isRequest: linked.some((b) => b.is_request),
        whole: linked.some((b) => b.field_id === currentPartner?.id),
      }
    : null
  const labelOf = (fieldId: string) => {
    for (const v of venues.data ?? []) {
      const f = v.fields.find((x) => x.id === fieldId)
      if (f) return `${v.name} · ${f.name}`
    }
    return null
  }

  async function save(r: EventFormResult) {
    const choice = r.fieldChoice
    const before = currentField?.fieldId ?? ''
    const whole = !!r.partnerFieldId
    // Platz (oder halbes/ganzes Feld) geändert? (`ort:…` = Ort ohne Feldplan → Buchung entfernen)
    const target =
      choice === undefined || (choice === before && whole === (currentField?.whole ?? false))
        ? undefined
        : choice && !choice.startsWith(PLACE_PREFIX)
          ? choice
          : null
    const values = { ...r.values }
    // automatisch eingetragener Ort des alten Platzes passt nicht mehr
    if (target !== undefined && before && values.location === labelOf(before))
      values.location = null
    try {
      await update.mutateAsync({ event, ...r, values })
      if (target !== undefined && (target !== null || linked.length > 0))
        await changeField.mutateAsync({
          eventId: event.id,
          fieldId: target,
          wholeField: whole,
        })
      // Kamera nach dem Speichern (neue Zeit) reservieren bzw. freigeben
      if (r.veo !== undefined && r.veo !== currentVeo)
        await setCamera.mutateAsync({ eventId: event.id, on: r.veo })
      onClose()
    } catch {
      // Meldung zeigt das Formular
    }
  }

  return (
    <Modal title="Termin bearbeiten" onClose={onClose}>
      {!confirmDelete ? (
        <>
          {bookings.isLoading || venues.isLoading || camera.isLoading || team.isLoading ? null : (
            <EventForm
              event={event}
              busy={update.isPending || changeField.isPending || setCamera.isPending}
              error={
                update.error?.message ??
                (changeField.error
                  ? `Termin gespeichert, Platz nicht geändert: ${bookingError(changeField.error.message)}`
                  : setCamera.error
                    ? `Termin gespeichert, Kamera nicht geändert: ${setCamera.error.message}`
                    : undefined)
              }
              currentVeo={currentVeo}
              veoConflict={veoConflict.data ?? null}
              currentField={currentField}
              fieldNeed={team.data?.field_need as FieldNeed | undefined}
              onCancel={onClose}
              onSave={(r) => void save(r)}
            />
          )}
          {showBus && (
            <section aria-label="Bus" className="mt-4">
              <p className="text-xs text-slate-500">Änderungen am Bus werden sofort gespeichert.</p>
              <EventBusInfo event={event} teamName={team.data?.name ?? ''} canBook />
            </section>
          )}
          <hr className="my-4 border-slate-200" />
          <Button variant="ghost" className="text-red-700" onClick={() => setConfirmDelete(true)}>
            Termin löschen …
          </Button>
        </>
      ) : (
        <div className="space-y-3">
          <p>Die Präsenzen und die Platzbuchung dieses Termins werden ebenfalls gelöscht.</p>
          {isSeries && (
            <fieldset className="rounded-lg bg-slate-50 p-3">
              <legend className="sr-only">Umfang</legend>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="delete-scope"
                  checked={deleteScope === 'single'}
                  onChange={() => setDeleteScope('single')}
                />
                Nur diesen Termin löschen
              </label>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="delete-scope"
                  checked={deleteScope === 'following'}
                  onChange={() => setDeleteScope('following')}
                />
                Diesen und alle folgenden der Serie löschen
              </label>
            </fieldset>
          )}
          <ErrorText>{del.error?.message}</ErrorText>
          <div className="flex gap-2">
            <Button
              variant="danger"
              disabled={del.isPending}
              onClick={() => del.mutate({ event, scope: deleteScope }, { onSuccess: onClose })}
            >
              Endgültig löschen
            </Button>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              Zurück
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
