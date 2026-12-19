import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../auth/useAuth'
import { useMyTeamIds, useTeams } from '../teams/api'

/** Einstieg Anwesenheit: alle Mannschaften der aktuellen Saison, eigene zuerst. */
export function AttendanceOverviewPage() {
  const { teams, season, isLoading } = useTeams()
  const { isAdmin } = useAuth()
  const mine = useMyTeamIds().data ?? []
  if (isLoading) return <Spinner />
  const sorted = [...teams].sort(
    (a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)),
  )
  return (
    <Page>
      <PageHeader title={`Anwesenheit ${season?.name ?? ''}`.trim()} />
      {teams.length === 0 && (
        <EmptyState>Für die aktuelle Saison sind keine Mannschaften angelegt.</EmptyState>
      )}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((t) => {
          const editable = isAdmin || mine.includes(t.id)
          return (
            <li key={t.id}>
              <Card className="flex items-center justify-between gap-2 p-3">
                <Link to={`/anwesenheit/${t.id}`} className="flex min-h-11 flex-1 items-center">
                  <span className="font-medium">{t.name}</span>
                  {mine.includes(t.id) && (
                    <span className="ml-2 rounded bg-accent/15 px-1.5 text-xs font-semibold text-green-800">
                      bearbeitbar
                    </span>
                  )}
                  {!editable && <span className="ml-2 text-xs text-slate-500">nur lesen</span>}
                </Link>
                <Link
                  to={`/anwesenheit/${t.id}/auswertung`}
                  className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-primary"
                >
                  Auswertung
                </Link>
              </Card>
            </li>
          )
        })}
      </ul>
    </Page>
  )
}
