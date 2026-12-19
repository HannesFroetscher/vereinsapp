import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../auth/useAuth'
import { useActivePlayerCounts, useMyTeamIds, useTeams } from './api'

export function HomePage() {
  const { state } = useAuth()
  const { teams, isLoading } = useTeams()
  const mine = useMyTeamIds()
  const myTeams = teams.filter((t) => mine.data?.includes(t.id))
  const counts = useActivePlayerCounts(myTeams.map((t) => t.id))
  const firstName =
    state.status === 'signedIn' ? (state.profile?.full_name.split(' ')[0] ?? '') : ''

  return (
    <Page>
      <PageHeader title={firstName ? `Hallo ${firstName}` : 'Start'} />
      {(isLoading || mine.isLoading) && <Spinner />}
      {!isLoading && !mine.isLoading && myTeams.length === 0 && (
        <EmptyState>
          Dir ist noch keine Mannschaft zugeordnet. Wende dich an die Vereinsleitung.
        </EmptyState>
      )}
      <h2 className="sr-only">Meine Mannschaften</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {myTeams.map((t) => (
          <li key={t.id}>
            <Link to={`/mannschaften/${t.id}`}>
              <Card className="hover:ring-primary">
                <p className="text-lg font-semibold">{t.name}</p>
                <p className="text-sm text-slate-600">{counts.data?.[t.id] ?? 0} aktive Spieler</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6">
        <Link to="/mannschaften" className="text-primary underline">
          Alle Mannschaften ansehen
        </Link>
      </p>
    </Page>
  )
}
