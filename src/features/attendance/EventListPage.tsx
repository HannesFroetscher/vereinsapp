import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Modal } from '../../components/ui/Modal'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { addDays, formatDate, formatMonth, toUtcIso, toZoned } from '../../lib/zonedTime'
import { useCanEditTeam, useSeason, useTeam } from '../teams/api'
import { useCreateEvents, useEvents, type EventRow } from './api'
import { EventBadge } from './EventBadge'
import { EventEditDialog } from './EventEditDialog'
import { EventForm } from './EventForm'
import { isGame } from './eventLabels'
import { useSaveTrip } from '../buses/api'
import { SeriesForm } from './SeriesForm'

function timeRange(e: EventRow) {
  const s = toZoned(e.starts_at).time
  return e.ends_at ? `${s}–${toZoned(e.ends_at).time}` : s
}

function groupByMonth(events: EventRow[]) {
  const groups: { month: string; events: EventRow[] }[] = []
  for (const e of events) {
    const m = formatMonth(e.starts_at)
    const last = groups.at(-1)
    if (last?.month === m) last.events.push(e)
    else groups.push({ month: m, events: [e] })
  }
  return groups
}

/** Termine einer Mannschaft (aktuelle Saison): anstehende zuerst, vergangene auf Wunsch. */
export function EventListPage() {
  const { teamId } = useParams()
  const team = useTeam(teamId)
  const season = useSeason(team.data?.season_id)
  const canEdit = useCanEditTeam(teamId)
  const create = useCreateEvents()
  const saveTrip = useSaveTrip()
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
  const [dialog, setDialog] = useState<'single' | 'series' | EventRow | null>(null)
  const [now] = useState(() => Date.now())

  const fromIso = season.data ? toUtcIso(season.data.starts_on, '00:00') : ''
  const toIso = season.data ? toUtcIso(addDays(season.data.ends_on, 1), '00:00') : ''
  const events = useEvents(season.data ? teamId : undefined, fromIso, toIso)

  const [upcoming, past] = useMemo(() => {
    const all = events.data ?? []
    // Ein Termin gilt bis zu seinem Ende (oder 2 Stunden nach Beginn) als anstehend.
    const isPast = (e: EventRow) =>
      Date.parse(e.ends_at ?? e.starts_at) + (e.ends_at ? 0 : 2 * 3600_000) < now
    return [all.filter((e) => !isPast(e)), all.filter(isPast).reverse()]
  }, [events.data, now])

  if (team.isLoading || season.isLoading || events.isLoading) return <Spinner />
  if (!team.data) {
    return (
      <Page>
        <EmptyState>Mannschaft nicht gefunden.</EmptyState>
      </Page>
    )
  }
  const list = tab === 'upcoming' ? upcoming : past

  return (
    <Page>
      <Link to="/anwesenheit" className="mb-2 inline-block text-sm text-primary underline">
        ← Anwesenheitslisten
      </Link>
      <PageHeader title={`${team.data.name} – Termine`} />
      {saveTrip.error && (
        <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
          Der Termin wurde gespeichert, der Bus aber nicht gebucht: {saveTrip.error.message}. Du
          kannst ihn in der Termin-Ansicht erneut buchen.
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {canEdit && (
          <>
            <Button onClick={() => setDialog('single')}>+ Termin</Button>
            <Button variant="secondary" onClick={() => setDialog('series')}>
              + Trainingsserie
            </Button>
          </>
        )}
        <Link
          to={`/anwesenheit/${team.data.id}/auswertung`}
          className="ml-auto inline-flex min-h-11 items-center rounded-lg px-3 font-semibold text-primary hover:bg-primary/10"
        >
          Auswertung →
        </Link>
      </div>
      {!canEdit && (
        <p className="mb-3 text-sm text-slate-600">
          Nur lesen – du bist nicht Trainer dieser Mannschaft.
        </p>
      )}

      <div role="tablist" className="mb-4 inline-flex rounded-lg bg-slate-100 p-1">
        {(
          [
            ['upcoming', `Anstehend (${upcoming.length})`],
            ['past', `Vergangen (${past.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`min-h-10 rounded-md px-3 text-sm font-semibold ${
              tab === key ? 'bg-white shadow-sm' : 'text-slate-600'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {list.length === 0 && (
        <EmptyState>
          {tab === 'upcoming' ? 'Keine anstehenden Termine.' : 'Noch keine vergangenen Termine.'}
        </EmptyState>
      )}
      {groupByMonth(list).map((g) => (
        <section key={g.month} className="mb-4">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            {g.month}
          </h2>
          <ul className="space-y-2">
            {g.events.map((e) => (
              <li key={e.id}>
                <Card className="flex items-center gap-3 p-3">
                  <Link
                    to={`/anwesenheit/termin/${e.id}`}
                    className="flex min-h-11 flex-1 items-center gap-3"
                  >
                    <EventBadge type={e.type} />
                    <span className="min-w-0">
                      <span className="block font-medium">
                        {formatDate(e.starts_at)} · {timeRange(e)}
                      </span>
                      <span className="block truncate text-sm text-slate-500">
                        {[
                          isGame(e.type) && e.opponent
                            ? `${e.is_home === false ? 'bei' : 'gegen'} ${e.opponent}`
                            : null,
                          e.location,
                          e.note,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                  </Link>
                  {canEdit && (
                    <button
                      type="button"
                      aria-label="Termin bearbeiten"
                      title="Bearbeiten"
                      onClick={() => setDialog(e)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xl text-primary hover:bg-primary/10"
                    >
                      ✎
                    </button>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {dialog === 'single' && (
        <Modal title="Neuer Termin" onClose={() => setDialog(null)}>
          <EventForm
            busy={create.isPending}
            error={create.error?.message}
            onCancel={() => setDialog(null)}
            allowBus
            onSave={(r) =>
              create.mutate([{ ...r.values, team_id: team.data!.id }], {
                onSuccess: (ids) => {
                  setDialog(null)
                  if (r.bus && ids[0]) {
                    saveTrip.mutate({
                      bus_id: r.bus.busId,
                      event_id: ids[0],
                      depart_at: r.bus.departAt,
                      return_at: r.bus.returnAt,
                      note: r.bus.note,
                    })
                  }
                },
              })
            }
          />
        </Modal>
      )}
      {dialog === 'series' && (
        <Modal title="Neue Trainingsserie" onClose={() => setDialog(null)}>
          <SeriesForm
            teamId={team.data.id}
            defaultTo={season.data?.ends_on ?? ''}
            busy={create.isPending}
            error={create.error?.message}
            onCancel={() => setDialog(null)}
            onSave={(rows) => create.mutate(rows, { onSuccess: () => setDialog(null) })}
          />
        </Modal>
      )}
      {dialog && typeof dialog === 'object' && (
        <EventEditDialog event={dialog} onClose={() => setDialog(null)} />
      )}
    </Page>
  )
}
