import { useState } from 'react'
import { EventIcons } from '../buses/EventIcons'
import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { addDays, todayZoned, toUtcIso, toZoned } from '../../lib/zonedTime'
import { useEventPlace } from '../fields/useEventPlace'
import { useTodayEvents } from './api'
import { EditEventButton } from './EditEventButton'
import { EventBadge } from './EventBadge'
import { eventLabel } from './eventLabels'

/** Karte „Heute" auf der Startseite: direkter Weg zur Anwesenheit der heutigen Termine. */
export function TodayCard({ teamIds }: { teamIds: string[] }) {
  const [today] = useState(() => todayZoned())
  const events = useTodayEvents(
    teamIds,
    toUtcIso(today, '00:00'),
    toUtcIso(addDays(today, 1), '00:00'),
  )
  const placeOf = useEventPlace(today, today)
  if (teamIds.length === 0 || events.isLoading) return null
  const list = events.data ?? []

  return (
    <section className="mb-5">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">Heute</h2>
      {list.length === 0 ? (
        <Card className="text-slate-600">Heute stehen keine Termine an.</Card>
      ) : (
        <ul className="space-y-2">
          {list.map((e) => (
            <li key={e.id}>
              <Card className="flex min-h-11 items-center gap-2 hover:ring-primary">
                <Link
                  to={`/anwesenheit/termin/${e.id}`}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <EventBadge type={e.type} />
                  <span className="flex-1">
                    <span className="block font-semibold">
                      {toZoned(e.starts_at).time} · {eventLabel[e.type]} {e.teams?.name}
                      <EventIcons eventId={e.id} />
                    </span>
                    <span className="block text-sm text-slate-600">
                      {placeOf(e) ? `${placeOf(e)} · ` : ''}Präsenz erfassen →
                    </span>
                  </span>
                </Link>
                <EditEventButton event={e} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
