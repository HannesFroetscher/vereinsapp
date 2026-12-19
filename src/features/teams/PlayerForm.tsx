import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import type { Player, PlayerInput } from './api'
import { captainConflict } from './sortPlayers'

interface Props {
  player?: Player
  allPlayers: Player[]
  busy: boolean
  error?: string
  onSave: (p: PlayerInput & { id?: string }) => void
  onCancel: () => void
}

export function PlayerForm({ player, allPlayers, busy, error, onSave, onCancel }: Props) {
  const [firstName, setFirstName] = useState(player?.first_name ?? '')
  const [lastName, setLastName] = useState(player?.last_name ?? '')
  const [birthDate, setBirthDate] = useState(player?.birth_date ?? '')
  const [captain, setCaptain] = useState<'' | 'C' | 'VC'>(
    (player?.captain_role as 'C' | 'VC' | null) ?? '',
  )
  const conflict = captainConflict(allPlayers, captain || null, player?.id)

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (conflict) return
    onSave({
      id: player?.id,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      birth_date: birthDate || null,
      captain_role: captain || null,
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
      </div>
      {conflict && (
        <ErrorText>
          {conflict.first_name} {conflict.last_name} ist bereits{' '}
          {captain === 'C' ? 'Kapitän' : 'Vizekapitän'}. Bitte dort zuerst entfernen.
        </ErrorText>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !!conflict}>
          Speichern
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Abbrechen
        </Button>
      </div>
    </form>
  )
}
