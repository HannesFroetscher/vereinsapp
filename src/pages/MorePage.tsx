import { Link, useNavigate } from 'react-router'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Page } from '../components/ui/Page'
import { PageHeader } from '../components/ui/PageHeader'
import { roleLabel } from '../features/admin/roles'
import { useAuth } from '../features/auth/useAuth'

export function MorePage() {
  const { state, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const profile = state.status === 'signedIn' ? state.profile : null
  const email = state.status === 'signedIn' ? state.session.user.email : ''
  return (
    <Page>
      <PageHeader title="Mehr" />
      <Card className="mb-4">
        <p className="font-semibold">{profile?.full_name || 'Ohne Namen'}</p>
        <p className="text-sm text-slate-600">
          {profile?.username ? `Benutzername: ${profile.username}` : email}
        </p>
        <p className="mt-1 text-sm text-slate-600">{roleLabel[profile?.role ?? 'trainer']}</p>
        <Link
          to="/profil"
          className="mt-2 inline-block text-sm font-semibold text-primary underline"
        >
          Mein Profil, Passwort, Lizenzen
        </Link>
      </Card>
      <div className="flex flex-col gap-3">
        <Link
          to="/dokumente"
          className="flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-primary ring-1 ring-slate-200"
        >
          Wichtige Dokumente
        </Link>
        <Link
          to="/feedback"
          className="flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-primary ring-1 ring-slate-200"
        >
          Feedback an den Verein
        </Link>
        {isAdmin && (
          <Link
            to="/admin"
            className="flex min-h-11 items-center rounded-lg bg-white px-4 font-semibold text-primary ring-1 ring-slate-200"
          >
            Verwaltung
          </Link>
        )}
        <Button
          variant="secondary"
          onClick={() => {
            // erst zur Startseite, dann abmelden: wer sich danach anmeldet (z. B. ein anderer
            // Trainer), landet auf der Startseite und nicht unter „Mehr“
            navigate('/', { replace: true })
            void signOut()
          }}
        >
          Abmelden
        </Button>
      </div>
    </Page>
  )
}
