import { Link, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { addDays, formatDate, todayZoned, toUtcIso, toZoned, weekdayOf } from '../../lib/zonedTime'
import { EventBadge } from '../attendance/EventBadge'
import { useWeekGames } from './api'
import { WeekSummary } from './WeekSummary'

/** `/spielberichte` – Spiele einer Woche mit Ergebnis, Bericht und KI-Zusammenfassung. */
export function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const today = todayZoned()
  const day = params.get('woche') ?? today
  const monday = addDays(day, 1 - weekdayOf(day))
  const games = useWeekGames(monday)
  const go = (d: string) => setParams({ woche: d }, { replace: true })
  const label = `${formatDate(toUtcIso(monday, '12:00'))} – ${formatDate(toUtcIso(addDays(monday, 6), '12:00'))}`

  return (
    <Page>
      <PageHeader title="Spielberichte" />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          aria-label="Vorherige Woche"
          onClick={() => go(addDays(monday, -7))}
        >
          ←
        </Button>
        <span className="font-semibold">{label}</span>
        <Button variant="ghost" aria-label="Nächste Woche" onClick={() => go(addDays(monday, 7))}>
          →
        </Button>
        <Button variant="secondary" onClick={() => go(today)}>
          Diese Woche
        </Button>
      </div>
      <ErrorText>{games.error?.message}</ErrorText>
      {games.isLoading ? (
        <Spinner />
      ) : (games.data ?? []).length === 0 ? (
        <EmptyState>Keine Spiele in dieser Woche.</EmptyState>
      ) : (
        <>
          <WeekSummary monday={monday} games={games.data ?? []} />
          <ul className="space-y-3">
            {(games.data ?? []).map((g) => (
              <li key={g.id}>
                <Card>
                  <Link
                    to={`/anwesenheit/termin/${g.id}`}
                    className="flex items-center gap-3 hover:underline"
                  >
                    <EventBadge type={g.type} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">
                        {g.teams?.name}
                        {g.opponent
                          ? ` ${g.is_home === false ? 'bei' : 'gegen'} ${g.opponent}`
                          : ''}
                      </span>
                      <span className="block text-sm text-slate-600">
                        {formatDate(g.starts_at)} · {toZoned(g.starts_at).time}
                      </span>
                    </span>
                    <span className="text-xl font-bold whitespace-nowrap">
                      {g.goals_for !== null && g.goals_against !== null
                        ? `${g.goals_for} : ${g.goals_against}`
                        : '– : –'}
                    </span>
                  </Link>
                  {g.report ? (
                    <p className="mt-2 whitespace-pre-line text-slate-700">{g.report}</p>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">Noch kein Bericht.</p>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  )
}
