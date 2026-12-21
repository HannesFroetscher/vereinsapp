import { Link } from 'react-router'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { useUnitCounts } from '../training/api'
import { TRAINING_CATEGORIES } from '../training/categories'

/** Reiter „Training“: oben die Trainingsphilosophie (PDF), darunter die Kategorien der Übungen. */
export function TrainingPage() {
  const counts = useUnitCounts()
  return (
    <Page>
      <PageHeader title="Training" />
      <Link
        to="/training/philosophie"
        className="mb-6 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-semibold text-white hover:bg-primary/90"
      >
        <span aria-hidden="true">📘</span> Trainingsphilosophie
      </Link>
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
        Trainingsübungen
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {TRAINING_CATEGORIES.map((c) => {
          const n = counts.data?.[c.key] ?? 0
          return (
            <li key={c.key}>
              <Link
                to={`/training/${c.slug}`}
                className="flex min-h-16 items-center gap-3 rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200 hover:ring-primary"
              >
                <span aria-hidden="true" className="text-2xl">
                  {c.icon}
                </span>
                <span className="flex-1 font-semibold">{c.label}</span>
                <span className="text-sm text-slate-500">
                  {counts.isLoading ? '' : n === 1 ? '1 Übung' : `${n} Übungen`}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      <h2 className="mt-6 mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
        Turnierformen
      </h2>
      <Link
        to="/training/ajax-turnier"
        className="flex min-h-16 items-center gap-3 rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200 hover:ring-primary"
      >
        <span aria-hidden="true" className="text-2xl">
          🏆
        </span>
        <span className="flex-1 font-semibold">Ajax-Turnier</span>
        <span className="text-sm text-slate-500">Teams werden je Runde gemischt</span>
      </Link>
    </Page>
  )
}
