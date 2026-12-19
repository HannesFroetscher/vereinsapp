import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { defaultFieldNeed } from '../fields/grid'
import { DEFAULT_TEAM_COLOR, SUGGESTED_COLORS } from '../fields/teamColors'
import { BackToAdmin } from './AdminPage'
import { useDeleteTeam, useSaveTeam, useSeasons, useTeamsOfSeason, type Team } from './api'

function TeamRow({ team }: { team: Team }) {
  const save = useSaveTeam()
  const del = useDeleteTeam()
  const [name, setName] = useState(team.name)
  const [order, setOrder] = useState(team.sort_order)
  const [color, setColor] = useState(team.color ?? DEFAULT_TEAM_COLOR)
  const [need, setNeed] = useState(team.field_need)
  const dirty =
    name !== team.name ||
    order !== team.sort_order ||
    color !== (team.color ?? DEFAULT_TEAM_COLOR) ||
    need !== team.field_need

  return (
    <Card className="flex flex-wrap items-end gap-2">
      <div className="min-w-40 flex-1">
        <Field label="Name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
      </div>
      <div className="w-24">
        <Field label="Reihenfolge">
          <input
            type="number"
            className={inputClass}
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
          />
        </Field>
      </div>
      <div className="w-20">
        <Field label="Farbe">
          <input
            type="color"
            className="h-11 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
            value={color}
            onChange={(e) => setColor(e.target.value.toUpperCase())}
          />
        </Field>
      </div>
      <div className="w-44">
        <Field label="Spiele auf">
          <select className={inputClass} value={need} onChange={(e) => setNeed(e.target.value)}>
            <option value="halb">halbem Feld</option>
            <option value="ganz">ganzem Feld</option>
          </select>
        </Field>
      </div>
      <Button
        variant="secondary"
        disabled={!dirty || save.isPending}
        onClick={() =>
          save.mutate({
            id: team.id,
            season_id: team.season_id,
            name: name.trim(),
            sort_order: order,
            color,
            field_need: need,
          })
        }
      >
        Speichern
      </Button>
      <Button
        variant="danger"
        disabled={del.isPending}
        onClick={() => {
          if (
            window.confirm(
              `„${team.name}“ löschen? Alle Spieler und Termine dieser Mannschaft werden gelöscht.`,
            )
          ) {
            del.mutate(team.id)
          }
        }}
      >
        Löschen
      </Button>
      <div className="w-full">
        <ErrorText>{save.error?.message ?? del.error?.message}</ErrorText>
      </div>
    </Card>
  )
}

export function TeamsAdmin() {
  const seasons = useSeasons()
  const current = seasons.data?.find((s) => s.is_current)
  const teams = useTeamsOfSeason(current?.id)
  const save = useSaveTeam()
  const [name, setName] = useState('')

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!current) return
    const maxOrder = Math.max(0, ...(teams.data ?? []).map((t) => t.sort_order))
    const ok = await save
      .mutateAsync({
        season_id: current.id,
        name: name.trim(),
        sort_order: maxOrder + 1,
        color: SUGGESTED_COLORS[(teams.data ?? []).length % SUGGESTED_COLORS.length],
        field_need: defaultFieldNeed(name.trim()),
      })
      .then(() => true)
      .catch(() => false)
    if (!ok) return
    setName('')
  }

  return (
    <Page>
      <BackToAdmin />
      <PageHeader title={`Mannschaften ${current ? current.name : ''}`.trim()} />
      {(seasons.isLoading || teams.isLoading) && <Spinner />}
      {seasons.data && !current && (
        <EmptyState>Lege zuerst eine Saison an und markiere sie als aktuell.</EmptyState>
      )}
      {current && (
        <>
          <div className="mb-6 space-y-2">
            {teams.data?.map((t) => (
              <TeamRow key={t.id} team={t} />
            ))}
          </div>
          <Card>
            <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
              <div className="min-w-40 flex-1">
                <Field label="Neue Mannschaft">
                  <input
                    className={inputClass}
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
              </div>
              <Button type="submit" disabled={save.isPending}>
                Hinzufügen
              </Button>
            </form>
            <ErrorText>{save.error?.message}</ErrorText>
          </Card>
        </>
      )}
    </Page>
  )
}
