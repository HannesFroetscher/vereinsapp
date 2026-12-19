import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../auth/useAuth'
import { BackToAdmin } from './AdminPage'
import {
  useInviteTrainer,
  useSeasons,
  useSetRole,
  useSetTrainerTeams,
  useTeamsOfSeason,
  useTrainers,
  type AppRole,
  type ProfileWithTeams,
  type Team,
} from './api'

function TeamCheckboxes({
  teams,
  selected,
  onChange,
}: {
  teams: Team[]
  selected: string[]
  onChange: (ids: string[]) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {teams.map((t) => {
        const checked = selected.includes(t.id)
        return (
          <label
            key={t.id}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 ring-1 ${
              checked ? 'bg-primary/10 ring-primary' : 'bg-white ring-slate-300'
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={() =>
                onChange(checked ? selected.filter((id) => id !== t.id) : [...selected, t.id])
              }
            />
            {t.name}
          </label>
        )
      })}
    </div>
  )
}

function TrainerRow({
  trainer,
  teams,
  isSelf,
}: {
  trainer: ProfileWithTeams
  teams: Team[]
  isSelf: boolean
}) {
  const setTeams = useSetTrainerTeams()
  const setRole = useSetRole()
  const scope = teams.map((t) => t.id)
  const [selected, setSelected] = useState(trainer.team_ids.filter((id) => scope.includes(id)))
  const dirty =
    selected.length !== trainer.team_ids.filter((id) => scope.includes(id)).length ||
    selected.some((id) => !trainer.team_ids.includes(id))

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{trainer.full_name || 'Ohne Namen'}</p>
        <select
          aria-label={`Rolle von ${trainer.full_name}`}
          className={`${inputClass} w-auto`}
          value={trainer.role}
          disabled={isSelf || setRole.isPending}
          onChange={(e) =>
            setRole.mutate({ profileId: trainer.id, role: e.target.value as AppRole })
          }
        >
          <option value="trainer">Trainer</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <TeamCheckboxes teams={teams} selected={selected} onChange={setSelected} />
      <div className="mt-3 flex items-center gap-3">
        <Button
          variant="secondary"
          disabled={!dirty || setTeams.isPending}
          onClick={() =>
            setTeams.mutate({ profileId: trainer.id, teamIds: selected, scopeTeamIds: scope })
          }
        >
          Zuordnung speichern
        </Button>
        <ErrorText>{setTeams.error?.message ?? setRole.error?.message}</ErrorText>
      </div>
    </Card>
  )
}

function InviteForm({ teams }: { teams: Team[] }) {
  const invite = useInviteTrainer()
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<AppRole>('trainer')
  const [teamIds, setTeamIds] = useState<string[]>([])
  const [done, setDone] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setDone(null)
    const ok = await invite
      .mutateAsync({
        email: email.trim(),
        full_name: fullName.trim(),
        team_ids: teamIds,
        role,
      })
      .then(() => true)
      .catch(() => false)
    if (!ok) return
    setDone(`Einladung an ${email.trim()} wurde verschickt.`)
    setEmail('')
    setFullName('')
    setTeamIds([])
    setRole('trainer')
  }

  return (
    <Card className="mb-6">
      <h2 className="mb-3 font-semibold">Trainer einladen</h2>
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <input
              className={inputClass}
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field label="E-Mail">
            <input
              type="email"
              className={inputClass}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Rolle">
          <select
            className={`${inputClass} w-auto`}
            value={role}
            onChange={(e) => setRole(e.target.value as AppRole)}
          >
            <option value="trainer">Trainer</option>
            <option value="admin">Admin</option>
          </select>
        </Field>
        <div>
          <p className="mb-1 text-sm font-medium">Mannschaften</p>
          <TeamCheckboxes teams={teams} selected={teamIds} onChange={setTeamIds} />
        </div>
        <ErrorText>{invite.error?.message}</ErrorText>
        {done && (
          <p role="status" className="text-sm text-green-700">
            {done}
          </p>
        )}
        <Button type="submit" disabled={invite.isPending}>
          {invite.isPending ? 'Wird eingeladen …' : 'Einladung senden'}
        </Button>
      </form>
    </Card>
  )
}

export function TrainersAdmin() {
  const { state } = useAuth()
  const seasons = useSeasons()
  const current = seasons.data?.find((s) => s.is_current)
  const teams = useTeamsOfSeason(current?.id)
  const trainers = useTrainers()
  const myId = state.status === 'signedIn' ? state.session.user.id : ''

  return (
    <Page>
      <BackToAdmin />
      <PageHeader title="Trainer" />
      {(trainers.isLoading || teams.isLoading || seasons.isLoading) && <Spinner />}
      <InviteForm teams={teams.data ?? []} />
      <div className="space-y-3">
        {trainers.data?.map((t) => (
          <TrainerRow
            key={`${t.id}-${t.team_ids.join()}`}
            trainer={t}
            teams={teams.data ?? []}
            isSelf={t.id === myId}
          />
        ))}
      </div>
    </Page>
  )
}
