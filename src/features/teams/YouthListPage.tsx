import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { supabase } from '../../lib/supabase'
import { useTeams } from './api'

const ROLE: Record<string, string> = {
  spieler: 'Spieler',
  co_trainer: 'Co-Trainer',
  betreuer: 'Betreuer',
}
type SortKey = 'name' | 'team' | 'birth' | 'club'
const COLUMNS: [SortKey, string][] = [
  ['name', 'Name'],
  ['team', 'Mannschaft'],
  ['birth', 'Geburtsdatum'],
  ['club', 'Stammverein'],
]
const fmtBirth = (d: string | null) => (d ? d.split('-').reverse().join('.') : '–')

/**
 * `/mannschaften/jugendliste` – alle Spieler aller Mannschaften der laufenden Saison in einer
 * Liste (Suche, Mannschaftsfilter). Grundlage für spätere weitere Spielerdaten.
 */
export function YouthListPage() {
  const { teams, season, isLoading: teamsLoading } = useTeams()
  const teamIds = teams.map((t) => t.id)
  const players = useQuery({
    queryKey: ['players', 'youth-list', teamIds.join()],
    enabled: teamIds.length > 0,
    queryFn: async () => {
      const res = await supabase
        .from('players')
        .select('id, team_id, first_name, last_name, birth_date, home_club, squad_role, is_active')
        .in('team_id', teamIds)
        .order('last_name')
        .order('first_name')
      if (res.error) throw new Error(res.error.message)
      return res.data ?? []
    },
  })
  const [query, setQuery] = useState('')
  const [teamId, setTeamId] = useState('')
  const [club, setClub] = useState('')
  const [onlyPlayers, setOnlyPlayers] = useState(true)
  const [showInactive, setShowInactive] = useState(false)
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'name', asc: true })
  const clubs = [...new Set((players.data ?? []).map((p) => p.home_club))].sort((a, b) =>
    a.localeCompare(b, 'de'),
  )
  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? ''
  const q = query.trim().toLocaleLowerCase('de')
  // Mannschaften in der Reihenfolge wie in der Übersicht (jüngste zuerst)
  const teamRank = (id: string) => teams.findIndex((t) => t.id === id)
  const byName = (a: { last_name: string; first_name: string }, b: typeof a) =>
    a.last_name.localeCompare(b.last_name, 'de') || a.first_name.localeCompare(b.first_name, 'de')
  const filtered = (players.data ?? []).filter(
    (p) =>
      (!teamId || p.team_id === teamId) &&
      (!club || p.home_club === club) &&
      (!onlyPlayers || p.squad_role === 'spieler') &&
      (showInactive || p.is_active) &&
      (!q || `${p.last_name} ${p.first_name} ${p.home_club}`.toLocaleLowerCase('de').includes(q)),
  )
  const list = [...filtered].sort((a, b) => {
    const d =
      sort.key === 'team'
        ? teamRank(a.team_id) - teamRank(b.team_id)
        : sort.key === 'birth'
          ? (a.birth_date ?? '9999').localeCompare(b.birth_date ?? '9999')
          : sort.key === 'club'
            ? a.home_club.localeCompare(b.home_club, 'de')
            : 0
    return (sort.asc ? d : -d) || (sort.key === 'name' && !sort.asc ? -1 : 1) * byName(a, b)
  })

  return (
    <Page>
      <Link to="/mannschaften" className="mb-2 inline-block text-sm text-primary underline">
        ← Mannschaften
      </Link>
      <PageHeader title={`Jugendliste ${season?.name ?? ''}`.trim()} />
      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <input
          type="search"
          aria-label="Suchen"
          placeholder="Name suchen …"
          className={inputClass}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          aria-label="Mannschaft"
          className={inputClass}
          value={teamId}
          onChange={(e) => setTeamId(e.target.value)}
        >
          <option value="">Alle Mannschaften</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Stammverein"
          className={inputClass}
          value={club}
          onChange={(e) => setClub(e.target.value)}
        >
          <option value="">Alle Stammvereine</option>
          {clubs.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <div className="mb-3 flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={onlyPlayers}
            onChange={(e) => setOnlyPlayers(e.target.checked)}
          />
          Nur Spieler (ohne Co-Trainer/Betreuer)
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          Inaktive zeigen
        </label>
      </div>
      {(teamsLoading || players.isLoading) && <Spinner />}
      <ErrorText>{players.error?.message}</ErrorText>
      {!players.isLoading && players.data && (
        <p className="mb-2 text-sm text-slate-600" aria-live="polite">
          {list.length} {list.length === 1 ? 'Person' : 'Personen'}
        </p>
      )}
      {players.data && list.length === 0 && <EmptyState>Niemand gefunden.</EmptyState>}
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-lg bg-white ring-1 ring-slate-200">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                {COLUMNS.map(([key, label]) => (
                  <th
                    key={key}
                    className="px-1 py-1"
                    aria-sort={
                      sort.key === key ? (sort.asc ? 'ascending' : 'descending') : undefined
                    }
                  >
                    <button
                      type="button"
                      className={`min-h-9 rounded px-2 text-left hover:bg-slate-200 ${sort.key === key ? 'font-semibold text-slate-900' : ''}`}
                      onClick={() => setSort((s) => ({ key, asc: s.key === key ? !s.asc : true }))}
                    >
                      {label}{' '}
                      <span aria-hidden="true">
                        {sort.key === key ? (sort.asc ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  </th>
                ))}
                {!onlyPlayers && <th className="px-3 py-2">Rolle</th>}
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-3 py-2">
                    <Link
                      to={`/mannschaften/${p.team_id}/spieler/${p.id}`}
                      className="font-medium text-primary underline-offset-2 hover:underline"
                    >
                      {p.last_name} {p.first_name}
                    </Link>
                    {!p.is_active && <span className="ml-2 text-xs text-slate-500">inaktiv</span>}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{teamName(p.team_id)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{fmtBirth(p.birth_date)}</td>
                  <td className="px-3 py-2">{p.home_club}</td>
                  {!onlyPlayers && <td className="px-3 py-2">{ROLE[p.squad_role]}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Page>
  )
}
