import { Link, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { Spinner } from '../../components/ui/Spinner'
import { formatDate, toZoned } from '../../lib/zonedTime'
import { useCanEditTeam, usePlayers, useTeam, type Player } from '../teams/api'
import { EventBusInfo } from '../buses/EventBusInfo'
import { EventCameraInfo } from '../camera/EventCameraInfo'
import { EventFieldInfo } from '../fields/EventFieldInfo'
import { GameReportCard } from '../reports/GameReportCard'
import { groupSquad } from '../teams/sortPlayers'
import { useAdjacentEvents, useAttendance, useEvent, useSetAttendance } from './api'
import { EventBadge } from './EventBadge'
import { busPossible, eventLabel, isGame, type AttendanceStatus } from './eventLabels'
import { AttendanceRow } from './AttendanceRow'
import { countPresent, missingPlayers, toggleStatus, type Marks } from './toggleStatus'

const roleLabel = { co_trainer: 'Co-Trainer', betreuer: 'Betreuer', spieler: '' } as const

/** Anwesenheit eines Termins erfassen (Trainer) oder ansehen (alle anderen). */
export function AttendancePage() {
  const { eventId } = useParams()
  const event = useEvent(eventId)
  const teamId = event.data?.team_id
  const team = useTeam(teamId)
  const players = usePlayers(teamId)
  const attendance = useAttendance(eventId)
  const canEdit = useCanEditTeam(teamId)
  const setAttendance = useSetAttendance(eventId ?? '')
  const adjacent = useAdjacentEvents(event.data)

  if (event.isLoading || team.isLoading || players.isLoading || attendance.isLoading)
    return <Spinner />
  if (!event.data || !team.data) {
    return (
      <Page>
        <EmptyState>Termin nicht gefunden.</EmptyState>
      </Page>
    )
  }

  const marks: Marks = attendance.data ?? {}
  // Aktive Kadermitglieder plus inaktive, die bei diesem Termin einen Eintrag haben.
  const people = (players.data ?? []).filter((p) => p.is_active || marks[p.id])
  const { players: squad, staff } = groupSquad(people)
  const { present, total } = countPresent(people, marks)
  const open = missingPlayers(people, marks)
  const allMarked = open.length === 0 && squad.length > 0
  const ev = event.data
  const start = toZoned(ev.starts_at).time

  function press(p: Player, s: AttendanceStatus) {
    setAttendance.mutate([{ playerId: p.id, status: toggleStatus(marks[p.id] ?? null, s) }])
  }

  const row = (p: Player) => (
    <AttendanceRow
      key={p.id}
      name={`${p.last_name} ${p.first_name}`.trim()}
      badge={p.squad_role === 'spieler' ? p.captain_role : roleLabel[p.squad_role]}
      status={marks[p.id] ?? null}
      disabled={!canEdit}
      onPress={(s) => press(p, s)}
    />
  )

  return (
    <Page>
      <Link
        to={`/anwesenheit/${team.data.id}`}
        className="mb-2 inline-block text-sm text-primary underline"
      >
        ← Termine {team.data.name}
      </Link>
      <header className="mb-3">
        <div className="flex items-center gap-2">
          <EventBadge type={ev.type} />
          <h1 className="text-xl font-bold">
            {eventLabel[ev.type]} {team.data.name}
          </h1>
        </div>
        <p className="text-slate-600">
          {formatDate(ev.starts_at)} · {start}
          {ev.location ? ` · ${ev.location}` : ''}
          {ev.opponent ? ` · ${ev.is_home === false ? 'bei' : 'gegen'} ${ev.opponent}` : ''}
        </p>
        {ev.is_home !== false && ev.type !== 'mannschaftstag' && ev.type !== 'sonstiges' && (
          <EventFieldInfo event={ev} />
        )}
        {busPossible(ev.type, ev.is_home) && (
          <EventBusInfo event={ev} teamName={team.data?.name ?? ''} canBook={canEdit} />
        )}
        {isGame(ev.type) && <EventCameraInfo eventId={ev.id} canEdit={canEdit} />}
      </header>
      <nav aria-label="Termine blättern" className="mb-3 grid grid-cols-2 gap-2">
        {adjacent.data?.prev ? (
          <Link
            to={`/anwesenheit/termin/${adjacent.data.prev.id}`}
            className="flex min-h-11 items-center rounded-lg bg-white px-3 text-sm font-semibold text-primary ring-1 ring-slate-300 hover:bg-slate-50"
          >
            ← {formatDate(adjacent.data.prev.starts_at)}
          </Link>
        ) : (
          <span />
        )}
        {adjacent.data?.next && (
          <Link
            to={`/anwesenheit/termin/${adjacent.data.next.id}`}
            className="flex min-h-11 items-center justify-end rounded-lg bg-white px-3 text-right text-sm font-semibold text-primary ring-1 ring-slate-300 hover:bg-slate-50"
          >
            {formatDate(adjacent.data.next.starts_at)} →
          </Link>
        )}
      </nav>

      <div className="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between gap-2 bg-slate-50/95 px-4 py-2 backdrop-blur md:static md:mx-0 md:px-0">
        <p className="text-lg font-semibold" aria-live="polite">
          {present} / {total} anwesend
        </p>
        {canEdit && (
          <Button
            variant={allMarked ? 'secondary' : 'primary'}
            disabled={squad.length === 0 || setAttendance.isPending}
            onClick={() => {
              if (!allMarked) {
                setAttendance.mutate(open.map((id) => ({ playerId: id, status: 'anwesend' })))
                return
              }
              // Zweites Tippen: alle Spieler wieder entmarkieren (Rückfrage, wenn E/U dabei sind)
              const hasAbsences = squad.some((p) => marks[p.id] && marks[p.id] !== 'anwesend')
              if (
                hasAbsences &&
                !window.confirm('Alle Einträge der Spieler entfernen, auch E und U?')
              )
                return
              setAttendance.mutate(squad.map((p) => ({ playerId: p.id, status: null })))
            }}
          >
            {allMarked ? 'Alle abwesend' : 'Alle anwesend'}
          </Button>
        )}
      </div>
      {!canEdit && (
        <p className="mb-3 text-sm text-slate-600">
          Nur lesen – du bist nicht Trainer dieser Mannschaft.
        </p>
      )}
      {setAttendance.isError && (
        <div className="mb-3">
          <ErrorText>Speichern fehlgeschlagen – bitte erneut tippen.</ErrorText>
        </div>
      )}

      {squad.length === 0 && staff.length === 0 ? (
        <EmptyState>Diese Mannschaft hat noch keine Spieler.</EmptyState>
      ) : (
        <>
          <Card className="px-3 py-1">
            <ul>{squad.map(row)}</ul>
          </Card>
          {staff.length > 0 && (
            <>
              <h2 className="mt-5 mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Co-Trainer & Betreuer
              </h2>
              <Card className="px-3 py-1">
                <ul>{staff.map(row)}</ul>
              </Card>
            </>
          )}
        </>
      )}
      <p className="mt-4 text-xs text-slate-500">
        ✓ anwesend · E entschuldigt · U unentschuldigt. Erneutes Tippen entfernt den Eintrag.
      </p>
      {isGame(ev.type) && (
        <div className="mt-6">
          <GameReportCard key={ev.id} event={ev} canEdit={canEdit} />
        </div>
      )}
    </Page>
  )
}
