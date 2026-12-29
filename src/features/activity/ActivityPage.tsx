import { useDeferredValue, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { formatDate, toZoned } from '../../lib/zonedTime'
import { BackToAdmin } from '../admin/AdminPage'
import { useTrainers } from '../admin/api'
import { areaLabel, groupByDay, PERIODS, type Period } from './activity'
import { useActivity, type Activity } from './api'

const actionStyle: Record<string, { sign: string; text: string; className: string }> = {
  insert: { sign: '+', text: 'Angelegt', className: 'bg-green-100 text-green-800' },
  update: { sign: '✎', text: 'Geändert', className: 'bg-sky-100 text-sky-800' },
  delete: { sign: '−', text: 'Gelöscht', className: 'bg-red-100 text-red-800' },
  login: { sign: '→', text: 'Anmeldung', className: 'bg-slate-200 text-slate-700' },
}

function Entry({ a }: { a: Activity }) {
  const style = actionStyle[a.action] ?? actionStyle.update
  return (
    <li className="flex gap-3 px-3 py-2.5">
      <span
        role="img"
        aria-label={style.text}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${style.className}`}
      >
        {style.sign}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-600">
          {toZoned(a.at).time} · <span className="font-semibold">{a.user_name || 'Unbekannt'}</span>{' '}
          · {areaLabel[a.area] ?? a.area}
        </p>
        <p className="text-sm break-words">{a.summary}</p>
        {a.details.length > 0 && (
          <details className="mt-1 text-sm text-slate-600">
            <summary className="cursor-pointer text-primary">Einzelheiten</summary>
            <ul className="mt-1 space-y-0.5">
              {a.details.map((d, i) => (
                <li key={i} className="break-words">
                  {d.label}
                  {d.new && `: ${d.old ? `${d.old} → ` : ''}${d.new}`}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </li>
  )
}

/** Logbuch (`/admin/logbuch`, nur Admins): Aktivitäten aller Benutzer mit Filtern. */
export function ActivityPage() {
  const users = useTrainers()
  const [userId, setUserId] = useState('')
  const [area, setArea] = useState('')
  const [period, setPeriod] = useState<Period>('7')
  const [search, setSearch] = useState('')
  const log = useActivity({ userId, area, period, search: useDeferredValue(search) })
  const rows = log.data?.pages.flat() ?? []

  return (
    <Page>
      <BackToAdmin />
      <PageHeader title="Logbuch" />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Field label="Person">
          <select className={inputClass} value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">Alle</option>
            {users.data?.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name || u.username || 'Ohne Namen'}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Bereich">
          <select className={inputClass} value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">Alle</option>
            {Object.entries(areaLabel).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Zeitraum">
          <select
            className={inputClass}
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Suche">
          <input
            type="search"
            className={inputClass}
            placeholder="z. B. U11 oder Name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Field>
      </div>
      <ErrorText>{log.error?.message}</ErrorText>
      {log.isLoading && <Spinner />}
      {log.isSuccess && rows.length === 0 && (
        <EmptyState>Keine Aktivitäten für diese Auswahl.</EmptyState>
      )}
      {groupByDay(rows).map((day) => (
        <section key={day.date} className="mb-4" aria-label={formatDate(day.rows[0].at)}>
          <h2 className="mb-2 font-semibold">{formatDate(day.rows[0].at)}</h2>
          <ul className="divide-y divide-slate-200 rounded-lg bg-white ring-1 ring-slate-200">
            {day.rows.map((a) => (
              <Entry key={a.id} a={a} />
            ))}
          </ul>
        </section>
      ))}
      {log.hasNextPage && (
        <Button
          variant="secondary"
          className="w-full"
          disabled={log.isFetchingNextPage}
          onClick={() => void log.fetchNextPage()}
        >
          {log.isFetchingNextPage ? 'Wird geladen …' : 'Ältere anzeigen'}
        </Button>
      )}
      <p className="mt-4 text-xs text-slate-500">
        Einträge werden nach 12 Monaten automatisch gelöscht. Inhalte von Notizen, Trainerdaten und
        Feedback stehen nicht im Logbuch, anonymes Feedback erscheint gar nicht.
      </p>
    </Page>
  )
}
