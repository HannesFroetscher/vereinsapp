import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'

const sections = [
  {
    to: '/planung',
    title: 'Wochenplanung',
    text: 'Bespielbare Plätze, Spiele mit Kabinen, Trainings fair auf die Plätze verteilen',
  },
  {
    to: '/admin/trainer',
    title: 'Benutzer & Trainer',
    text: 'Anlegen, löschen, Profile, Mannschaften, Rollen',
  },
  {
    to: '/admin/logbuch',
    title: 'Logbuch',
    text: 'Wer hat wann was eingetragen, geändert oder gelöscht',
  },
  { to: '/admin/mannschaften', title: 'Mannschaften', text: 'Mannschaften der aktuellen Saison' },
  { to: '/admin/saisonen', title: 'Saisonen', text: 'Saisonen anlegen, aktuelle Saison festlegen' },
  {
    to: '/admin/import',
    title: 'Excel-Import',
    text: 'Spielerlisten und alte Anwesenheitslisten (.xlsx) übernehmen',
  },
  {
    to: '/admin/vereinsliste',
    title: 'Vereinsliste importieren',
    text: 'Alle Spieler mit Mannschaft aus einer Excel-Liste (.xlsx) übernehmen',
  },
]

export function AdminPage() {
  return (
    <Page>
      <PageHeader title="Verwaltung" />
      <div className="grid gap-3 md:grid-cols-2">
        {sections.map((s) => (
          <Link key={s.to} to={s.to}>
            <Card className="h-full hover:ring-primary">
              <p className="font-semibold">{s.title}</p>
              <p className="text-sm text-slate-600">{s.text}</p>
            </Card>
          </Link>
        ))}
      </div>
    </Page>
  )
}

export function BackToAdmin() {
  return (
    <Link to="/admin" className="mb-2 inline-block text-sm text-primary underline">
      ← Verwaltung
    </Link>
  )
}
