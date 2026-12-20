import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { useMyTeamIds, useTeams, type Team } from '../teams/api'

/**
 * Mannschaften im Reiter „Termine“: zuerst die eigenen, „Alle Mannschaften ansehen“ blendet die
 * übrigen ein (ohne eigene Mannschaft gleich alle). Je Mannschaft: Termine verwalten, Auswertung.
 */
export function TeamShortcuts() {
  const { teams, isLoading } = useTeams()
  const { isAdmin } = useAuth()
  const myIds = useMyTeamIds()
  const [all, setAll] = useState(false)
  if (isLoading || myIds.isLoading || !teams.length) return null
  const mine = myIds.data ?? []
  const own = teams.filter((t) => mine.includes(t.id))
  const others = teams.filter((t) => !mine.includes(t.id))
  const shown = all || own.length === 0 ? [...own, ...others] : own

  const chip = (t: Team) => (
    <li
      key={t.id}
      className="flex items-center gap-1 rounded-lg bg-white py-1 pr-1 pl-3 text-sm ring-1 ring-slate-200"
    >
      <Link to={`/anwesenheit/${t.id}`} className="flex min-h-9 items-center font-semibold">
        {t.name}
      </Link>
      {!isAdmin && !mine.includes(t.id) && (
        <span className="text-xs text-slate-500">nur lesen</span>
      )}
      <Link
        to={`/anwesenheit/${t.id}/auswertung`}
        className="inline-flex min-h-9 items-center rounded px-2 text-xs font-semibold text-primary hover:bg-primary/10"
      >
        Auswertung
      </Link>
    </li>
  )

  return (
    <section className="mb-4" aria-label="Mannschaften">
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-slate-500 uppercase">
        {own.length ? 'Meine Mannschaften' : 'Mannschaften'}
      </h2>
      <ul className="flex flex-wrap gap-2">{shown.map(chip)}</ul>
      {own.length > 0 && others.length > 0 && (
        <button
          type="button"
          className="mt-2 min-h-9 text-sm font-semibold text-primary underline"
          onClick={() => setAll(!all)}
        >
          {all ? 'Nur meine Mannschaften' : 'Alle Mannschaften ansehen'}
        </button>
      )}
    </section>
  )
}
