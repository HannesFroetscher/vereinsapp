import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useMyTeamIds, useTeams } from './api'

export function TeamsPage() {
  const { teams, season, isLoading } = useTeams()
  const mine = useMyTeamIds().data ?? []
  if (isLoading) return <Spinner />
  const sorted = [...teams].sort(
    (a, b) => Number(mine.includes(b.id)) - Number(mine.includes(a.id)),
  )
  return (
    <Page>
      <PageHeader
        title={`Mannschaften ${season?.name ?? ''}`.trim()}
        actions={
          <Link
            to="/mannschaften/jugendliste"
            className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-primary ring-1 ring-slate-200 hover:bg-primary/10"
          >
            Gesamte Jugendliste
          </Link>
        }
      />
      {teams.length === 0 && (
        <EmptyState>Für die aktuelle Saison sind keine Mannschaften angelegt.</EmptyState>
      )}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((t) => (
          <li key={t.id}>
            <Link to={`/mannschaften/${t.id}`}>
              <Card className="flex items-center justify-between hover:ring-primary">
                <span className="font-medium">{t.name}</span>
                {mine.includes(t.id) && (
                  <span className="text-xs font-semibold text-primary">meine</span>
                )}
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  )
}
