import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Spinner } from '../../components/ui/Spinner'
import { addDays } from '../../lib/zonedTime'
import {
  bookingError,
  confirmedOnly,
  useBookings,
  useSaveBookingsLinked,
  useVenues,
} from '../fields/api'
import { fromMin, occupied, toMin } from '../fields/grid'
import { useTeams } from '../teams/api'
import { useAddTrainingSlots, useDeleteTrainingSlot, useTrainingSlots, useUnavailable } from './api'
import { planWeek, type Proposal } from './distribute'
import { fmtDay, isFirstTeam } from './games'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
const TIMES = Array.from({ length: (23 - 8) * 4 + 1 }, (_, i) => 8 * 60 + i * 15)
/** So viele Wochen zurück zählt die Vorgeschichte für die faire Verteilung. */
const HISTORY_WEEKS = 4

type Row = Proposal & { include: boolean }

/** Schritt 3: feste Trainingszeiten pflegen und die Woche fair auf die Plätze verteilen. */
export function TrainingsTab({ monday }: { monday: string }) {
  const sunday = addDays(monday, 6)
  const { season, teams, isLoading } = useTeams()
  const venues = useVenues()
  const slots = useTrainingSlots(season?.id)
  const week = useBookings(monday, sunday)
  const past = useBookings(addDays(monday, -7 * HISTORY_WEEKS), addDays(monday, -1))
  const unavailable = useUnavailable(monday, sunday)
  const add = useAddTrainingSlots()
  const del = useDeleteTrainingSlot()
  const save = useSaveBookingsLinked()

  const [teamId, setTeamId] = useState('')
  const [venueId, setVenueId] = useState('')
  const [days, setDays] = useState<number[]>([])
  const [start, setStart] = useState(17 * 60)
  const [end, setEnd] = useState(18 * 60 + 30)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [result, setResult] = useState<{ ok: number; errors: string[] } | null>(null)
  const [applying, setApplying] = useState(false)

  if (isLoading || venues.isLoading || slots.isLoading) return <Spinner />

  const allFields = (venues.data ?? []).flatMap((v) => v.fields)
  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? ''
  const venueName = (id: string) => venues.data?.find((v) => v.id === id)?.name ?? ''
  const fieldName = (id: string | null) => allFields.find((f) => f.id === id)?.name ?? '–'
  const ready = !week.isLoading && !past.isLoading && !unavailable.isLoading

  function addSlots() {
    if (!season || !teamId || !venueId || !days.length || end <= start) return
    add.mutate(
      days.map((d) => ({
        season_id: season.id,
        team_id: teamId,
        venue_id: venueId,
        weekday: d,
        start_time: fromMin(start),
        end_time: fromMin(end),
      })),
      { onSuccess: () => setDays([]) },
    )
  }

  function plan() {
    setResult(null)
    const proposals = planWeek({
      monday,
      slots: slots.data ?? [],
      fields: allFields,
      unavailable: unavailable.data ?? [],
      bookings: confirmedOnly(week.data ?? []),
      history: confirmedOnly(past.data ?? [])
        .filter((b) => b.kind === 'training' && b.team_id)
        .map((b) => ({ team_id: b.team_id!, field_id: b.field_id })),
      firstTeamIds: new Set(teams.filter((t) => isFirstTeam(t.name)).map((t) => t.id)),
    })
    // Kabinen nicht automatisch verteilen – nur von Hand eintragen
    setRows(
      proposals.map((p) => ({
        ...p,
        cabin: p.status === 'neu' ? null : p.cabin,
        include: p.status === 'neu',
      })),
    )
  }

  /**
   * Platzwahl je Vorschlagszeile: Plätze dürfen geteilt werden (höchstens drei Mannschaften
   * gleichzeitig, wie im Feldplan). Gesperrt sind nur nicht bespielbare, gesperrte und volle Plätze.
   */
  const fieldProblem = (fieldId: string, r: Row, index: number) => {
    if ((unavailable.data ?? []).some((u) => u.field_id === fieldId && u.date === r.date))
      return { block: 'nicht bespielbar' }
    const range = occupied({ start_time: r.start_time, end_time: r.end_time, with_buffer: true })
    const hit = (b: { start_time: string; end_time: string; with_buffer: boolean }) => {
      const [a, z] = occupied(b)
      return a < range[1] && z > range[0]
    }
    const booked = confirmedOnly(week.data ?? []).filter(
      (b) => b.field_id === fieldId && b.date === r.date && hit(b),
    )
    if (booked.some((b) => b.kind === 'sperre')) return { block: 'gesperrt' }
    const proposed = (rows ?? []).filter(
      (o, k) =>
        k !== index &&
        o.include &&
        o.status === 'neu' &&
        o.field_id === fieldId &&
        o.date === r.date &&
        hit({ ...o, with_buffer: true }),
    )
    const names = [
      ...booked.map(
        (b) => b.teams?.name ?? (b.kind === 'sonstiges' ? (b.note ?? 'Sonstiges') : 'belegt'),
      ),
      ...proposed.map((o) => teamName(o.team_id)),
    ]
    if (names.length >= 3) return { block: 'voll (3 Mannschaften)' }
    return names.length ? { note: `geteilt mit ${names.join(', ')}` } : {}
  }

  const patch = (i: number, values: Partial<Row>) =>
    setRows((r) => r && r.map((x, k) => (k === i ? { ...x, ...values } : x)))

  async function apply() {
    if (!rows) return
    setApplying(true)
    let ok = 0
    const errors: string[] = []
    for (const r of rows) {
      if (!r.include || r.status !== 'neu' || !r.field_id) continue
      try {
        const venue = venues.data?.find((v) => v.fields.some((f) => f.id === r.field_id))
        await save.mutateAsync({
          rows: [
            {
              field_id: r.field_id,
              date: r.date,
              start_time: r.start_time,
              end_time: r.end_time,
              team_id: r.team_id,
              kind: 'training',
              with_buffer: true,
              cabin: r.cabin?.trim() || null,
            },
          ],
          template: {
            type: 'training',
            location: venue ? `${venue.name} · ${fieldName(r.field_id)}` : null,
          },
        })
        ok++
      } catch (e) {
        errors.push(
          `${teamName(r.team_id)} ${fmtDay(r.date)}: ${bookingError((e as Error).message)}`,
        )
      }
    }
    setApplying(false)
    setRows(null)
    setResult({ ok, errors })
  }

  const byTeam = teams
    .map((t) => ({ team: t, slots: (slots.data ?? []).filter((s) => s.team_id === t.id) }))
    .filter((g) => g.slots.length)
  const chosen = rows?.filter((r) => r.include && r.status === 'neu' && r.field_id).length ?? 0

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-1 font-semibold">Woche verteilen</h2>
        <p className="mb-3 text-sm text-slate-600">
          Die App schlägt für jede feste Trainingszeit einen freien, bespielbaren Platz am gewählten
          Ort vor. Ist keiner frei, teilt sie einen Platz mit einem anderen Training (höchstens 3
          Mannschaften). Auch bei der Platzwahl kannst du belegte Plätze teilen. Wer in den letzten{' '}
          {HISTORY_WEEKS} Wochen öfter auf Kunstrasen war, kommt eher auf Naturrasen (und umgekehrt)
          und wechselt den Platz. Kabinen trägst du bei Bedarf selbst ein.
        </p>
        <Button disabled={!ready || !(slots.data ?? []).length} onClick={plan}>
          Woche planen
        </Button>
        {result && (
          <div
            role="status"
            className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900"
          >
            {result.ok} Training{result.ok === 1 ? '' : 's'} gebucht.
            {result.errors.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-red-700">
                {result.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        {rows && (
          <div className="mt-4">
            {!rows.length && <EmptyState>Keine Trainingszeiten für diese Woche.</EmptyState>}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-slate-600">
                  <tr>
                    <th className="p-1">Buchen</th>
                    <th className="p-1">Tag</th>
                    <th className="p-1">Mannschaft</th>
                    <th className="p-1">Platz</th>
                    <th className="p-1">Kabine</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => {
                    const slot = slots.data?.find((s) => s.id === r.slotId)
                    const options = allFields.filter((f) => f.venue_id === slot?.venue_id)
                    const label = `${teamName(r.team_id)} ${fmtDay(r.date)}`
                    return (
                      <tr key={r.slotId} className="border-t border-slate-100">
                        <td className="p-1">
                          {r.status === 'neu' ? (
                            <input
                              type="checkbox"
                              className="h-5 w-5"
                              aria-label={`${label} buchen`}
                              checked={r.include}
                              onChange={(e) => patch(i, { include: e.target.checked })}
                            />
                          ) : (
                            <span className="text-xs text-slate-500">
                              {r.status === 'vorhanden' ? (
                                r.reason ? (
                                  <span className="font-semibold text-red-700">{r.reason}</span>
                                ) : (
                                  'schon gebucht'
                                )
                              ) : (
                                r.reason
                              )}
                            </span>
                          )}
                        </td>
                        <td className="p-1 whitespace-nowrap">
                          {fmtDay(r.date)}, {fromMin(toMin(r.start_time))}–
                          {fromMin(toMin(r.end_time))}
                        </td>
                        <td className="p-1">{teamName(r.team_id)}</td>
                        <td className="p-1">
                          {r.status === 'neu' ? (
                            <select
                              aria-label={`${label} Platz`}
                              className="min-h-10 rounded-lg border border-slate-300 bg-white px-2"
                              value={r.field_id ?? ''}
                              onChange={(e) => patch(i, { field_id: e.target.value })}
                            >
                              {options.map((f) => {
                                const { block, note } = fieldProblem(f.id, r, i)
                                const why = block ?? note
                                return (
                                  <option key={f.id} value={f.id} disabled={!!block}>
                                    {venueName(f.venue_id)} · {f.name}
                                    {why ? ` – ${why}` : ''}
                                  </option>
                                )
                              })}
                            </select>
                          ) : (
                            fieldName(r.field_id)
                          )}
                          {r.status === 'neu' &&
                            r.field_id &&
                            fieldProblem(r.field_id, r, i).note && (
                              <p className="text-xs font-semibold text-amber-700">
                                Platz {fieldProblem(r.field_id, r, i).note}
                              </p>
                            )}
                        </td>
                        <td className="p-1">
                          {r.status === 'neu' ? (
                            <input
                              aria-label={`${label} Kabine`}
                              className="min-h-10 w-16 rounded-lg border border-slate-300 px-2"
                              maxLength={10}
                              value={r.cabin ?? ''}
                              onChange={(e) => patch(i, { cabin: e.target.value })}
                            />
                          ) : (
                            (r.cabin ?? '–')
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setRows(null)}>
                Verwerfen
              </Button>
              <Button disabled={!chosen || applying} onClick={() => void apply()}>
                {chosen} übernehmen
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Feste Trainingszeiten</h2>
        <ErrorText>{slots.error?.message ?? del.error?.message}</ErrorText>
        {!byTeam.length && <EmptyState>Noch keine Trainingszeiten eingetragen.</EmptyState>}
        <ul className="mb-4 space-y-2">
          {byTeam.map(({ team, slots: list }) => (
            <li key={team.id}>
              <p className="font-semibold">{team.name}</p>
              <ul className="flex flex-wrap gap-2">
                {list.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-sm"
                  >
                    {WEEKDAYS[s.weekday - 1]} {fromMin(toMin(s.start_time))}–
                    {fromMin(toMin(s.end_time))} · {venueName(s.venue_id)}
                    <button
                      type="button"
                      aria-label={`${team.name} ${WEEKDAYS[s.weekday - 1]} löschen`}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200"
                      disabled={del.isPending}
                      onClick={() => del.mutate(s.id)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        <form
          className="space-y-3 border-t border-slate-200 pt-3"
          onSubmit={(e) => {
            e.preventDefault()
            addSlots()
          }}
        >
          <h3 className="font-semibold">Trainingszeit hinzufügen</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Mannschaft">
              <select
                className={inputClass}
                value={teamId}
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
            <Field label="Ort">
              <select
                className={inputClass}
                value={venueId}
                onChange={(e) => setVenueId(e.target.value)}
              >
                <option value="">– wählen –</option>
                {(venues.data ?? []).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1 text-sm font-medium">Trainingstage</legend>
            <div className="flex flex-wrap gap-1">
              {WEEKDAYS.map((d, i) => {
                const on = days.includes(i + 1)
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setDays(on ? days.filter((x) => x !== i + 1) : [...days, i + 1])}
                    className={`min-h-11 min-w-11 rounded-lg font-semibold ${on ? 'bg-primary text-white' : 'bg-slate-100 text-slate-700'}`}
                  >
                    {d}
                  </button>
                )
              })}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Beginn">
              <select
                className={inputClass}
                value={start}
                onChange={(e) => setStart(Number(e.target.value))}
              >
                {TIMES.map((m) => (
                  <option key={m} value={m}>
                    {fromMin(m)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Ende">
              <select
                className={inputClass}
                value={end}
                onChange={(e) => setEnd(Number(e.target.value))}
              >
                {TIMES.filter((m) => m > start).map((m) => (
                  <option key={m} value={m}>
                    {fromMin(m)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <ErrorText>{add.error?.message}</ErrorText>
          <Button
            type="submit"
            disabled={!teamId || !venueId || !days.length || end <= start || add.isPending}
          >
            Hinzufügen
          </Button>
        </form>
      </Card>
    </div>
  )
}
