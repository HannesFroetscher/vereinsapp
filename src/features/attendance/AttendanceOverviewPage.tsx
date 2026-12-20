import { Link, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../auth/useAuth'
import { useMyTeamIds, useTeams, type Team } from '../teams/api'

/**
 * Einstieg „Termine“ (Termine und Anwesenheit): zuerst nur die eigenen Mannschaften, darunter
 * „Alle Mannschaften ansehen“ (`?alle=1`). Ohne eigene Mannschaft gleich alle.
 */
export function AttendanceOverviewPage() {
  const { teams, season, isLoading } = useTeams()
  const { isAdmin } = useAuth()
  const myIds = useMyTeamIds()
  const [params, setParams] = useSearchParams()
  if (isLoading || myIds.isLoading) return <Spinner />
  const mine = myIds.data ?? []
  const own = teams.filter((t) => mine.includes(t.id))
  const others = teams.filter((t) => !mine.includes(t.id))
  const showAll = params.get('alle') === '1' || own.length === 0

  const row = (t: Team) => {
    const editable = isAdmin || mine.includes(t.id)
    return (
      <li key={t.id}>
        <Card className="flex items-center justify-between gap-2 p-3">
          <Link to={`/anwesenheit/${t.id}`} className="flex min-h-11 flex-1 items-center">
            <span className="font-medium">{t.name}</span>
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
  }

  return (
    <Page>
      <PageHeader title={`Termine & Anwesenheit ${season?.name ?? ''}`.trim()} />
      {teams.length === 0 && (
        <EmptyState>Für die aktuelle Saison sind keine Mannschaften angelegt.</EmptyState>
      )}
      {own.length > 0 && (
        <>
          <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
            Meine Mannschaften
          </h2>
          <ul className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{own.map(row)}</ul>
        </>
      )}
      {showAll && others.length > 0 && (
        <>
          {own.length > 0 && (
            <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
              Alle anderen Mannschaften
            </h2>
          )}
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{others.map(row)}</ul>
        </>
      )}
      {own.length > 0 && others.length > 0 && (
        <Button
          variant="secondary"
          className="mt-2"
          onClick={() => setParams(showAll ? {} : { alle: '1' }, { replace: true })}
        >
          {showAll ? 'Nur meine Mannschaften' : 'Alle Mannschaften ansehen'}
        </Button>
      )}
    </Page>
  )
}
