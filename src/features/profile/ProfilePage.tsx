import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import type { AppRole } from '../admin/api'
import { roleLabel } from '../admin/roles'
import { useAuth } from '../auth/useAuth'
import { AccessSection } from './AccessSection'
import { useProfile, useSaveFullName } from './api'
import { DetailsCard, HistoryCard, LicensesCard } from './TrainerData'

/**
 * Profil mit Zugang und Trainerdaten. `/profil`: eigenes Profil (aus „Mehr“).
 * `/admin/trainer/:profileId`: Admin sieht und bearbeitet jedes Profil.
 */
export function ProfilePage() {
  const { profileId } = useParams()
  const { state, isAdmin } = useAuth()
  const myId = state.status === 'signedIn' ? state.session.user.id : undefined
  const id = profileId ?? myId
  const profile = useProfile(id)
  const isSelf = id === myId
  const back = profileId ? (
    <Link to="/admin/trainer" className="mb-2 inline-block text-sm text-primary underline">
      ← Benutzer & Trainer
    </Link>
  ) : (
    <Link to="/mehr" className="mb-2 inline-block text-sm text-primary underline">
      ← Mehr
    </Link>
  )

  if (profile.isLoading)
    return (
      <Page>
        {back}
        <Spinner />
      </Page>
    )
  if (!profile.data || !id)
    return (
      <Page>
        {back}
        <EmptyState>Profil nicht gefunden.</EmptyState>
      </Page>
    )
  const p = profile.data
  return (
    <Page>
      {back}
      <PageHeader title={isSelf ? 'Mein Profil' : p.full_name || 'Profil'} />
      <NameCard key={p.full_name} id={p.id} fullName={p.full_name} role={p.role} />
      <AccessSection
        profileId={p.id}
        username={p.username}
        fullName={p.full_name}
        isSelf={isSelf}
        isAdmin={isAdmin}
      />
      <DetailsCard profileId={p.id} />
      <LicensesCard profileId={p.id} />
      <HistoryCard profileId={p.id} />
    </Page>
  )
}

function NameCard({ id, fullName, role }: { id: string; fullName: string; role: AppRole }) {
  const save = useSaveFullName()
  const [name, setName] = useState(fullName)
  return (
    <Card className="mb-4">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) save.mutate({ id, full_name: name.trim() })
        }}
      >
        <div className="min-w-48 flex-1">
          <Field label="Name">
            <input
              className={inputClass}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
        </div>
        <Button
          type="submit"
          variant="secondary"
          disabled={save.isPending || !name.trim() || name.trim() === fullName}
        >
          Speichern
        </Button>
      </form>
      <p className="mt-2 text-sm text-slate-600">Rolle: {roleLabel[role]}</p>
      <ErrorText>{save.error?.message}</ErrorText>
    </Card>
  )
}
