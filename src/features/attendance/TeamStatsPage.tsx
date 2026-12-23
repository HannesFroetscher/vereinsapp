import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText } from '../../components/ui/form'
import { EmptyState } from '../../components/ui/EmptyState'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { addDays, toUtcIso } from '../../lib/zonedTime'
import { useCanEditTeam, useSeason, useTeam } from '../teams/api'
import { groupSquad } from '../teams/sortPlayers'
import { useAttendanceMatrix } from './api'
import { AttendanceMatrix } from './AttendanceMatrix'
import { TeamKpiCards } from './TeamKpiCards'
import { teamKpis } from './teamKpis'
import { downloadAttendanceXlsx, exportFileName } from './exportXlsx'
import { computeStats, filterEvents, type EventFilter, type PersonStats } from './matrixStats'

type Sort = 'name' | 'pct'
const filters: [EventFilter, string][] = [
  ['alle', 'Alle'],
  ['training', 'Training'],
  ['spiele', 'Spiele'],
]

/** Auswertung (Tabelle) und Matrix einer Mannschaft für die Saison. */
export function TeamStatsPage() {
  const { teamId } = useParams()
  const team = useTeam(teamId)
  const season = useSeason(team.data?.season_id)
  const canEdit = useCanEditTeam(teamId)
  const [filter, setFilter] = useState<EventFilter>('alle')
  // Standard: nach Anwesenheit absteigend (Name bleibt wählbar)
  const [sort, setSort] = useState<Sort>('pct')
  const [view, setView] = useState<'tabelle' | 'matrix'>('tabelle')
  const [exporting, setExporting] = useState(false)
  const [showKpis, setShowKpis] = useState(false)
  const [exportError, setExportError] = useState('')

  const fromIso = season.data ? toUtcIso(season.data.starts_on, '00:00') : ''
  const toIso = season.data ? toUtcIso(addDays(season.data.ends_on, 1), '00:00') : ''
  const matrix = useAttendanceMatrix(season.data ? teamId : undefined, fromIso, toIso)

  const grouped = useMemo(() => groupSquad(matrix.data?.people ?? []), [matrix.data])
  const stats = useMemo(() => {
    if (!matrix.data) return { players: [], staff: [] }
    const s = (people: typeof grouped.players) => computeStats({ ...matrix.data, people }, filter)
    const byPct = (rows: PersonStats<(typeof grouped.players)[number]>[]) =>
      sort === 'pct' ? rows.sort((a, b) => b.present - a.present || b.pct - a.pct) : rows
    return { players: byPct(s(grouped.players)), staff: byPct(s(grouped.staff)) }
  }, [matrix.data, grouped, filter, sort])

  const kpis = useMemo(
    () => (matrix.data ? teamKpis({ ...matrix.data, people: grouped.players }, filter) : null),
    [matrix.data, grouped, filter],
  )

  if (team.isLoading || season.isLoading || matrix.isLoading) return <Spinner />
  if (!team.data || !matrix.data) {
    return (
      <Page>
        <EmptyState>Mannschaft nicht gefunden.</EmptyState>
      </Page>
    )
  }
  const events = filterEvents(matrix.data.events, filter)

  return (
    <Page>
      <Link
        to={`/anwesenheit/${team.data.id}`}
        className="mb-2 inline-block text-sm text-primary underline"
      >
        ← Termine {team.data.name}
      </Link>
      <PageHeader title={`Präsenzliste ${team.data.name}`} />
      {!canEdit && <p className="mb-3 text-sm text-slate-600">Nur lesen.</p>}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented
          label="Terminart"
          value={filter}
          options={filters}
          onChange={(v) => setFilter(v)}
        />
        <Segmented
          label="Ansicht"
          value={view}
          options={[
            ['tabelle', 'Tabelle'],
            ['matrix', 'Matrix'],
          ]}
          onChange={(v) => setView(v)}
        />
        <Button
          variant="secondary"
          className="ml-auto"
          disabled={exporting}
          onClick={() => {
            setExporting(true)
            setExportError('')
            downloadAttendanceXlsx(
              {
                events,
                marks: matrix.data!.marks,
                people: [...stats.players, ...stats.staff].map((r) => r.person),
              },
              exportFileName(team.data!.name, season.data?.name ?? ''),
            )
              .catch(() => setExportError('Export fehlgeschlagen. Bitte erneut versuchen.'))
              .finally(() => setExporting(false))
          }}
        >
          Als Excel herunterladen
        </Button>
      </div>
      <ErrorText>{exportError}</ErrorText>
      {kpis && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className="text-sm">
            <span className="font-semibold">Durchgeführte Einheiten: {kpis.events}</span>{' '}
            <span className="text-slate-600">
              ({kpis.trainings} Training · {kpis.games} Spiele
              {kpis.unrecorded ? ` · ${kpis.unrecorded} ohne Eintrag` : ''})
            </span>
          </p>
          <Button variant="ghost" aria-expanded={showKpis} onClick={() => setShowKpis((v) => !v)}>
            {showKpis ? 'Kennzahlen ausblenden' : 'Kennzahlen anzeigen'}
          </Button>
        </div>
      )}
      {kpis && showKpis && <TeamKpiCards k={kpis} />}

      {view === 'tabelle' ? (
        <>
          <StatsTable rows={stats.players} sort={sort} onSort={setSort} />
          {stats.staff.length > 0 && (
            <>
              <h2 className="mt-5 mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
                Co-Trainer & Betreuer
              </h2>
              <StatsTable rows={stats.staff} />
            </>
          )}
        </>
      ) : (
        <AttendanceMatrix
          events={events}
          marks={matrix.data.marks}
          people={[
            ...stats.players.map((r) => r.person),
            ...stats.staff.map((r, i) => (i === 0 ? { ...r.person, section: 'staff' } : r.person)),
          ]}
        />
      )}
    </Page>
  )
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-slate-100 p-1">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`min-h-10 rounded-md px-3 text-sm font-semibold ${
            value === v ? 'bg-white shadow-sm' : 'text-slate-600'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

function StatsTable({
  rows,
  sort,
  onSort,
}: {
  rows: PersonStats<{ id: string; first_name: string; last_name: string }>[]
  sort?: Sort
  onSort?: (s: Sort) => void
}) {
  const head = (key: Sort, text: string) =>
    onSort ? (
      <button
        type="button"
        className="font-semibold underline-offset-2 hover:underline"
        onClick={() => onSort(key)}
      >
        {text}
        {sort === key ? ' ▾' : ''}
      </button>
    ) : (
      text
    )
  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead className="text-left text-slate-600">
          <tr className="border-b border-slate-200">
            <th className="px-3 py-2">{head('name', 'Name')}</th>
            <th className="px-2 py-2 text-right">Anw.</th>
            <th className="px-2 py-2 text-right">{head('pct', '%')}</th>
            <th className="px-2 py-2 text-right" title="entschuldigt">
              E
            </th>
            <th className="px-3 py-2 text-right" title="unentschuldigt">
              U
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.person.id} className="border-b border-slate-100 last:border-0">
              <td className="px-3 py-2 font-medium">
                {r.person.last_name} {r.person.first_name}
              </td>
              <td className="px-2 py-2 text-right">{r.present}</td>
              <td className="px-2 py-2 text-right font-semibold">
                {r.pct.toLocaleString('de-DE', { minimumFractionDigits: 1 })}
              </td>
              <td className="px-2 py-2 text-right">{r.excused}</td>
              <td
                className={`px-3 py-2 text-right ${r.unexcused ? 'font-semibold text-red-700' : ''}`}
              >
                {r.unexcused}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
