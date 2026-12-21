import { DEFAULT_HOME_CLUB } from '../../config/club'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { TeamColorPicker } from './TeamColorPicker'
import { Spinner } from '../../components/ui/Spinner'
import { ErrorText } from '../../components/ui/form'
import {
  useCanEditTeam,
  useDeletePlayer,
  usePlayers,
  useSavePlayer,
  useTeam,
  type Player,
} from './api'
import { PlayerForm } from './PlayerForm'
import { groupSquad } from './sortPlayers'

function age(birthDate: string | null): string {
  if (!birthDate) return ''
  return `Jg. ${birthDate.slice(0, 4)}`
}

export function TeamDetailPage() {
  const { teamId } = useParams()
  const team = useTeam(teamId)
  const players = usePlayers(teamId)
  const canEdit = useCanEditTeam(teamId)
  const save = useSavePlayer(teamId ?? '')
  const remove = useDeletePlayer(teamId ?? '')
  const [editing, setEditing] = useState<Player | 'new' | null>(null)

  if (team.isLoading || players.isLoading) return <Spinner />
  if (!team.data) {
    return (
      <Page>
        <EmptyState>Mannschaft nicht gefunden.</EmptyState>
      </Page>
    )
  }
  const all = players.data ?? []
  const { players: list, staff } = groupSquad(all)

  const renderRow = (p: Player) =>
    editing !== 'new' && editing?.id === p.id ? (
      <li key={p.id}>
        <Card>
          <PlayerForm
            player={p}
            allPlayers={all}
            busy={save.isPending}
            error={save.error?.message}
            onCancel={() => setEditing(null)}
            onSave={(v) => save.mutate(v, { onSuccess: () => setEditing(null) })}
          />
        </Card>
      </li>
    ) : (
      <li key={p.id}>
        <Card
          className={`flex items-center justify-between gap-2 ${p.is_active ? '' : 'opacity-50'}`}
        >
          <div>
            <p className="font-medium">
              <Link
                to={`/mannschaften/${p.team_id}/spieler/${p.id}`}
                className="hover:text-primary hover:underline"
              >
                {p.last_name} {p.first_name}
              </Link>
              {p.captain_role && (
                <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs font-bold text-primary">
                  {p.captain_role}
                </span>
              )}
              {!p.is_active && <span className="ml-2 text-xs text-slate-500">inaktiv</span>}
            </p>
            <p className="text-sm text-slate-500">
              {p.squad_role === 'co_trainer'
                ? 'Co-Trainer'
                : p.squad_role === 'betreuer'
                  ? 'Betreuer'
                  : age(p.birth_date)}
              {p.home_club !== DEFAULT_HOME_CLUB && ` · ${p.home_club}`}
            </p>
          </div>
          {canEdit && editing === null && (
            <div className="flex gap-1">
              <Button variant="ghost" onClick={() => setEditing(p)}>
                Bearbeiten
              </Button>
              <Button
                variant="ghost"
                onClick={() =>
                  save.mutate({
                    id: p.id,
                    first_name: p.first_name,
                    last_name: p.last_name,
                    birth_date: p.birth_date,
                    home_club: p.home_club,
                    captain_role: p.is_active ? null : p.captain_role,
                    squad_role: p.squad_role,
                    is_active: !p.is_active,
                  })
                }
              >
                {p.is_active ? 'Inaktiv setzen' : 'Aktivieren'}
              </Button>
              <Button
                variant="ghost"
                className="text-red-700"
                disabled={remove.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      `${p.first_name} ${p.last_name} endgültig löschen? Anwesenheit und Notizen dieser Person werden ebenfalls gelöscht. Das lässt sich nicht rückgängig machen.`,
                    )
                  )
                    remove.mutate(p.id)
                }}
              >
                Löschen
              </Button>
            </div>
          )}
        </Card>
      </li>
    )

  return (
    <Page>
      <Link to="/mannschaften" className="mb-2 inline-block text-sm text-primary underline">
        ← Alle Mannschaften
      </Link>
      <PageHeader
        title={team.data.name}
        actions={
          canEdit && editing === null ? (
            <Button onClick={() => setEditing('new')}>Spieler hinzufügen</Button>
          ) : undefined
        }
      />
      {canEdit && <TeamColorPicker teamId={team.data.id} color={team.data.color} />}
      {!canEdit && (
        <p className="mb-3 text-sm text-slate-600">
          Nur lesen – du bist nicht Trainer dieser Mannschaft.
        </p>
      )}
      {remove.error && (
        <div className="mb-3">
          <ErrorText>Löschen fehlgeschlagen: {remove.error.message}</ErrorText>
        </div>
      )}
      {editing === 'new' && (
        <Card className="mb-4">
          <h2 className="mb-3 font-semibold">Neuer Eintrag</h2>
          <PlayerForm
            allPlayers={all}
            busy={save.isPending}
            error={save.error?.message}
            onCancel={() => setEditing(null)}
            onSave={(p) => save.mutate(p, { onSuccess: () => setEditing(null) })}
          />
        </Card>
      )}
      {list.length === 0 && <EmptyState>Noch keine Spieler eingetragen.</EmptyState>}
      <ul className="space-y-2">{list.map(renderRow)}</ul>
      {staff.length > 0 && (
        <>
          <h2 className="mt-6 mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Co-Trainer & Betreuer
          </h2>
          <ul className="space-y-2">{staff.map(renderRow)}</ul>
        </>
      )}
    </Page>
  )
}
