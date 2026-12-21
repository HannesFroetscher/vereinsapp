import { Link, useParams } from 'react-router'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useCanEditTeam, usePlayer, usePlayerStats, useTeam } from './api'
import { PlayerNotes } from './PlayerNotes'

const roleLabel = { spieler: 'Spieler', co_trainer: 'Co-Trainer', betreuer: 'Betreuer' } as const

/** Spielerseite: Stammdaten, Anwesenheit der Saison, Notizen (nur eigene Mannschaft). */
export function PlayerPage() {
  const { teamId, playerId } = useParams()
  const player = usePlayer(playerId)
  const team = useTeam(teamId)
  const canEdit = useCanEditTeam(teamId)
  const stats = usePlayerStats(playerId, team.data?.season_id)

  if (player.isLoading || team.isLoading) return <Spinner />
  if (!player.data || !team.data || player.data.team_id !== team.data.id) {
    return (
      <Page>
        <EmptyState>Person nicht gefunden.</EmptyState>
      </Page>
    )
  }
  const p = player.data
  const s = stats.data

  return (
    <Page>
      <Link
        to={`/mannschaften/${team.data.id}`}
        className="mb-2 inline-block text-sm text-primary underline"
      >
        ← {team.data.name}
      </Link>
      <PageHeader title={`${p.first_name} ${p.last_name}`.trim()} />
      <Card className="mb-5">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-slate-500">Rolle</dt>
            <dd className="font-medium">
              {roleLabel[p.squad_role]}
              {p.captain_role ? ` (${p.captain_role})` : ''}
              {!p.is_active && ' · inaktiv'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Geburtsdatum</dt>
            <dd className="font-medium">
              {p.birth_date ? p.birth_date.split('-').reverse().join('.') : '–'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Stammverein</dt>
            <dd className="font-medium">{p.home_club}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Anwesend</dt>
            <dd className="font-medium">
              {s
                ? `${s.present} / ${s.events_total} (${Number(s.present_pct).toLocaleString('de-DE', { minimumFractionDigits: 1 })} %)`
                : '–'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Entsch. / unentsch.</dt>
            <dd className="font-medium">{s ? `${s.excused} / ${s.unexcused}` : '–'}</dd>
          </div>
        </dl>
      </Card>
      {canEdit ? (
        <PlayerNotes playerId={p.id} />
      ) : (
        <p className="text-sm text-slate-600">
          Notizen sind nur für die Trainer dieser Mannschaft sichtbar.
        </p>
      )}
    </Page>
  )
}
