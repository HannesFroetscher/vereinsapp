import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { useDeleteEvent, useUpdateEvent, type EventRow, type Scope } from './api'
import { EventForm } from './EventForm'

/** Termin bearbeiten oder löschen (bei Serien: nur diesen / diesen und alle folgenden). */
export function EventEditDialog({ event, onClose }: { event: EventRow; onClose: () => void }) {
  const update = useUpdateEvent()
  const del = useDeleteEvent()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteScope, setDeleteScope] = useState<Scope>('single')
  const isSeries = !!event.series_id

  return (
    <Modal title="Termin bearbeiten" onClose={onClose}>
      {!confirmDelete ? (
        <>
          <EventForm
            event={event}
            busy={update.isPending}
            error={update.error?.message}
            onCancel={onClose}
            onSave={(r) => update.mutate({ event, ...r }, { onSuccess: onClose })}
          />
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
