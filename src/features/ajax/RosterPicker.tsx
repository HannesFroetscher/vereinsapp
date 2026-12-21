import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Field, inputClass } from '../../components/ui/form'
import { useAuth } from '../auth/useAuth'
import { useMyTeamIds, usePlayers, useTeams } from '../teams/api'
import { groupSquad } from '../teams/sortPlayers'
import { shortNames } from './names'

/**
 * Spieler aus einem Mannschaftskader auswählen und Nummern vergeben: der Reihe nach, je Spieler
 * direkt (tauscht) oder zufällig. Kurznamen „Max M.“.
 */
export function RosterPicker({ onApply }: { onApply: (names: string[]) => void }) {
  const { teams } = useTeams()
  const { isAdmin } = useAuth()
  const myIds = useMyTeamIds().data ?? []
  // Trainer: nur eigene Mannschaften; Admins: eigene zuerst, dann alle übrigen
  const sorted = [
    ...teams.filter((t) => myIds.includes(t.id)),
    ...(isAdmin ? teams.filter((t) => !myIds.includes(t.id)) : []),
  ]
  const [teamId, setTeamId] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const players = usePlayers(teamId || undefined)
  const squad = groupSquad((players.data ?? []).filter((p) => p.is_active)).players
  const labels = shortNames(squad)
  // picked[i] = Spieler mit Nummer i + 1
  const toggle = (id: string) =>
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])
  /** Nummer direkt zuweisen: tauscht mit dem Spieler, der sie bisher hatte. */
  const setNumber = (id: string, index: number) => {
    const next = [...picked]
    const from = next.indexOf(id)
    ;[next[from], next[index]] = [next[index], next[from]]
    setPicked(next)
  }
  const shuffle = () => {
    const next = [...picked]
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[next[i], next[j]] = [next[j], next[i]]
    }
    setPicked(next)
  }

  return (
    <div className="mt-2 rounded-lg bg-slate-50 p-3">
      <Field label="Aus Mannschaftskader">
        <select
          className={inputClass}
          value={teamId}
          onChange={(e) => {
            setTeamId(e.target.value)
            setPicked([])
          }}
        >
          <option value="">Mannschaft wählen …</option>
          {sorted.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </Field>
      {sorted.length === 0 && (
        <p className="mt-2 text-sm text-slate-600">Dir ist noch keine Mannschaft zugeordnet.</p>
      )}
      {teamId && players.isLoading && <p className="mt-2 text-sm">Kader wird geladen …</p>}
      {teamId && !players.isLoading && squad.length === 0 && (
        <p className="mt-2 text-sm text-slate-600">Keine aktiven Spieler im Kader.</p>
      )}
      {squad.length > 0 && (
        <>
          <div className="mt-2 flex gap-2">
            <Button
              variant="ghost"
              onClick={() =>
                setPicked([
                  ...picked,
                  ...squad.map((p) => p.id).filter((id) => !picked.includes(id)),
                ])
              }
            >
              Alle
            </Button>
            <Button variant="ghost" onClick={() => setPicked([])}>
              Keine
            </Button>
          </div>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {squad.map((p, i) => (
              <li key={p.id}>
                <label className="flex min-h-10 flex-1 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.includes(p.id)}
                    onChange={() => toggle(p.id)}
                  />
                  <span className="flex-1">{labels[i]}</span>
                </label>
                {picked.includes(p.id) && (
                  <select
                    aria-label={`Nummer für ${labels[i]}`}
                    className="h-9 rounded-lg border border-slate-300 px-1 text-sm"
                    value={picked.indexOf(p.id)}
                    onChange={(e) => setNumber(p.id, Number(e.target.value))}
                  >
                    {picked.map((_, n) => (
                      <option key={n} value={n}>
                        Nr. {n + 1}
                      </option>
                    ))}
                  </select>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">
            Nummern: in der Reihenfolge des Anhakens, direkt je Spieler wählbar oder zufällig.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="secondary" disabled={picked.length < 2} onClick={shuffle}>
              🎲 Nummern zufällig
            </Button>
            <Button
              disabled={!picked.length}
              onClick={() =>
                onApply(picked.map((id) => labels[squad.findIndex((p) => p.id === id)]))
              }
            >
              {picked.length} Spieler übernehmen
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
