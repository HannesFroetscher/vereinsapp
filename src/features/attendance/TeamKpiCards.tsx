import { formatDate } from '../../lib/zonedTime'
import { eventShort } from './eventLabels'
import { TOP_N, type teamKpis } from './teamKpis'

const pct = (n: number) => `${n.toLocaleString('de-DE', { minimumFractionDigits: 1 })} %`

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  )
}

/** Kennzahlen der Mannschaft oberhalb der Auswertung. */
export function TeamKpiCards({ k }: { k: ReturnType<typeof teamKpis> }) {
  if (k.events === 0 || k.players === 0) return null
  const trend = k.last28Pct === null ? undefined : k.last28Pct - k.avgPct
  const ev = (x: NonNullable<typeof k.best>) =>
    `${formatDate(x.event.starts_at)} (${eventShort[x.event.type]})`
  return (
    <section aria-label="Kennzahlen" className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
      <Kpi label="Ø Anwesenheit" value={pct(k.avgPct)} sub={`${k.players} Spieler`} />
      {k.topPct !== null && (
        <Kpi
          label={`Ø Anwesenheit TOP ${TOP_N}`}
          value={pct(k.topPct)}
          sub={
            k.topCount < TOP_N
              ? `nur ${k.topCount} Spieler`
              : `die ${TOP_N} Spieler mit den meisten Anwesenheiten`
          }
        />
      )}
      <Kpi
        label="Ø Spieler je Termin"
        value={k.avgPresent.toLocaleString('de-DE')}
        sub={`von ${k.players}`}
      />
      <Kpi
        label="Letzte 4 Wochen"
        value={k.last28Pct === null ? '–' : pct(k.last28Pct)}
        sub={
          trend === undefined
            ? 'keine Termine'
            : `${trend >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(trend * 10) / 10).toLocaleString('de-DE')} Punkte zum Schnitt`
        }
      />
      <Kpi
        label="Fehlzeiten"
        value={`${k.excused} E · ${k.unexcused} U`}
        sub="entschuldigt · unentschuldigt"
      />
      {k.best && (
        <Kpi label="Bester Termin" value={`${k.best.present} von ${k.players}`} sub={ev(k.best)} />
      )}
      {k.worst && (
        <Kpi
          label="Schwächster Termin"
          value={`${k.worst.present} von ${k.players}`}
          sub={ev(k.worst)}
        />
      )}
      <div className="col-span-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <p className="text-xs font-medium text-slate-500">Unter 50 % Anwesenheit</p>
        <p className="text-sm font-semibold">
          {k.below50.length === 0
            ? 'niemand'
            : k.below50.map((p) => `${p.last_name} ${p.first_name}`.trim()).join(', ')}
        </p>
      </div>
    </section>
  )
}
