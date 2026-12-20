import { useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { PageHeader } from '../../components/ui/PageHeader'
import { addDays, todayZoned, weekdayOf } from '../../lib/zonedTime'
import { BackToAdmin } from '../admin/AdminPage'
import { AvailabilityTab } from './AvailabilityTab'
import { dayParam, fmtDay } from './games'
import { GamesTab } from './GamesTab'
import { TrainingsTab } from './TrainingsTab'

const TABS = [
  ['plaetze', '1 · Plätze'],
  ['spiele', '2 · Spiele'],
  ['trainings', '3 · Trainings'],
] as const
type Tab = (typeof TABS)[number][0]

/** 2027-01-04 → „04.01.“ */
const short = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}.`

/** `/planung` – Planungsassistent für den Admin: Woche für Woche Plätze, Spiele, Trainings. */
export function PlanningPage() {
  const [params, setParams] = useSearchParams()
  const today = todayZoned()
  const raw = dayParam(params.get('woche'), today)
  const monday = addDays(raw, 1 - weekdayOf(raw))
  const tab = (TABS.find(([t]) => t === params.get('tab'))?.[0] ?? 'plaetze') as Tab
  const set = (next: { woche?: string; tab?: Tab }) =>
    setParams({ woche: next.woche ?? monday, tab: next.tab ?? tab }, { replace: true })

  return (
    <main className="mx-auto w-full max-w-7xl p-4 md:p-8">
      <BackToAdmin />
      <PageHeader title="Wochenplanung" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            aria-label="Vorige Woche"
            onClick={() => set({ woche: addDays(monday, -7) })}
          >
            ←
          </Button>
          <p
            className="whitespace-nowrap font-semibold"
            aria-live="polite"
            title={`${fmtDay(monday)} – ${fmtDay(addDays(monday, 6))}`}
          >
            Woche {short(monday)} – {short(addDays(monday, 6))}
            {addDays(monday, 6).slice(0, 4)}
          </p>
          <Button
            variant="ghost"
            aria-label="Nächste Woche"
            onClick={() => set({ woche: addDays(monday, 7) })}
          >
            →
          </Button>
        </div>
        <Button variant="secondary" onClick={() => set({ woche: today })}>
          Diese Woche
        </Button>
      </div>
      <div role="tablist" className="mb-4 inline-flex flex-wrap rounded-lg bg-slate-100 p-1">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => set({ tab: t })}
            className={`min-h-10 rounded-md px-3 text-sm font-semibold ${tab === t ? 'bg-white shadow-sm' : 'text-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'plaetze' && <AvailabilityTab key={monday} monday={monday} />}
      {tab === 'spiele' && <GamesTab key={monday} monday={monday} />}
      {tab === 'trainings' && <TrainingsTab key={monday} monday={monday} />}
    </main>
  )
}
