import { Card } from '../../components/ui/Card'
import type { WeekGame } from './api'
import { useWeekSummary } from './api'

/**
 * KI-Wochenzusammenfassung. Solange die Funktion noch nicht eingerichtet ist, zeigt der Kasten
 * eine kurze Übersicht ohne KI (Siege/Unentschieden/Niederlagen, Berichte vorhanden).
 */
export function WeekSummary({ monday, games }: { monday: string; games: WeekGame[] }) {
  const summary = useWeekSummary(monday)
  const played = games.filter((g) => g.goals_for !== null && g.goals_against !== null)
  const won = played.filter((g) => g.goals_for! > g.goals_against!).length
  const drawn = played.filter((g) => g.goals_for === g.goals_against).length
  const lost = played.length - won - drawn
  const withReport = games.filter((g) => g.report).length

  return (
    <Card className="mb-4 bg-primary/5">
      <h2 className="mb-1 font-semibold">Wochenüberblick</h2>
      <p className="text-sm text-slate-700">
        {games.length} Spiele · {won} Siege · {drawn} Unentschieden · {lost} Niederlagen ·{' '}
        {withReport} Berichte
      </p>
      {summary.data?.summary && (
        <div className="mt-3 border-t border-slate-200 pt-3">
          <p className="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            KI-Zusammenfassung
          </p>
          <p className="whitespace-pre-line">{summary.data.summary}</p>
        </div>
      )}
    </Card>
  )
}
