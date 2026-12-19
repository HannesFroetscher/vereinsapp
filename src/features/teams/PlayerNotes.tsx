import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, inputClass } from '../../components/ui/form'
import { formatDate } from '../../lib/zonedTime'
import { useAuth } from '../auth/useAuth'
import { useDeleteNote, usePlayerNotes, useSaveNote, type PlayerNote } from './api'

const MAX = 2000

/** Notizen zu einem Spieler – nur für Trainer der Mannschaft und Admins (RLS). */
export function PlayerNotes({ playerId }: { playerId: string }) {
  const { state, isAdmin } = useAuth()
  const userId = state.status === 'signedIn' ? state.session.user.id : null
  const notes = usePlayerNotes(playerId, true)
  const save = useSaveNote(playerId)
  const del = useDeleteNote(playerId)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null)

  const mayChange = (n: PlayerNote) => isAdmin || n.created_by === userId

  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Notizen</h2>
      <Card className="mb-3">
        <label htmlFor="new-note" className="sr-only">
          Neue Notiz
        </label>
        <textarea
          id="new-note"
          className={inputClass}
          rows={3}
          maxLength={MAX}
          placeholder="Neue Notiz …"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <p className="mt-1 text-xs text-slate-500">
          Sichtbar nur für die Trainer dieser Mannschaft. Bitte keine Gesundheitsdaten eintragen.
        </p>
        <ErrorText>{save.error?.message}</ErrorText>
        <Button
          className="mt-2"
          disabled={!draft.trim() || save.isPending}
          onClick={() => save.mutate({ body: draft.trim() }, { onSuccess: () => setDraft('') })}
        >
          Notiz speichern
        </Button>
      </Card>
      {notes.data?.length === 0 && <p className="text-sm text-slate-600">Noch keine Notizen.</p>}
      <ul className="space-y-2">
        {notes.data?.map((n) => (
          <li key={n.id}>
            <Card>
              <p className="mb-1 text-xs text-slate-500">
                {formatDate(n.created_at)} · {n.profiles?.full_name || 'Unbekannt'}
                {n.updated_at !== n.created_at && ' · bearbeitet'}
              </p>
              {editing?.id === n.id ? (
                <>
                  <label htmlFor={`edit-${n.id}`} className="sr-only">
                    Notiz bearbeiten
                  </label>
                  <textarea
                    id={`edit-${n.id}`}
                    className={inputClass}
                    rows={3}
                    maxLength={MAX}
                    value={editing.body}
                    onChange={(e) => setEditing({ id: n.id, body: e.target.value })}
                  />
                  <div className="mt-2 flex gap-2">
                    <Button
                      disabled={!editing.body.trim() || save.isPending}
                      onClick={() =>
                        save.mutate(
                          { id: n.id, body: editing.body.trim() },
                          { onSuccess: () => setEditing(null) },
                        )
                      }
                    >
                      Speichern
                    </Button>
                    <Button variant="secondary" onClick={() => setEditing(null)}>
                      Abbrechen
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="whitespace-pre-wrap">{n.body}</p>
                  {mayChange(n) && (
                    <div className="mt-1 flex gap-1">
                      <Button
                        variant="ghost"
                        onClick={() => setEditing({ id: n.id, body: n.body })}
                      >
                        Bearbeiten
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-red-700"
                        onClick={() => {
                          if (window.confirm('Notiz wirklich löschen?')) del.mutate(n.id)
                        }}
                      >
                        Löschen
                      </Button>
                    </div>
                  )}
                </>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
