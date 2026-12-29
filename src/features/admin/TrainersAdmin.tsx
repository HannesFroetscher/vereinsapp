import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from '../auth/useAuth'
import { BackToAdmin } from './AdminPage'
import {
  useManageUser,
  useSeasons,
  useSetRole,
  useSetTrainerTeams,
  useTeamsOfSeason,
  useTrainers,
  type AppRole,
  type ProfileWithTeams,
  type Team,
} from './api'
import { confirmDeleteUser } from './deleteUser'
import { ROLES, roleLabel } from './roles'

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
  onDeleted,
}: {
  trainer: ProfileWithTeams
  teams: Team[]
  isSelf: boolean
  onDeleted: (text: string) => void
}) {
  const setTeams = useSetTrainerTeams()
  const setRole = useSetRole()
  const manage = useManageUser()
  const name = trainer.full_name || trainer.username || 'Ohne Namen'
  const scope = teams.map((t) => t.id)
  const [selected, setSelected] = useState(trainer.team_ids.filter((id) => scope.includes(id)))
  const dirty =
    selected.length !== trainer.team_ids.filter((id) => scope.includes(id)).length ||
    selected.some((id) => !trainer.team_ids.includes(id))

  const [open, setOpen] = useState(false)
  const teamNames = teams.filter((t) => trainer.team_ids.includes(t.id)).map((t) => t.name)
  const fn = `${roleLabel[trainer.role]} · ${
    teamNames.length ? teamNames.join(', ') : 'keine Mannschaft'
  }`

  return (
    <li className="rounded-lg bg-white ring-1 ring-slate-200">
      <button
        type="button"
        aria-expanded={open}
        className="flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left"
        onClick={() => setOpen(!open)}
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{trainer.full_name || 'Ohne Namen'}</span>
          <span className="block text-sm text-slate-600">{fn}</span>
        </span>
        <span aria-hidden="true" className="text-slate-500">
          {open ? '▲' : '▼'}
        </span>
      </button>
      {open && (
        <div className="border-t border-slate-200 px-4 py-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600">
              {trainer.username ? `Benutzername: ${trainer.username}` : 'Anmeldung mit E-Mail'}
            </p>
            <select
              aria-label={`Rolle von ${trainer.full_name}`}
              className={`${inputClass} w-auto`}
              value={trainer.role}
              disabled={isSelf || setRole.isPending}
              onChange={(e) =>
                setRole.mutate({ profileId: trainer.id, role: e.target.value as AppRole })
              }
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabel[r]}
                </option>
              ))}
            </select>
          </div>
          <p className="mb-1 text-sm font-medium">Mannschaften</p>
          <TeamCheckboxes teams={teams} selected={selected} onChange={setSelected} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              disabled={!dirty || setTeams.isPending}
              onClick={() =>
                setTeams.mutate({ profileId: trainer.id, teamIds: selected, scopeTeamIds: scope })
              }
            >
              Zuordnung speichern
            </Button>
            <Link
              to={`/admin/trainer/${trainer.id}`}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-primary ring-1 ring-slate-200 hover:bg-primary/10"
            >
              Profil & Zugang
            </Link>
            {!isSelf && (
              <Button
                variant="ghost"
                className="text-red-700 hover:bg-red-50"
                disabled={manage.isPending}
                onClick={() => {
                  if (!confirmDeleteUser(name)) return
                  // mutateAsync: die Zeile verschwindet mit dem Neuladen der Liste
                  manage
                    .mutateAsync({ action: 'delete', user_id: trainer.id })
                    .then(() => onDeleted(`Profil „${name}“ wurde gelöscht.`))
                    .catch(() => undefined) // Meldung steht in manage.error
                }}
              >
                {manage.isPending ? 'Wird gelöscht …' : '🗑 Profil löschen'}
              </Button>
            )}
            <ErrorText>
              {setTeams.error?.message ?? setRole.error?.message ?? manage.error?.message}
            </ErrorText>
          </div>
        </div>
      )}
    </li>
  )
}

function CreateUserForm({
  teams,
  onDone,
  onCancel,
}: {
  teams: Team[]
  onDone: (text: string) => void
  onCancel: () => void
}) {
  const manage = useManageUser()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<AppRole>('trainer')
  const [teamIds, setTeamIds] = useState<string[]>([])
  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const name = username.trim().toLowerCase()
    const ok = await manage
      .mutateAsync({
        action: 'create',
        username: name,
        password,
        full_name: fullName.trim(),
        team_ids: teamIds,
        role,
      })
      .then(() => true)
      .catch(() => false)
    if (!ok) return
    onDone(`Profil „${name}“ wurde angelegt. Gib Benutzername und Passwort persönlich weiter.`)
  }

  return (
    <Card className="mb-6">
      <h2 className="mb-3 font-semibold">Neues Profil anlegen</h2>
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid gap-3 md:grid-cols-3">
          <Field label="Name">
            <input
              className={inputClass}
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field label="Benutzername">
            <input
              className={inputClass}
              required
              autoCapitalize="none"
              autoComplete="off"
              pattern="[A-Za-z0-9._\-]{3,30}"
              title="3–30 Zeichen: Buchstaben a–z, Ziffern, Punkt, Unterstrich, Bindestrich"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field label="Passwort (mind. 10 Zeichen)">
            <input
              className={inputClass}
              required
              minLength={10}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Rolle">
          <select
            className={`${inputClass} w-auto`}
            value={role}
            onChange={(e) => setRole(e.target.value as AppRole)}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {roleLabel[r]}
              </option>
            ))}
          </select>
        </Field>
        <div>
          <p className="mb-1 text-sm font-medium">Mannschaften</p>
          <TeamCheckboxes teams={teams} selected={teamIds} onChange={setTeamIds} />
        </div>
        <ErrorText>{manage.error?.message}</ErrorText>
        <div className="flex gap-2">
          <Button type="submit" disabled={manage.isPending}>
            {manage.isPending ? 'Wird angelegt …' : 'Profil anlegen'}
          </Button>
          <Button variant="ghost" onClick={onCancel}>
            Abbrechen
          </Button>
        </div>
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
  const [creating, setCreating] = useState(false)
  const [done, setDone] = useState('')

  return (
    <Page>
      <BackToAdmin />
      <PageHeader
        title="Benutzer & Trainer"
        actions={
          !creating && (
            <Button
              onClick={() => {
                setDone('')
                setCreating(true)
              }}
            >
              + Neues Profil
            </Button>
          )
        }
      />
      {(trainers.isLoading || teams.isLoading || seasons.isLoading) && <Spinner />}
      {done && (
        <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {done}
        </p>
      )}
      {creating && (
        <CreateUserForm
          teams={teams.data ?? []}
          onCancel={() => setCreating(false)}
          onDone={(text) => {
            setCreating(false)
            setDone(text)
          }}
        />
      )}
      <ul className="space-y-2">
        {trainers.data?.map((t) => (
          <TrainerRow
            key={`${t.id}-${t.team_ids.join()}-${teams.data?.length ?? 0}`}
            trainer={t}
            teams={teams.data ?? []}
            isSelf={t.id === myId}
            onDeleted={setDone}
          />
        ))}
      </ul>
    </Page>
  )
}
