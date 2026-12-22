import { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { canEditTeam } from '../teams/canEditTeam'
import { useMyTeamIds } from '../teams/api'
import type { EventRow } from './api'
import { EventEditDialog } from './EventEditDialog'

/**
 * Stift-Knopf „Bearbeiten“ neben einem Termin (Start, Kalender): öffnet `EventEditDialog`.
 * Erscheint nur für Trainer der Mannschaft und Admins.
 */
export function EditEventButton({ event }: { event: EventRow & { teams?: unknown } }) {
  const { isAdmin } = useAuth()
  const myIds = useMyTeamIds().data
  const [open, setOpen] = useState(false)
  if (!canEditTeam(event.team_id, myIds ?? [], isAdmin)) return null
  const { teams: _t, ...row } = event
  return (
    <>
      <button
        type="button"
        aria-label="Termin bearbeiten oder löschen"
        title="Bearbeiten / Löschen"
        onClick={() => setOpen(true)}
        className="flex h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary/10"
      >
        <span aria-hidden="true" className="text-xl">
          ✎
        </span>
        <span className="hidden sm:inline">Bearbeiten</span>
      </button>
      {open && <EventEditDialog event={row as EventRow} onClose={() => setOpen(false)} />}
    </>
  )
}
