import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { addDays, formatDate, todayZoned, toUtcIso, toZoned } from '../../lib/zonedTime'
import type { EventRow } from '../attendance/api'
import { EventBadge } from '../attendance/EventBadge'
import { EventEditDialog } from '../attendance/EventEditDialog'
import { eventColor, eventLabel } from '../attendance/eventLabels'
import { useAuth } from '../auth/useAuth'
import { canEditTeam } from '../teams/canEditTeam'
import { useMyTeamIds, useTeams } from '../teams/api'
import { useBusTrips } from '../buses/api'
import { useCalendarEvents } from './api'
import { monthGrid, monthTitle, shiftMonth } from './monthGrid'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

/** Monatskalender aller Termine; Filter eigene / alle / eine Mannschaft. */
export function CalendarPage() {
  const [today] = useState(() => todayZoned())
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState(today)
  const [filter, setFilter] = useState<string>('mine')
  const { teams } = useTeams()
  const myIds = useMyTeamIds().data
  const { isAdmin } = useAuth()
  const [editing, setEditing] = useState<EventRow | null>(null)

  const teamIds = useMemo(() => {
    if (filter === 'all') return teams.map((t) => t.id)
    if (filter === 'mine') return teams.filter((t) => (myIds ?? []).includes(t.id)).map((t) => t.id)
    return [filter]
  }, [filter, teams, myIds])

  const weeks = monthGrid(month)
  const fromIso = toUtcIso(weeks[0][0], '00:00')
  const toIso = toUtcIso(addDays(weeks.at(-1)![6], 1), '00:00')
  const events = useCalendarEvents(teamIds, fromIso, toIso)
  // Abfahrt kann am Vortag liegen
  const trips = useBusTrips(toUtcIso(addDays(weeks[0][0], -1), '00:00'), toIso)
  const withBus = new Set((trips.data ?? []).map((t) => t.event_id))

  const byDay = useMemo(() => {
    const map = new Map<string, NonNullable<typeof events.data>>()
    for (const e of events.data ?? []) {
      const d = toZoned(e.starts_at).date
      map.set(d, [...(map.get(d) ?? []), e])
    }
    return map
  }, [events.data])

  const dayEvents = byDay.get(selected) ?? []
  const multiTeam = teamIds.length > 1

  return (
    <Page>
      <PageHeader title="Kalender" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="cal-filter">
          Mannschaften
        </label>
        <select
          id="cal-filter"
          className={`${inputClass} w-auto`}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="mine">Meine Mannschaften</option>
          <option value="all">Alle Mannschaften</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="ghost"
            aria-label="Vorheriger Monat"
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            ←
          </Button>
          <h2 className="min-w-36 text-center font-semibold" aria-live="polite">
            {monthTitle(month)}
          </h2>
          <Button
            variant="ghost"
            aria-label="Nächster Monat"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            →
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setMonth(today.slice(0, 7))
              setSelected(today)
            }}
          >
            Heute
          </Button>
        </div>
      </div>
      {filter === 'mine' && teamIds.length === 0 && (
        <p className="mb-3 text-sm text-slate-600">
          Dir ist keine Mannschaft zugeordnet – wähle „Alle Mannschaften“.
        </p>
      )}

      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        <div className="grid grid-cols-7 border-b border-slate-200 text-center text-xs font-semibold text-slate-500">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-2">
              {w}
            </div>
          ))}
        </div>
        <div role="grid" aria-label={monthTitle(month)}>
          {weeks.map((week) => (
            <div key={week[0]} role="row" className="grid grid-cols-7">
              {week.map((d) => {
                const list = byDay.get(d) ?? []
                const inMonth = d.startsWith(month)
                const isSel = d === selected
                return (
                  <button
                    key={d}
                    type="button"
                    role="gridcell"
                    aria-selected={isSel}
                    aria-label={`${formatDate(toUtcIso(d, '12:00'))}, ${list.length} ${list.length === 1 ? 'Termin' : 'Termine'}`}
                    onClick={() => setSelected(d)}
                    className={`flex min-h-14 flex-col items-stretch gap-0.5 border-b border-l border-slate-100 p-1 text-left md:min-h-24 ${
                      inMonth ? '' : 'bg-slate-50 text-slate-400'
                    } ${isSel ? 'ring-2 ring-primary ring-inset' : ''}`}
                  >
                    <span
                      className={`self-end text-xs ${
                        d === today
                          ? 'flex h-6 w-6 items-center justify-center rounded-full bg-primary font-bold text-white'
                          : ''
                      }`}
                    >
                      {Number(d.slice(8))}
                    </span>
                    {/* Handy: Punkte; PC: kurze Einträge */}
                    <span className="flex flex-wrap justify-center gap-0.5 md:hidden">
                      {list.slice(0, 4).map((e) => (
                        <span
                          key={e.id}
                          className={`h-1.5 w-1.5 rounded-full ${eventColor[e.type]} ring-1 ring-current`}
                        />
                      ))}
                    </span>
                    <span className="hidden flex-col gap-0.5 md:flex">
                      {list.slice(0, 3).map((e) => (
                        <span
                          key={e.id}
                          className={`truncate rounded px-1 text-[11px] ${eventColor[e.type]}`}
                        >
                          {withBus.has(e.id) && <span aria-label="mit Bus">🚌 </span>}
                          {toZoned(e.starts_at).time}{' '}
                          {multiTeam ? e.teams?.name : eventLabel[e.type]}
                        </span>
                      ))}
                      {list.length > 3 && (
                        <span className="text-[11px] text-slate-500">
                          +{list.length - 3} weitere
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <section className="mt-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
          {formatDate(toUtcIso(selected, '12:00'))}
        </h2>
        {dayEvents.length === 0 ? (
          <p className="text-sm text-slate-600">Keine Termine an diesem Tag.</p>
        ) : (
          <ul className="space-y-2">
            {dayEvents.map((e) => (
              <li key={e.id}>
                <Card className="flex items-center gap-2 p-3">
                  <Link
                    to={`/anwesenheit/termin/${e.id}`}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-3"
                  >
                    <EventBadge type={e.type} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">
                        {toZoned(e.starts_at).time}
                        {e.ends_at ? `–${toZoned(e.ends_at).time}` : ''} · {e.teams?.name}
                        {withBus.has(e.id) && <span title="Bus eingeplant"> · 🚌 Bus</span>}
                      </span>
                      <span className="block truncate text-sm text-slate-500">
                        {[eventLabel[e.type], e.opponent && `gegen ${e.opponent}`, e.location]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </Link>
                  {canEditTeam(e.team_id, myIds ?? [], isAdmin) && (
                    <button
                      type="button"
                      aria-label="Termin bearbeiten oder löschen"
                      title="Bearbeiten / Löschen"
                      onClick={() => {
                        const { teams: _t, ...row } = e
                        setEditing(row)
                      }}
                      className="flex h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary/10"
                    >
                      <span aria-hidden="true" className="text-xl">
                        ✎
                      </span>
                      <span className="hidden sm:inline">Bearbeiten</span>
                    </button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      {editing && <EventEditDialog event={editing} onClose={() => setEditing(null)} />}
    </Page>
  )
}
