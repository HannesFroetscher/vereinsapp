import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { DEFAULT_HOME_CLUB } from '../../config/club'
import type { Player, PlayerInput } from './api'
import { captainConflict } from './sortPlayers'

interface Props {
  player?: Player
  allPlayers: Player[]
  busy: boolean
  error?: string
  onSave: (p: PlayerInput & { id?: string; is_active?: boolean }) => void
  onCancel: () => void
  /** Nur beim Bearbeiten: Person endgültig löschen (fragt vorher nach) */
  onDelete?: () => void
  deleting?: boolean
}

export function PlayerForm({
  player,
  allPlayers,
  busy,
  error,
  onSave,
  onCancel,
  onDelete,
  deleting,
}: Props) {
  const [active, setActive] = useState(player?.is_active ?? true)
  const [firstName, setFirstName] = useState(player?.first_name ?? '')
  const [lastName, setLastName] = useState(player?.last_name ?? '')
  const [birthDate, setBirthDate] = useState(player?.birth_date ?? '')
  // Pflichtfeld; bei neuen Spielern leer, damit er bewusst angegeben wird
  const [homeClub, setHomeClub] = useState(player?.home_club ?? '')
  const clubs = [...new Set([DEFAULT_HOME_CLUB, ...allPlayers.map((p) => p.home_club)])].sort()
  const [captain, setCaptain] = useState<'' | 'C' | 'VC'>(
    (player?.captain_role as 'C' | 'VC' | null) ?? '',
  )
  const [role, setRole] = useState<Player['squad_role']>(player?.squad_role ?? 'spieler')
  const isPlayer = role === 'spieler'
  const conflict = isPlayer ? captainConflict(allPlayers, captain || null, player?.id) : null

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (conflict) return
    onSave({
      id: player?.id,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      birth_date: birthDate || null,
      home_club: homeClub.trim(),
      // Inaktive behalten keine Kapitänsrolle
      captain_role: isPlayer && active ? captain || null : null,
      squad_role: role,
      ...(player ? { is_active: active } : {}),
    })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Vorname">
          <input
            className={inputClass}
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </Field>
        <Field label="Nachname">
          <input
            className={inputClass}
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </Field>
        <Field label="Geburtsdatum (optional)">
          <input
            type="date"
            className={inputClass}
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
        </Field>
        <Field label="Stammverein">
          <input
            className={inputClass}
            required
            maxLength={120}
            list="stammvereine"
            placeholder={DEFAULT_HOME_CLUB}
            value={homeClub}
            onChange={(e) => setHomeClub(e.target.value)}
          />
          <datalist id="stammvereine">
            {clubs.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Rolle">
          <select
            className={inputClass}
            value={role}
            onChange={(e) => setRole(e.target.value as Player['squad_role'])}
          >
            <option value="spieler">Spieler</option>
            <option value="co_trainer">Co-Trainer</option>
            <option value="betreuer">Betreuer</option>
          </select>
        </Field>
        {isPlayer && (
          <Field label="Kapitän">
            <select
              className={inputClass}
              value={captain}
              onChange={(e) => setCaptain(e.target.value as '' | 'C' | 'VC')}
            >
              <option value="">–</option>
              <option value="C">Kapitän (C)</option>
              <option value="VC">Vizekapitän (VC)</option>
            </select>
          </Field>
        )}
      </div>
      {conflict && (
        <ErrorText>
          {conflict.first_name} {conflict.last_name} ist bereits{' '}
          {captain === 'C' ? 'Kapitän' : 'Vizekapitän'}. Bitte dort zuerst entfernen.
        </ErrorText>
      )}
      {player && (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={!active} onChange={(e) => setActive(!e.target.checked)} />
          Inaktiv (spielt derzeit nicht mit, bleibt aber in der Liste)
        </label>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy || !!conflict}>
          Speichern
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Abbrechen
        </Button>
        {player && onDelete && (
          <Button
            variant="ghost"
            className="ml-auto text-red-700"
            disabled={deleting}
            onClick={() => {
              if (
                window.confirm(
                  `${player.first_name} ${player.last_name} endgültig löschen? Anwesenheit und Notizen dieser Person werden ebenfalls gelöscht. Das lässt sich nicht rückgängig machen.`,
                )
              )
                onDelete()
            }}
          >
            Löschen
          </Button>
        )}
      </div>
    </form>
  )
}
