import { EmptyState } from '../components/ui/EmptyState'
import { Page } from '../components/ui/Page'
import { PageHeader } from '../components/ui/PageHeader'

export function ComingSoonPage({ title }: { title: string }) {
  return (
    <Page>
      <PageHeader title={title} />
      <EmptyState>Kommt bald.</EmptyState>
    </Page>
  )
}
