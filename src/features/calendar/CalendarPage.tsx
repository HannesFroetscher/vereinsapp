import { EventBusInfo } from '../buses/EventBusInfo'
import { useCameraReservations } from '../camera/api'
import { EventIcons } from '../buses/EventIcons'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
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
import { ClubRsvp } from '../club/ClubRsvp'
import { clubKindLabel, useClubEvents, type ClubEvent } from '../club/api'
import { ClubEventDialog } from '../club/ClubEventDialog'
import { NewEventDialog } from '../attendance/NewEventDialog'
import { useEventPlace } from '../fields/useEventPlace'
import { useCalendarEvents } from './api'
import { monthGrid, monthTitle, shiftMonth } from './monthGrid'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

/**
 * Reiter „Kalender“: alle Termine als Liste (Standard) oder Monatsansicht (`?ansicht=monat`);
 * Filter eigene / alle / eine Mannschaft; Vereinstermine für alle.
 */
export function CalendarPage() {
  const [today] = useState(() => todayZoned())
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState(today)
  const [params, setParams] = useSearchParams()
  const view = params.get('ansicht') === 'monat' ? 'monat' : 'liste'
  const [filterChoice, setFilter] = useState<string | null>(null)
  const [showPast, setShowPast] = useState(false)
  const { teams } = useTeams()
  const myIds = useMyTeamIds().data
  // ohne eigene Mannschaft (z. B. Admin) gleich alle zeigen
  const filter = filterChoice ?? (myIds && myIds.length === 0 ? 'all' : 'mine')
  const { isAdmin } = useAuth()
  const [editing, setEditing] = useState<EventRow | null>(null)
  const [clubDialog, setClubDialog] = useState<{ event?: ClubEvent } | null>(null)
  const [newEvent, setNewEvent] = useState(false)
  // Trainer legen Termine für ihre Mannschaften an, Admins für alle
  const creatable = isAdmin ? teams : teams.filter((t) => (myIds ?? []).includes(t.id))

  const teamIds = useMemo(() => {
    if (filter === 'all') return teams.map((t) => t.id)
    if (filter === 'mine') return teams.filter((t) => (myIds ?? []).includes(t.id)).map((t) => t.id)
    return [filter]
  }, [filter, teams, myIds])

  const weeks = monthGrid(month)
  const fromIso = toUtcIso(weeks[0][0], '00:00')
  const toIso = toUtcIso(addDays(weeks.at(-1)![6], 1), '00:00')
  const events = useCalendarEvents(teamIds, fromIso, toIso)
  const placeOf = useEventPlace(weeks[0][0], weeks.at(-1)![6])
  // Abfahrt kann am Vortag liegen
  const trips = useBusTrips(toUtcIso(addDays(weeks[0][0], -1), '00:00'), toIso)
  const withBus = new Set((trips.data ?? []).map((t) => t.event_id))
  const camera = useCameraReservations()
  const club = useClubEvents(fromIso, toIso)
  const clubByDay = new Map<string, ClubEvent[]>()
  for (const c of club.data ?? []) {
    const d = toZoned(c.starts_at).date
    clubByDay.set(d, [...(clubByDay.get(d) ?? []), c])
  }

  const byDay = useMemo(() => {
    const map = new Map<string, NonNullable<typeof events.data>>()
    for (const e of events.data ?? []) {
      const d = toZoned(e.starts_at).date
      map.set(d, [...(map.get(d) ?? []), e])
    }
    return map
  }, [events.data])

  const renderDay = (day: string, emptyText?: string) => {
    const dayEvents = byDay.get(day) ?? []
    const dayClub = clubByDay.get(day) ?? []
    return (
      <>
        {dayClub.length > 0 && (
          <ul className="mb-2 space-y-2">
            {dayClub.map((c) => (
              <li key={c.id}>
                <Card className="flex items-start gap-2 border-l-4 border-amber-400 p-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">
                      {toZoned(c.starts_at).time}
                      {c.ends_at ? `–${toZoned(c.ends_at).time}` : ''} · {c.title}
                      <EventIcons eventId={c.id} />
                      {c.important && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 text-xs font-semibold text-amber-900">
                          wichtig
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-sm text-slate-500">
                      {['Verein', clubKindLabel[c.kind], c.location].filter(Boolean).join(' · ')}
                    </span>
                    {c.note && <span className="block text-sm text-slate-600">{c.note}</span>}
                    <ClubRsvp
                      eventId={c.id}
                      past={(c.ends_at ?? c.starts_at) < new Date().toISOString()}
                    />
                    <EventBusInfo
                      club
                      event={{ ...c, opponent: null }}
                      teamName={c.title}
                      canBook={isAdmin}
                    />
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      aria-label={`${c.title} bearbeiten oder löschen`}
                      onClick={() => setClubDialog({ event: c })}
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
        {dayEvents.length === 0 && dayClub.length === 0 ? (
          emptyText ? (
            <p className="text-sm text-slate-600">{emptyText}</p>
          ) : null
        ) : dayEvents.length === 0 ? null : (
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
                        {camera.data?.has(e.id) && (
                          <span title="Veo-Kamera reserviert"> · 🎥 Veo</span>
                        )}
                      </span>
                      <span className="block truncate text-sm text-slate-500">
                        {[eventLabel[e.type], e.opponent && `gegen ${e.opponent}`, placeOf(e)]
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
      </>
    )
  }
  const multiTeam = teamIds.length > 1
  const monthDays = [...new Set([...byDay.keys(), ...clubByDay.keys()])]
    .filter((d) => d.startsWith(month))
    .sort()
  // im laufenden Monat zuerst nur ab heute, frühere auf Wunsch
  const hiddenPast =
    showPast || month !== today.slice(0, 7) ? 0 : monthDays.filter((d) => d < today).length
  const listDays = monthDays.slice(hiddenPast)

  return (
    <Page>
      <PageHeader
        title="Kalender"
        actions={
          <>
            {creatable.length > 0 && <Button onClick={() => setNewEvent(true)}>+ Termin</Button>}
            {isAdmin && (
              <Button variant="secondary" onClick={() => setClubDialog({})}>
                + Vereinstermin
              </Button>
            )}
          </>
        }
      />
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Ansicht"
          className="inline-flex rounded-lg bg-slate-100 p-1"
        >
          {(
            [
              ['liste', 'Liste'],
              ['monat', 'Monat'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              role="tab"
              type="button"
              aria-selected={view === v}
              onClick={() =>
                setParams(v === 'monat' ? { ansicht: 'monat' } : {}, { replace: true })
              }
              className={`min-h-9 rounded-md px-4 text-sm font-semibold ${view === v ? 'bg-white shadow-sm' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <Link
          to="/busse"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-primary ring-1 ring-slate-200 hover:bg-primary/10"
        >
          🚌 Busübersicht
        </Link>
      </div>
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
          {/* einzelne Mannschaften nur für Admins; Trainer wählen eigene oder alle */}
          {isAdmin &&
            teams.map((t) => (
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
        </div>
      </div>
      {filter === 'mine' && teamIds.length === 0 && (
        <p className="mb-3 text-sm text-slate-600">
          Dir ist keine Mannschaft zugeordnet – wähle „Alle Mannschaften“.
        </p>
      )}

      {view === 'monat' ? (
        <>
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
                    const clubList = clubByDay.get(d) ?? []
                    const count = list.length + clubList.length
                    const inMonth = d.startsWith(month)
                    const isSel = d === selected
                    return (
                      <button
                        key={d}
                        type="button"
                        role="gridcell"
                        aria-selected={isSel}
                        aria-label={`${formatDate(toUtcIso(d, '12:00'))}, ${count} ${count === 1 ? 'Termin' : 'Termine'}`}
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
                          {clubList.slice(0, 2).map((c) => (
                            <span key={c.id} className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          ))}
                          {list.slice(0, 4).map((e) => (
                            <span
                              key={e.id}
                              className={`h-1.5 w-1.5 rounded-full ${eventColor[e.type]} ring-1 ring-current`}
                            />
                          ))}
                        </span>
                        <span className="hidden flex-col gap-0.5 md:flex">
                          {clubList.slice(0, 2).map((c) => (
                            <span
                              key={c.id}
                              className="truncate rounded bg-amber-100 px-1 text-[11px] text-amber-900"
                            >
                              {c.important ? '★ ' : ''}
                              {toZoned(c.starts_at).time} {c.title}
                              <EventIcons eventId={c.id} />
                            </span>
                          ))}
                          {list.slice(0, 3).map((e) => (
                            <span
                              key={e.id}
                              className={`truncate rounded px-1 text-[11px] ${eventColor[e.type]}`}
                            >
                              {withBus.has(e.id) && <span aria-label="mit Bus">🚌 </span>}
                              {camera.data?.has(e.id) && (
                                <span aria-label="mit Veo-Kamera">🎥 </span>
                              )}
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
            {renderDay(selected, 'Keine Termine an diesem Tag.')}
          </section>
        </>
      ) : (
        <section aria-label="Terminliste" className="space-y-4">
          {hiddenPast > 0 && (
            <button
              type="button"
              className="min-h-9 text-sm font-semibold text-primary underline"
              onClick={() => setShowPast(true)}
            >
              Frühere Termine dieses Monats anzeigen ({hiddenPast}{' '}
              {hiddenPast === 1 ? 'Tag' : 'Tage'})
            </button>
          )}
          {listDays.length === 0 && (
            <p className="text-sm text-slate-600">
              {hiddenPast
                ? 'Keine weiteren Termine in diesem Monat.'
                : 'Keine Termine in diesem Monat.'}
            </p>
          )}
          {listDays.map((d) => (
            <div key={d} className={d < today ? 'opacity-60' : ''}>
              <h2
                className={`mb-2 text-sm font-semibold tracking-wide uppercase ${d === today ? 'text-primary' : 'text-slate-500'}`}
              >
                {d === today ? 'Heute · ' : ''}
                {formatDate(toUtcIso(d, '12:00'))}
              </h2>
              {renderDay(d)}
            </div>
          ))}
        </section>
      )}
      {editing && <EventEditDialog event={editing} onClose={() => setEditing(null)} />}
      {clubDialog && (
        <ClubEventDialog
          date={selected}
          event={clubDialog.event}
          onClose={() => setClubDialog(null)}
        />
      )}
      {newEvent && (
        <NewEventDialog
          teams={creatable}
          defaultDate={selected >= today ? selected : today}
          onClose={() => setNewEvent(false)}
        />
      )}
    </Page>
  )
}
