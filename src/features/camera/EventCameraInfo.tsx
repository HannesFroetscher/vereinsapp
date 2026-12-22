import { useCameraConflict, useCameraReservations, useSetCamera } from './api'

/**
 * Bereich „Veo-Kamera“ in der Termin-Ansicht von Spielen: zeigt, ob die Kamera für dieses Spiel
 * reserviert ist, und lässt Trainer der Mannschaft und Admins reservieren oder freigeben.
 */
export function EventCameraInfo({ eventId, canEdit }: { eventId: string; canEdit: boolean }) {
  const reservations = useCameraReservations()
  const reserved = reservations.data?.has(eventId) ?? false
  const conflict = useCameraConflict(eventId, !reservations.isLoading && !reserved)
  const set = useSetCamera()
  if (reservations.isLoading) return null
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 rounded-lg bg-white p-3 text-sm ring-1 ring-slate-200">
      <span className="font-semibold">🎥 Veo-Kamera: </span>
      {reserved ? (
        <span className="text-green-800">für dieses Spiel reserviert</span>
      ) : conflict.data ? (
        <span className="text-slate-600">zu dieser Zeit schon vergeben ({conflict.data})</span>
      ) : (
        <span className="text-slate-600">nicht reserviert</span>
      )}
      {canEdit && (reserved || !conflict.data) && (
        <button
          type="button"
          className="min-h-9 px-1 font-semibold text-primary underline"
          disabled={set.isPending || conflict.isLoading}
          onClick={() => set.mutate({ eventId, on: !reserved })}
        >
          {reserved ? 'Freigeben' : 'Reservieren'}
        </button>
      )}
      {set.error && <p className="w-full text-red-700">{set.error.message}</p>}
    </div>
  )
}
