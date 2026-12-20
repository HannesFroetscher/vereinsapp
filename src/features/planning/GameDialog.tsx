import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { addDays, toUtcIso, toZoned } from '../../lib/zonedTime'
import { eventLabel } from '../attendance/eventLabels'
import { bookingError, type BookingRow } from '../fields/api'
import { fromMin, occupied, toMin } from '../fields/grid'
import type { Team } from '../teams/api'
import { GAME_TYPES, useSaveGame, type WeekGame } from './api'
import { assignGameCabins, type PlanField } from './distribute'
import {
  defaultGameMinutes,
  fmtDay,
  gameFieldOptions,
  isFirstTeam,
  MAX_TEAMS,
  WARMUP_MINUTES,
} from './games'

type GameType = (typeof GAME_TYPES)[number]
type Venue = { id: string; name: string; fields: (PlanField & { full_field_key: string | null })[] }

const KICKOFFS = Array.from({ length: (22 - 8) * 4 }, (_, i) => 8 * 60 + i * 15)
const DURATIONS = [60, 75, 90, 105, 120, 150, 180, 240]
const WARMUPS = [0, 15, 30, 45, 60]

/**
 * Spiel eintragen (oder für ein vorhandenes Spiel Platz und Kabinen zuweisen). Heimspiele buchen
 * das Feld je nach Bedarf der Mannschaft (halb/ganz); Kabinen werden vorgeschlagen.
 */
