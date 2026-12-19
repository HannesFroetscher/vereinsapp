import { Page } from '../components/ui/Page'
import { PageHeader } from '../components/ui/PageHeader'
import { useAuth } from '../features/auth/useAuth'

/** Vorläufige Startseite (wird in AP-1.8 ersetzt). */
export function HomePlaceholder() {
  const { state } = useAuth()
  const name = state.status === 'signedIn' ? state.profile?.full_name : ''
  return (
    <Page>
      <PageHeader title={`Hallo ${name ?? ''}`.trim()} />
    </Page>
  )
}
