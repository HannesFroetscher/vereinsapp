import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Field, inputClass } from '../../components/ui/form'
import { useMyTeamIds, usePlayers, useTeams } from '../teams/api'
import { groupSquad } from '../teams/sortPlayers'
import { shortNames } from './names'

/**
 * Spieler aus einem Mannschaftskader auswählen; die Auswahl bekommt der Reihe nach die Nummern
 * 1, 2, 3 … (Kurznamen „Max M.“).
 */
export function RosterPicker({ onApply }: { onApply: (names: string[]) => void }) {
  const { teams } = useTeams()
  const myIds = useMyTeamIds().data ?? []
  const sorted = [
    ...teams.filter((t) => myIds.includes(t.id)),
    ...teams.filter((t) => !myIds.includes(t.id)),
  ]
  const [teamId, setTeamId] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const players = usePlayers(teamId || undefined)
  const squad = groupSquad((players.data ?? []).filter((p) => p.is_active)).players
  const labels = shortNames(squad)
  const toggle = (id: string) =>
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id])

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
      {teamId && players.isLoading && <p className="mt-2 text-sm">Kader wird geladen …</p>}
      {teamId && !players.isLoading && squad.length === 0 && (
        <p className="mt-2 text-sm text-slate-600">Keine aktiven Spieler im Kader.</p>
      )}
      {squad.length > 0 && (
        <>
          <div className="mt-2 flex gap-2">
            <Button variant="ghost" onClick={() => setPicked(squad.map((p) => p.id))}>
              Alle
            </Button>
            <Button variant="ghost" onClick={() => setPicked([])}>
              Keine
            </Button>
          </div>
          <ul className="mt-1 grid gap-1 sm:grid-cols-2">
            {squad.map((p, i) => (
              <li key={p.id}>
                <label className="flex min-h-10 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={picked.includes(p.id)}
                    onChange={() => toggle(p.id)}
                  />
                  {labels[i]}
                  {picked.includes(p.id) && (
                    <span className="text-xs text-slate-500">Nr. {picked.indexOf(p.id) + 1}</span>
                  )}
                </label>
              </li>
            ))}
          </ul>
          <Button
            className="mt-2"
            disabled={!picked.length}
            onClick={() => onApply(picked.map((id) => labels[squad.findIndex((p) => p.id === id)]))}
          >
            {picked.length} Spieler übernehmen
          </Button>
        </>
      )}
    </div>
  )
}