export function GameDialog({
  monday,
  game,
  teams,
  venues,
  weekBookings,
  unavailable,
  onClose,
}: {
  monday: string
  game?: WeekGame
  teams: Team[]
  venues: Venue[]
  weekBookings: BookingRow[]
  unavailable: Set<string>
  onClose: () => void
}) {
  const save = useSaveGame()
  const start = game ? toZoned(game.starts_at) : null
  const [teamId, setTeamId] = useState(game?.team_id ?? '')
  const [type, setType] = useState<GameType>((game?.type as GameType) ?? 'meisterschaft')
  const [date, setDate] = useState(start?.date ?? addDays(monday, 5))
  const [kickoff, setKickoff] = useState(start ? Math.floor(toMin(start.time) / 15) * 15 : 15 * 60)
  const team = teams.find((t) => t.id === teamId)
  const need = (team?.field_need ?? 'ganz') as 'halb' | 'ganz'
  const [duration, setDuration] = useState<number | null>(() => {
    if (!game?.ends_at || !start) return null
    const end = toZoned(game.ends_at)
    const m = toMin(end.time) - toMin(start.time)
    return end.date === start.date && DURATIONS.includes(m) ? m : null
  })
  const minutes = duration ?? defaultGameMinutes(need)
  const [warmup, setWarmup] = useState(WARMUP_MINUTES)
  const [isHome, setIsHome] = useState(game?.is_home ?? true)
  const [opponent, setOpponent] = useState(game?.opponent ?? '')
  const [location, setLocation] = useState(game?.is_home ? '' : (game?.location ?? ''))
  const [venueId, setVenueId] = useState(venues[0]?.id ?? '')
  const [optionKey, setOptionKey] = useState('')
  const [cabin, setCabin] = useState<string | null>(null)
  const [cabinGuest, setCabinGuest] = useState<string | null>(null)

  const venue = venues.find((v) => v.id === venueId)
  const options = venue ? gameFieldOptions(venue.fields, need) : []
  const from = Math.max(0, kickoff - warmup)
  const end = Math.min(kickoff + minutes, 24 * 60 - 15)
  const times = { start_time: fromMin(from), end_time: fromMin(end), with_buffer: true }
  const win = occupied(times)
  const dayBookings = weekBookings.filter((b) => b.date === date)
  const usage = (ids: string[]) =>
    Math.max(
      0,
      ...ids.map(
        (id) =>
          dayBookings.filter(
            (b) => b.field_id === id && occupied(b)[0] < win[1] && occupied(b)[1] > win[0],
          ).length,
      ),
    )
  const blocked = (ids: string[]) => ids.some((id) => unavailable.has(`${id}|${date}`))
  const firstFree = options.find((o) => !blocked(o.fieldIds) && usage(o.fieldIds) === 0)
  // sonst ein Platz, der noch geteilt werden kann (höchstens 2 Mannschaften)
  const firstShared = options.find((o) => !blocked(o.fieldIds) && usage(o.fieldIds) < MAX_TEAMS)
  const chosen = options.find((o) => o.key === optionKey) ?? firstFree ?? firstShared ?? null
  const fieldVenue = new Map(venues.flatMap((v) => v.fields.map((f) => [f.id, v.id] as const)))
  const suggestion =
    chosen && team
      ? assignGameCabins(
          { field_id: chosen.fieldIds[0], date, ...times, firstTeam: isFirstTeam(team.name) },
          dayBookings,
          fieldVenue,
        )
      : { cabin: null, cabin_guest: null }
  const cabinValue = cabin ?? suggestion.cabin ?? ''
  const guestValue = cabinGuest ?? suggestion.cabin_guest ?? ''

  const canSave = !!teamId && (!isHome || (!!chosen && !blocked(chosen.fieldIds)))

  function submit() {
    if (!team) return
    save.mutate(
      {
        event: {
          id: game?.id,
          team_id: team.id,
          type,
          starts_at: toUtcIso(date, fromMin(kickoff)),
          ends_at: toUtcIso(date, fromMin(end)),
          is_home: isHome,
          opponent: opponent.trim() || null,
          location: isHome ? (venue?.name ?? null) : location.trim() || null,
        },
        bookings:
          isHome && chosen
            ? chosen.fieldIds.map((fieldId) => ({
                field_id: fieldId,
                date,
                ...times,
                team_id: team.id,
                kind: 'spiel' as const,
                cabin: cabinValue.trim() || null,
                cabin_guest: guestValue.trim() || null,
                note: opponent.trim() ? `gg. ${opponent.trim()}` : null,
              }))
            : [],
      },
      { onSuccess: onClose },
    )
  }

  const time = (m: number) => fromMin(m)
  return (
    <Modal title={game ? 'Platz und Kabinen zuweisen' : 'Spiel eintragen'} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <Field label="Mannschaft">
          <select
            className={inputClass}
            value={teamId}
            disabled={!!game}
            onChange={(e) => setTeamId(e.target.value)}
          >
            <option value="">– wählen –</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Art">
            <select
              className={inputClass}
              value={type}
              disabled={!!game}
              onChange={(e) => setType(e.target.value as GameType)}
            >
              {GAME_TYPES.map((t) => (
                <option key={t} value={t}>
                  {eventLabel[t]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Datum">
            <input
              type="date"
              className={inputClass}
              value={date}
              min={monday}
              max={addDays(monday, 6)}
              disabled={!!game}
              onChange={(e) => {
                const v = e.target.value
                if (v && v >= monday && v <= addDays(monday, 6)) setDate(v)
              }}
            />
          </Field>
          <Field label="Anstoß">
            <select
              className={inputClass}
              value={kickoff}
              disabled={!!game}
              onChange={(e) => setKickoff(Number(e.target.value))}
            >
              {KICKOFFS.map((m) => (
                <option key={m} value={m}>
                  {time(m)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Spieldauer">
            <select
              className={inputClass}
              value={minutes}
              onChange={(e) => setDuration(Number(e.target.value))}
            >
              {DURATIONS.map((m) => (
                <option key={m} value={m}>
                  {m} Minuten
                </option>
              ))}
            </select>
          </Field>
        </div>
        <fieldset className="flex gap-4" disabled={!!game}>
          <legend className="mb-1 text-sm font-medium">Heim oder auswärts</legend>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="home" checked={isHome} onChange={() => setIsHome(true)} />{' '}
            Heimspiel
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="home" checked={!isHome} onChange={() => setIsHome(false)} />{' '}
            Auswärtsspiel
          </label>
        </fieldset>
        <Field label="Gegner">
          <input
            className={inputClass}
            value={opponent}
            maxLength={80}
            onChange={(e) => setOpponent(e.target.value)}
          />
        </Field>

        {!isHome && (
          <Field label="Spielort">
            <input
              className={inputClass}
              value={location}
              maxLength={120}
              onChange={(e) => setLocation(e.target.value)}
            />
          </Field>
        )}

        {isHome && (
          <div className="space-y-3 rounded-lg bg-slate-50 p-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Anlage">
                <select
                  className={inputClass}
                  value={venueId}
                  onChange={(e) => {
                    setVenueId(e.target.value)
                    setOptionKey('')
                  }}
                >
                  {venues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Platz belegt ab">
                <select
                  className={inputClass}
                  value={warmup}
                  onChange={(e) => setWarmup(Number(e.target.value))}
                >
                  {WARMUPS.map((w) => (
                    <option key={w} value={w}>
                      {time(Math.max(0, kickoff - w))}
                      {w ? ` (${w} min vorher)` : ''}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label={need === 'ganz' ? 'Platz (ganzes Feld)' : 'Platz (halbes Feld)'}>
              <select
                className={inputClass}
                value={chosen?.key ?? ''}
                onChange={(e) => setOptionKey(e.target.value)}
              >
                {!chosen && <option value="">– wählen –</option>}
                {options.map((o) => {
                  const n = usage(o.fieldIds)
                  const off = blocked(o.fieldIds)
                  return (
                    <option key={o.key} value={o.key} disabled={off || n >= MAX_TEAMS}>
                      {o.label}
                      {off
                        ? ' – nicht bespielbar'
                        : n >= MAX_TEAMS
                          ? ' – voll'
                          : n === 1
                            ? ' – geteilt'
                            : ''}
                    </option>
                  )
                })}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Kabine Heim">
                <input
                  className={inputClass}
                  value={cabinValue}
                  maxLength={10}
                  onChange={(e) => setCabin(e.target.value)}
                />
              </Field>
              <Field label="Kabine Gäste">
                <input
                  className={inputClass}
                  value={guestValue}
                  maxLength={10}
                  onChange={(e) => setCabinGuest(e.target.value)}
                />
              </Field>
            </div>
            {chosen &&
              ((!suggestion.cabin && cabin === null) ||
                (!suggestion.cabin_guest && cabinGuest === null)) && (
                <p className="text-sm text-amber-800">
                  Nicht für alle eine freie Kabine gefunden – bitte von Hand eintragen.
                </p>
              )}
            <p className="text-sm text-slate-600">
              {fmtDay(date)}, Platz {time(from)}–{time(end)} (graues Kästchen davor)
            </p>
          </div>
        )}

        <ErrorText>{bookingError(save.error?.message)}</ErrorText>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button type="submit" disabled={!canSave || save.isPending}>
            Speichern
          </Button>
        </div>
      </form>
    </Modal>
  )
}
