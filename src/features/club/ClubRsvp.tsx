import { useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { formatDateTime } from '../../lib/zonedTime'
import { useClubResponseLog, useClubResponses, useSetClubResponse, type RsvpStatus } from './api'

const statusLabel = (s: RsvpStatus | null) =>
  s === 'zusage' ? 'Zusage' : s === 'absage' ? 'Absage' : 'keine Rückmeldung'

/** Zusagen/Absagen zu einem Vereinstermin; nochmal tippen nimmt die eigene Rückmeldung zurück. */
export function ClubRsvp({ eventId, past }: { eventId: string; past: boolean }) {
  const { state, isAdmin } = useAuth()
  const userId = state.status === 'signedIn' ? state.session.user.id : null
  const responses = useClubResponses(eventId)
  const set = useSetClubResponse(eventId)
  const [showNames, setShowNames] = useState(false)
  const log = useClubResponseLog(eventId, isAdmin && showNames)
  // Admin: wer hat seine Entscheidung geändert (Eintrag mit vorherigem Stand)
  const changes = (log.data ?? []).filter((c) => c.old_status !== null)
  const list = responses.data ?? []
  const mine = list.find((r) => r.user_id === userId)?.status ?? null
  const yes = list.filter((r) => r.status === 'zusage')
  const no = list.filter((r) => r.status === 'absage')

  const choice = (status: RsvpStatus, label: string, active: string) => (
    <button
      type="button"
      aria-pressed={mine === status}
      disabled={past || !userId || set.isPending}
      onClick={() => userId && set.mutate({ userId, status: mine === status ? null : status })}
      className={`inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold ring-1 disabled:opacity-60 ${
        mine === status ? active : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="mt-2">
      <div className="flex flex-wrap items-center gap-2">
        {choice('zusage', '✓ Zusage', 'bg-green-600 text-white ring-green-600')}
        {choice('absage', '✗ Absage', 'bg-red-600 text-white ring-red-600')}
        {list.length > 0 && (
          <button
            type="button"
            className="min-h-10 text-sm text-primary underline"
            aria-expanded={showNames}
            onClick={() => setShowNames(!showNames)}
          >
            {yes.length} {yes.length === 1 ? 'Zusage' : 'Zusagen'} · {no.length}{' '}
            {no.length === 1 ? 'Absage' : 'Absagen'}
          </button>
        )}
      </div>
      {set.error && <p className="mt-1 text-sm text-red-700">{set.error.message}</p>}
      {showNames && (
        <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <p className="font-semibold text-green-700">Zusagen</p>
            <p className="text-slate-700">{yes.map((r) => r.name).join(', ') || '–'}</p>
          </div>
          <div>
            <p className="font-semibold text-red-700">Absagen</p>
            <p className="text-slate-700">{no.map((r) => r.name).join(', ') || '–'}</p>
          </div>
        </div>
      )}
      {showNames && isAdmin && changes.length > 0 && (
        <div className="mt-2 text-sm">
          <p className="font-semibold text-amber-800">Geänderte Rückmeldungen</p>
          <ul className="text-slate-700">
            {changes.map((c) => (
              <li key={c.id}>
                {c.name}: {statusLabel(c.old_status)} → {statusLabel(c.new_status)} (
                {formatDateTime(c.changed_at)})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
