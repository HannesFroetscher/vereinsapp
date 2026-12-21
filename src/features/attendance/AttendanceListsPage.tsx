import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../auth/useAuth'
import { useMyTeamIds, useTeams, type Team } from '../teams/api'

/**
 * Reiter „Präsenzen“: alle Mannschaften mit ihrer Präsenzliste (Auswertung/Matrix)
 * und ihren Terminen. Eigene Mannschaften zuerst und bearbeitbar; die übrigen erst nach Klick auf
 * „Weitere Mannschaften“ und nur lesen (Admins dürfen alle bearbeiten; die Rechte prüft die
 * Datenbank). Wer keine eigene Mannschaft hat, sieht gleich alle.
 */
export function AttendanceListsPage() {
  const { teams, isLoading } = useTeams()
  const { isAdmin } = useAuth()
  const myIds = useMyTeamIds()
  const [showOthers, setShowOthers] = useState(false)
  if (isLoading || myIds.isLoading) {
    return (
      <Page>
        <PageHeader title="Präsenzen" />
        <Spinner />
      </Page>
    )
  }
  const mine = myIds.data ?? []
  const own = teams.filter((t) => mine.includes(t.id))
  const others = teams.filter((t) => !mine.includes(t.id))

  const row = (t: Team, editable: boolean) => (
    <li
      key={t.id}
      className="flex flex-wrap items-center gap-2 rounded-lg bg-white py-2 pr-2 pl-4 ring-1 ring-slate-200"
    >
      <span className="min-w-0 flex-1 font-semibold">
        {t.name}
        {!editable && <span className="ml-2 text-xs font-normal text-slate-500">nur lesen</span>}
      </span>
      <Link
        to={`/anwesenheit/${t.id}/auswertung`}
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-3 text-sm font-semibold text-white hover:bg-primary/90"
      >
        Präsenzliste
      </Link>
      <Link
        to={`/anwesenheit/${t.id}`}
        className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-primary ring-1 ring-slate-200 hover:bg-primary/10"
      >
        {editable ? 'Termine & Präsenz' : 'Termine'}
      </Link>
    </li>
  )

  const section = (title: string, list: Team[], editable: boolean) =>
    list.length > 0 && (
      <section className="mb-6" aria-label={title}>
        <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
          {title}
        </h2>
        <ul className="flex flex-col gap-2">{list.map((t) => row(t, editable))}</ul>
      </section>
    )

  return (
    <Page>
      <PageHeader title="Präsenzen" />
      {teams.length === 0 && <EmptyState>Noch keine Mannschaften angelegt.</EmptyState>}
      {section('Meine Mannschaften', own, true)}
      {own.length === 0 && section('Alle Mannschaften', others, isAdmin)}
      {own.length > 0 && others.length > 0 && !showOthers && (
        <Button variant="secondary" onClick={() => setShowOthers(true)}>
          Weitere Mannschaften ({others.length})
        </Button>
      )}
      {own.length > 0 && showOthers && section('Weitere Mannschaften', others, isAdmin)}
    </Page>
  )
}
