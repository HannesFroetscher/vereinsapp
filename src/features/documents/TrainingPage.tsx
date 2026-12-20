import { Link } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'

/** Reiter „Training“: oben die Trainingsphilosophie (PDF); Trainingsinhalte folgen später. */
export function TrainingPage() {
  return (
    <Page>
      <PageHeader title="Training" />
      <Link
        to="/training/philosophie"
        className="mb-6 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-white hover:bg-primary/90"
      >
        <span aria-hidden="true">📘</span> Trainingsphilosophie
      </Link>
      <EmptyState>Trainingsinhalte kommen bald.</EmptyState>
    </Page>
  )
}
