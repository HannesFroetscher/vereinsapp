import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { toUtcIso, toZoned } from '../../lib/zonedTime'
import { useSaveTrip, type AwayGame, type BusTrip } from './api'
import { busBusy, defaultTripTimes } from './trips'

/** Bus einem Auswärtsspiel oder (club = true) einem Vereinstermin zuordnen bzw. Fahrt bearbeiten. */
export function TripDialog({
  game,
  trip,
  template,
  buses,
  trips,
  onClose,
  club = false,
}: {
  club?: boolean
  game: Pick<AwayGame, 'id' | 'starts_at' | 'opponent' | 'location'> & {
    teams: { name: string } | null
  }
  trip?: BusTrip
  /** Neue Fahrt: Zeiten und Notiz eines schon gebuchten Busses übernehmen (weiterer Bus) */
  template?: BusTrip
  buses: { id: string; name: string; seats: number | null }[]
  trips: BusTrip[]
  onClose: () => void
}) {
  const save = useSaveTrip()
  const def = defaultTripTimes(game.starts_at)
  const base = trip ?? template
  const dep = toZoned(base?.depart_at ?? def.depart)
  const ret = toZoned(base?.return_at ?? def.back)
  const [depDate, setDepDate] = useState(dep.date)
  const [depTime, setDepTime] = useState(dep.time)
  const [retDate, setRetDate] = useState(ret.date)
  const [retTime, setRetTime] = useState(ret.time)
  const [note, setNote] = useState(base?.note ?? '')
  const departIso = toUtcIso(depDate, depTime)
  const returnIso = toUtcIso(retDate, retTime)
  const busyOf = (id: string) => busBusy(id, departIso, returnIso, trips, trip?.id)
  const used = new Set(
    trips
      .filter((t) => (club ? t.club_event_id : t.event_id) === game.id && t.id !== trip?.id)
      .map((t) => t.bus_id),
  )
  const [busId, setBusId] = useState(
    trip?.bus_id ?? buses.find((b) => !used.has(b.id) && !busyOf(b.id))?.id ?? '',
  )
  const valid = !!busId && returnIso > departIso && !busyOf(busId)

  return (
    <Modal title={trip ? 'Busfahrt bearbeiten' : 'Bus zuordnen'} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          save.mutate(
            {
              id: trip?.id,
              bus_id: busId,
              event_id: club ? null : game.id,
              club_event_id: club ? game.id : null,
              depart_at: departIso,
              return_at: returnIso,
              note: note.trim() || null,
            },
            { onSuccess: onClose },
          )
        }}
      >
        <p className="text-sm text-slate-600">
          {game.teams?.name}
          {game.opponent ? ` bei ${game.opponent}` : ''}
          {game.location ? ` · ${game.location}` : ''}
        </p>
        <Field label="Bus">
          <select className={inputClass} value={busId} onChange={(e) => setBusId(e.target.value)}>
            <option value="">– wählen –</option>
            {buses.map((b) => {
              const busy = busyOf(b.id)
              return (
                <option key={b.id} value={b.id} disabled={!!busy || used.has(b.id)}>
                  {b.name}
                  {b.seats ? ` (${b.seats} Plätze)` : ''}
                  {used.has(b.id) ? ' – schon zugeordnet' : busy ? ' – unterwegs' : ''}
                </option>
              )
            })}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Abfahrt Datum">
            <input
              type="date"
              className={inputClass}
              value={depDate}
              onChange={(e) => e.target.value && setDepDate(e.target.value)}
            />
          </Field>
          <Field label="Abfahrt Uhrzeit">
            <input
              type="time"
              step={300}
              className={inputClass}
              value={depTime}
              onChange={(e) => e.target.value && setDepTime(e.target.value)}
            />
          </Field>
          <Field label="Rückkehr Datum">
            <input
              type="date"
              className={inputClass}
              value={retDate}
              onChange={(e) => e.target.value && setRetDate(e.target.value)}
            />
          </Field>
          <Field label="Rückkehr Uhrzeit">
            <input
              type="time"
              step={300}
              className={inputClass}
              value={retTime}
              onChange={(e) => e.target.value && setRetTime(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Notiz (z. B. Fahrer, Treffpunkt)">
          <input
            className={inputClass}
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        {returnIso <= departIso && (
          <ErrorText>Die Rückkehr muss nach der Abfahrt liegen.</ErrorText>
        )}
        {busId && busyOf(busId) && (
          <ErrorText>Dieser Bus ist in der Zeit schon unterwegs.</ErrorText>
        )}
        <ErrorText>{save.error?.message}</ErrorText>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" disabled={!valid || save.isPending}>
            Speichern
          </Button>
        </div>
      </form>
    </Modal>
  )
}
