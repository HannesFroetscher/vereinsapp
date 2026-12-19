import { Link } from 'react-router'
import { Card } from '../../components/ui/Card'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'

const sections = [
  { to: '/admin/trainer', title: 'Trainer', text: 'Einladen, Mannschaften zuordnen, Rollen' },
  { to: '/admin/mannschaften', title: 'Mannschaften', text: 'Mannschaften der aktuellen Saison' },
  { to: '/admin/saisonen', title: 'Saisonen', text: 'Saisonen anlegen, aktuelle Saison festlegen' },
  {
    to: '/admin/import',
    title: 'Spielerliste importieren',
    text: 'Spieler und bisherige Anwesenheit aus Excel übernehmen',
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
