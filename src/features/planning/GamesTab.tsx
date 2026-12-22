import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText } from '../../components/ui/form'
import { Spinner } from '../../components/ui/Spinner'
import { addDays, toZoned } from '../../lib/zonedTime'
import { eventLabel } from '../attendance/eventLabels'
import { confirmedOnly, useBookings, useVenues } from '../fields/api'
import { bookingsForEvent, fromMin, toMin } from '../fields/grid'
import { useTeams } from '../teams/api'
import { useUnavailable, useWeekGames, type WeekGame } from './api'
import { GameDialog } from './GameDialog'
import { fmtDay } from './games'

/** Schritt 2: Spiele der Woche mit Platz und Kabinen; Auswärtsspiele führen zur Busplanung. */
export function GamesTab({ monday }: { monday: string }) {
  const sunday = addDays(monday, 6)
  const games = useWeekGames(monday, sunday)
  const bookings = useBookings(monday, sunday)
  const venues = useVenues()
  const unavailable = useUnavailable(monday, sunday)
  const { teams } = useTeams()
  const [dialog, setDialog] = useState<{ game?: WeekGame } | null>(null)
  const off = useMemo(
    () => new Set((unavailable.data ?? []).map((u) => `${u.field_id}|${u.date}`)),
    [unavailable.data],
  )
  const fieldName = (id: string) => {
    for (const v of venues.data ?? []) {
      const f = v.fields.find((x) => x.id === id)
      if (f) return `${v.name} · ${f.name}`
    }
    return ''
  }

  if (games.isLoading || bookings.isLoading || venues.isLoading) return <Spinner />

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">
          Kabinen: 1 Erste Mannschaft · 2 und 3 Heimmannschaft · 4 und 5 Gäste
        </p>
        <Button onClick={() => setDialog({})}>Spiel eintragen</Button>
      </div>
      <ErrorText>{games.error?.message ?? bookings.error?.message}</ErrorText>
      {!games.data?.length && (
        <EmptyState>In dieser Woche sind keine Spiele eingetragen.</EmptyState>
      )}
      <ul className="space-y-2">
        {(games.data ?? []).map((g) => {
          const z = toZoned(g.starts_at)
          const own =
            g.is_home !== false ? bookingsForEvent(g, confirmedOnly(bookings.data ?? [])) : []
          const cabins = own.find((b) => b.cabin || b.cabin_guest)
          return (
            <li key={g.id}>
              <Card className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <div className="min-w-40">
                  <p className="font-semibold">
                    {g.teams?.name} {g.opponent ? `– ${g.opponent}` : ''}
                  </p>
                  <p className="text-sm text-slate-600">
                    {fmtDay(z.date)}, {z.time} · {eventLabel[g.type]} ·{' '}
                    {g.is_home ? 'Heim' : g.is_home === false ? 'Auswärts' : 'Heim/Auswärts offen'}
                  </p>
                </div>
                <div className="flex-1 text-sm">
                  {g.is_home ? (
                    own.length ? (
                      <>
                        <p>
                          {[...new Set(own.map((b) => fieldName(b.field_id)))].join(' + ')},{' '}
                          {fromMin(toMin(own[0].start_time))}–{fromMin(toMin(own[0].end_time))}
                        </p>
                        <p className="text-slate-600">
                          Kabine {cabins?.cabin ?? '–'} · Gäste {cabins?.cabin_guest ?? '–'}
                        </p>
                      </>
                    ) : (
                      <p className="text-amber-800">Noch kein Feld zugewiesen</p>
                    )
                  ) : (
                    <p className="text-slate-600">{g.location ?? 'Spielort offen'}</p>
                  )}
                </div>
                {g.is_home !== false && !own.length && (
                  <Button variant="secondary" onClick={() => setDialog({ game: g })}>
                    Platz zuweisen
                  </Button>
                )}
                {g.is_home === false && (
                  <Link
                    to={`/busse?tag=${monday}`}
                    className="text-sm font-semibold text-primary underline"
                  >
                    Bus planen
                  </Link>
                )}
              </Card>
            </li>
          )
        })}
      </ul>
      {dialog && (
        <GameDialog
          monday={monday}
          game={dialog.game}
          teams={teams}
          venues={venues.data ?? []}
          weekBookings={confirmedOnly(bookings.data ?? [])}
          unavailable={off}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}
