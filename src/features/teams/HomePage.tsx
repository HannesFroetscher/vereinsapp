import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { TodayCard } from '../attendance/TodayCard'
import { useAuth } from '../auth/useAuth'
import { FieldRequestsCard } from '../fields/FieldRequestsCard'
import { NotificationsCard } from '../notifications/NotificationsCard'
import { useActivePlayerCounts, useMyTeamIds, useTeams } from './api'
import { UpcomingCard } from './UpcomingCard'

export function HomePage() {
  const { state, isAdmin } = useAuth()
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
      <NotificationsCard />
      {isAdmin && <FieldRequestsCard linkToPlan />}
      <TodayCard teamIds={myTeams.map((t) => t.id)} />
      {!mine.isLoading && <UpcomingCard teamIds={myTeams.map((t) => t.id)} />}
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
        Meine Mannschaften
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {myTeams.map((t) => (
          <li key={t.id}>
            <Card>
              <Link to={`/mannschaften/${t.id}`} className="block hover:text-primary">
                <p className="text-lg font-semibold">{t.name}</p>
                <p className="text-sm text-slate-600">{counts.data?.[t.id] ?? 0} aktive Spieler</p>
              </Link>
              <div className="mt-2 flex gap-4 text-sm font-semibold text-primary">
                <Link to={`/anwesenheit/${t.id}`} className="py-2">
                  Termine
                </Link>
                <Link to={`/anwesenheit/${t.id}/auswertung`} className="py-2">
                  Auswertung
                </Link>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <Link
          to="/mannschaften"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-white hover:bg-primary-dark"
        >
          👥 Alle Mannschaftskader
        </Link>
        <Link
          to="/spielberichte"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-white hover:bg-primary-dark"
        >
          ⚽ Spielberichte aller Mannschaften
        </Link>
      </div>
    </Page>
  )
}
