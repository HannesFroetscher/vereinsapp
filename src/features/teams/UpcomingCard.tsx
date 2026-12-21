import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { addDays, formatDate, todayZoned, toUtcIso, toZoned } from '../../lib/zonedTime'
import { useTodayEvents } from '../attendance/api'
import { EventBadge } from '../attendance/EventBadge'
import { eventLabel } from '../attendance/eventLabels'
import { ClubRsvp } from '../club/ClubRsvp'
import { clubKindLabel, useClubEvents } from '../club/api'
import { useEventPlace } from '../fields/useEventPlace'

/** Tage, die „Demnächst“ für Termine der eigenen Mannschaften vorausschaut. */
export const TEAM_DAYS = 7
/** Wichtige Vereinstermine werden länger im Voraus gezeigt. */
export const CLUB_DAYS = 60
const MAX_ITEMS = 8

type Item =
  | { kind: 'team'; id: string; at: string; node: ReactNode }
  | { kind: 'club'; id: string; at: string; node: ReactNode }

/** Startseite „Demnächst“: Termine der eigenen Mannschaften und wichtige Vereinstermine. */
export function UpcomingCard({ teamIds }: { teamIds: string[] }) {
  const [today] = useState(() => todayZoned())
  const tomorrow = addDays(today, 1)
  const team = useTodayEvents(
    teamIds,
    toUtcIso(tomorrow, '00:00'),
    toUtcIso(addDays(tomorrow, TEAM_DAYS), '00:00'),
  )
  const club = useClubEvents(
    toUtcIso(today, '00:00'),
    toUtcIso(addDays(today, CLUB_DAYS), '00:00'),
    true,
  )
  const placeOf = useEventPlace(tomorrow, addDays(tomorrow, TEAM_DAYS - 1))
  if ((teamIds.length > 0 && team.isLoading) || club.isLoading) return null

  const when = (iso: string) => `${formatDate(iso)}, ${toZoned(iso).time}`
  const items: Item[] = [
    ...(teamIds.length ? (team.data ?? []) : []).map((e) => ({
      kind: 'team' as const,
      id: e.id,
      at: e.starts_at,
      node: (
        <Link to={`/anwesenheit/termin/${e.id}`}>
          <Card className="flex min-h-11 items-center gap-3 p-3 hover:ring-primary">
            <EventBadge type={e.type} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">
                {eventLabel[e.type]} {e.teams?.name}
                {e.opponent ? ` – ${e.opponent}` : ''}
              </span>
              <span className="block text-sm text-slate-600">
                {[when(e.starts_at), placeOf(e)].filter(Boolean).join(' · ')}
              </span>
            </span>
          </Card>
        </Link>
      ),
    })),
    ...(club.data ?? []).map((c) => ({
      kind: 'club' as const,
      id: c.id,
      at: c.starts_at,
      node: (
        <Card className="border-l-4 border-amber-400 p-3">
          <Link to="/kalender" className="flex min-h-11 items-center gap-3">
            <span aria-hidden="true" className="text-xl text-amber-500">
              ★
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{c.title}</span>
              <span className="block text-sm text-slate-600">
                {when(c.starts_at)} · {clubKindLabel[c.kind]}
                {c.location ? ` · ${c.location}` : ''}
              </span>
            </span>
          </Link>
          <ClubRsvp eventId={c.id} past={false} />
        </Card>
      ),
    })),
  ]
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, MAX_ITEMS)

  return (
    <section className="mb-5">
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
        Demnächst
      </h2>
      {items.length === 0 ? (
        <Card className="text-slate-600">In den nächsten Tagen stehen keine Termine an.</Card>
      ) : (
        <ul className="space-y-2">
          {items.map((it) => (
            <li key={`${it.kind}-${it.id}`}>{it.node}</li>
          ))}
        </ul>
      )}
    </section>
  )
}
