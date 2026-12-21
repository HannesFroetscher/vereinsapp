import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import {
  configError,
  gameKey,
  generateSchedule,
  LIMITS,
  playerPoints,
  PRESETS,
  ranking,
  scheduleStats,
  type AjaxConfig,
  type Score,
} from './schedule'
import { defaultState, loadAjax, saveAjax, type AjaxState } from './storage'
import { RosterPicker } from './RosterPicker'
import { RoundTimer } from './RoundTimer'

const numberInput = `${inputClass} w-24`

/** Ajax-Turnier: einstellen, Verteilung berechnen lassen, Ergebnisse eintragen, Punkte sehen. */
export function AjaxPage() {
  const [state, setState] = useState<AjaxState>(loadAjax)
  const [draft, setDraft] = useState<Omit<AjaxConfig, 'seed'>>(() => state.config)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showNames, setShowNames] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => saveAjax(state), [state])

  const draftError = configError(draft)
  const { schedule, config, names, results } = state

  function calculate(seed: number) {
    if (draftError) return
    if (
      Object.keys(results).length > 0 &&
      !window.confirm('Neue Verteilung berechnen? Eingetragene Ergebnisse werden gelöscht.')
    )
      return
    setBusy(true)
    setError('')
    // kurz warten, damit „Wird berechnet …“ sichtbar wird (Rechnung dauert bis ~1 Sekunde)
    setTimeout(() => {
      try {
        const cfg = { ...draft, seed }
        const next = generateSchedule(cfg)
        setState((s) => ({ ...s, config: cfg, schedule: next, results: {} }))
        setNotice('')
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setBusy(false)
      }
    }, 30)
  }

  function setScore(round: number, field: number, side: 0 | 1, value: string) {
    const key = gameKey(round, field)
    const v = value === '' ? null : Math.max(0, Math.min(99, Math.floor(Number(value))))
    setState((s) => {
      const cur: Score = s.results[key] ?? [null, null]
      const next: Score = side === 0 ? [v, cur[1]] : [cur[0], v]
      return { ...s, results: { ...s.results, [key]: next } }
    })
  }

  /** Alles auf Anfang: Einstellungen, Verteilung, Namen und Ergebnisse (auch im Gerätespeicher). */
  function reset() {
    if (
      !window.confirm(
        'Ajax-Turnier komplett zurücksetzen? Verteilung, Namen und Ergebnisse werden gelöscht.',
      )
    )
      return
    const fresh = defaultState()
    setState(fresh)
    setDraft(fresh.config)
    setShowNames(false)
    setNotice('')
    setError('')
  }

  const stats = schedule ? scheduleStats(config.players, config.fields.length, schedule) : null
  const table = schedule ? ranking(playerPoints(config.players, schedule, results)) : []

  return (
    <Page>
      <Link
        to="/training"
        className="mb-2 inline-block text-sm text-primary underline print:hidden"
      >
        ← Training
      </Link>
      <PageHeader
        title="Ajax-Turnier"
        actions={
          <div className="flex gap-2 print:hidden">
            {schedule && (
              <Button variant="secondary" onClick={() => window.print()}>
                Drucken
              </Button>
            )}
            <Button variant="ghost" onClick={reset}>
              Alles zurücksetzen
            </Button>
          </div>
        }
      />
      <p className="mb-4 text-sm text-slate-600">
        Jeder Spieler hat eine feste Nummer. Die Teams werden jede Runde neu gemischt, damit jeder
        möglichst mit und gegen jeden spielt und gleich oft auf jedem Feld steht. Jeder Spieler
        bekommt so viele Punkte, wie sein Team Tore schießt.
      </p>

      <Card className="mb-4 print:hidden">
        <h2 className="mb-3 font-semibold">Einstellungen</h2>
        <Field label="Vorlage">
          <select
            className={inputClass}
            value=""
            onChange={(e) => {
              const p = PRESETS[Number(e.target.value)]
              if (p) setDraft(p.config)
            }}
          >
            <option value="">Vorlage wählen …</option>
            {PRESETS.map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <div className="mt-3 flex flex-wrap gap-3">
          <Field label="Spieler">
            <input
              type="number"
              className={numberInput}
              min={LIMITS.minPlayers}
              max={LIMITS.maxPlayers}
              value={draft.players}
              onChange={(e) => setDraft({ ...draft, players: Number(e.target.value) })}
            />
          </Field>
          <Field label="Runden">
            <input
              type="number"
              className={numberInput}
              min={1}
              max={LIMITS.maxRounds}
              value={draft.rounds}
              onChange={(e) => setDraft({ ...draft, rounds: Number(e.target.value) })}
            />
          </Field>
          <Field label="Minuten pro Runde">
            <input
              type="number"
              className={numberInput}
              min={1}
              max={60}
              value={draft.minutes}
              onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) })}
            />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          {draft.fields.map((size, f) => (
            <Field key={f} label={`Feld ${f + 1}: Spieler je Team`}>
              <select
                className={`${inputClass} w-40`}
                value={size}
                onChange={(e) => {
                  const fields = [...draft.fields]
                  fields[f] = Number(e.target.value)
                  setDraft({ ...draft, fields })
                }}
              >
                {Array.from({ length: LIMITS.maxTeam }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n} gegen {n}
                  </option>
                ))}
              </select>
            </Field>
          ))}
          {draft.fields.length < LIMITS.maxFields && (
            <Button
              variant="ghost"
              onClick={() => setDraft({ ...draft, fields: [...draft.fields, 3] })}
            >
              + Feld
            </Button>
          )}
          {draft.fields.length > 1 && (
            <Button
              variant="ghost"
              onClick={() => setDraft({ ...draft, fields: draft.fields.slice(0, -1) })}
            >
              − Feld
            </Button>
          )}
        </div>
        {!draftError && (
          <p className="mt-3 text-sm text-slate-600">
            {draft.fields.reduce((n, s) => n + 2 * s, 0)} Spieler auf dem Feld
            {draft.players > draft.fields.reduce((n, s) => n + 2 * s, 0) &&
              `, ${draft.players - draft.fields.reduce((n, s) => n + 2 * s, 0)} pausieren je Runde (abwechselnd)`}
            {' · '}Dauer {draft.rounds * draft.minutes} Minuten
          </p>
        )}
        <ErrorText>{draftError || error}</ErrorText>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button disabled={!!draftError || busy} onClick={() => calculate(config.seed)}>
            {busy ? 'Wird berechnet …' : 'Verteilung berechnen'}
          </Button>
          {schedule && (
            <Button
              variant="secondary"
              disabled={!!draftError || busy}
              onClick={() => calculate(config.seed + 1)}
            >
              Neu mischen
            </Button>
          )}
        </div>
      </Card>

      <Card className="mb-4 print:hidden">
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between font-semibold"
          aria-expanded={showNames}
          onClick={() => setShowNames(!showNames)}
        >
          Spielernamen (optional, auch aus dem Kader)
          <span aria-hidden="true">{showNames ? '▲' : '▼'}</span>
        </button>
        {showNames && (
          <RosterPicker
            onApply={(list) => {
              setState((s) => ({
                ...s,
                names: Object.fromEntries(list.map((n, i) => [i + 1, n])),
              }))
              if (list.length !== config.players) {
                setDraft({ ...draft, players: list.length })
                setNotice(
                  `Spieleranzahl auf ${list.length} gesetzt. Bitte „Verteilung berechnen“ tippen.`,
                )
              } else setNotice('')
            }}
          />
        )}
        {notice && <p className="mt-2 text-sm font-semibold text-amber-800">{notice}</p>}
        {showNames && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {Array.from(
              { length: Math.max(config.players, draft.players || 0) },
              (_, i) => i + 1,
            ).map((p) => (
              <label key={p} className="flex items-center gap-2 text-sm">
                <span className="w-6 text-right font-semibold">{p}</span>
                <input
                  className={inputClass}
                  value={names[p] ?? ''}
                  maxLength={30}
                  onChange={(e) =>
                    setState((s) => ({ ...s, names: { ...s.names, [p]: e.target.value } }))
                  }
                />
              </label>
            ))}
          </div>
        )}
      </Card>

      {schedule && stats && (
        <>
          <p className="mb-3 text-sm text-slate-600">
            Verteilung: höchstens {stats.maxTogether}× mit demselben Mitspieler
            {stats.neverTogether > 0 && `, ${stats.neverTogether} Paare nie zusammen`}
            {stats.fieldRange.map(
              ([lo, hi], f) => ` · Feld ${f + 1}: ${lo === hi ? lo : `${lo}–${hi}`}× je Spieler`,
            )}
            {stats.restRange[1] > 0 &&
              ` · Pausen: ${stats.restRange[0] === stats.restRange[1] ? stats.restRange[0] : `${stats.restRange[0]}–${stats.restRange[1]}`}× je Spieler`}
          </p>
          <RoundTimer minutes={config.minutes} />
          <ol className="mb-6 space-y-3">
            {schedule.map((round, r) => (
              <li key={r}>
                <Card className="break-inside-avoid">
                  <h3 className="mb-2 font-semibold">
                    Runde {r + 1}{' '}
                    <span className="text-sm font-normal text-slate-500">
                      · {config.minutes} Min.
                    </span>
                  </h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    {round.games.map((g) => {
                      const score = results[gameKey(r, g.field)] ?? [null, null]
                      return (
                        <div key={g.field} className="rounded-lg bg-slate-50 p-3">
                          <p className="mb-1 text-xs font-semibold text-slate-500 uppercase">
                            Feld {g.field + 1} · {g.a.length} gegen {g.b.length}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="flex-1 font-semibold">{g.a.join(' · ')}</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              aria-label={`Runde ${r + 1}, Feld ${g.field + 1}, Tore Team A`}
                              className="h-11 w-14 rounded-lg border border-slate-300 text-center"
                              value={score[0] ?? ''}
                              onChange={(e) => setScore(r, g.field, 0, e.target.value)}
                            />
                            <span aria-hidden="true">:</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              aria-label={`Runde ${r + 1}, Feld ${g.field + 1}, Tore Team B`}
                              className="h-11 w-14 rounded-lg border border-slate-300 text-center"
                              value={score[1] ?? ''}
                              onChange={(e) => setScore(r, g.field, 1, e.target.value)}
                            />
                            <span className="flex-1 text-right font-semibold">
                              {g.b.join(' · ')}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  {round.rest.length > 0 && (
                    <p className="mt-2 text-sm text-slate-600">Pause: {round.rest.join(' · ')}</p>
                  )}
                </Card>
              </li>
            ))}
          </ol>

          <h2 className="mb-2 text-lg font-semibold">Punkte</h2>
          <Card className="mb-4 overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="px-3 py-2">Platz</th>
                  <th className="px-3 py-2">Nr.</th>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2 text-right">Spiele</th>
                  <th className="px-3 py-2 text-right">Punkte</th>
                </tr>
              </thead>
              <tbody>
                {table.map((row) => (
                  <tr key={row.player} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2">{row.rank}.</td>
                    <td className="px-3 py-2 font-semibold">{row.player}</td>
                    <td className="px-3 py-2">{names[row.player] ?? ''}</td>
                    <td className="px-3 py-2 text-right">{row.games}</td>
                    <td className="px-3 py-2 text-right font-semibold">{row.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Button
            variant="danger"
            className="print:hidden"
            onClick={() => {
              if (window.confirm('Alle eingetragenen Ergebnisse löschen?'))
                setState((s) => ({ ...s, results: {} }))
            }}
          >
            Ergebnisse zurücksetzen
          </Button>
        </>
      )}
    </Page>
  )
}
