import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, inputClass } from '../../components/ui/form'
import { useSaveReport } from './api'

export const REPORT_MAX = 3000

/** Ergebnis und kurzer Spielbericht im Spiel-Termin; nur Trainer der Mannschaft bearbeiten. */
export function GameReportCard({
  event,
  canEdit,
}: {
  event: {
    id: string
    goals_for: number | null
    goals_against: number | null
    report: string | null
    starts_at: string
  }
  canEdit: boolean
}) {
  const save = useSaveReport(event.id)
  const [editing, setEditing] = useState(false)
  const [gf, setGf] = useState(event.goals_for?.toString() ?? '')
  const [ga, setGa] = useState(event.goals_against?.toString() ?? '')
  const [text, setText] = useState(event.report ?? '')
  const hasResult = event.goals_for !== null && event.goals_against !== null
  const empty = !hasResult && !event.report
  const [now] = useState(() => Date.now())
  const started = new Date(event.starts_at).getTime() <= now + 60 * 60_000

  if (!editing) {
    if (empty && (!canEdit || !started)) return null
    return (
      <Card className="mb-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-semibold">Ergebnis & Spielbericht</h2>
          {canEdit && (
            <Button variant="ghost" onClick={() => setEditing(true)}>
              {empty ? 'Eintragen' : 'Bearbeiten'}
            </Button>
          )}
        </div>
        {hasResult && (
          <p className="text-2xl font-bold" aria-label="Ergebnis">
            {event.goals_for} : {event.goals_against}
          </p>
        )}
        {event.report && <p className="mt-1 whitespace-pre-line text-slate-700">{event.report}</p>}
        {empty && <p className="text-sm text-slate-600">Noch kein Ergebnis eingetragen.</p>}
      </Card>
    )
  }

  const num = (v: string) => (v.trim() === '' ? null : Number(v))
  const valid =
    [gf, ga].every((v) => v.trim() === '' || /^\d{1,2}$/.test(v.trim())) &&
    (gf.trim() === '') === (ga.trim() === '')

  return (
    <Card className="mb-4">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate(
            { goals_for: num(gf), goals_against: num(ga), report: text.trim() || null },
            { onSuccess: () => setEditing(false) },
          )
        }}
      >
        <h2 className="font-semibold">Ergebnis & Spielbericht</h2>
        <div className="flex items-center gap-2">
          <input
            aria-label="Tore eigene Mannschaft"
            inputMode="numeric"
            className={`${inputClass} w-20 text-center text-xl`}
            value={gf}
            onChange={(e) => setGf(e.target.value)}
          />
          <span className="text-xl font-bold">:</span>
          <input
            aria-label="Tore Gegner"
            inputMode="numeric"
            className={`${inputClass} w-20 text-center text-xl`}
            value={ga}
            onChange={(e) => setGa(e.target.value)}
          />
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Kurzer Spielbericht</span>
          <textarea
            className={`${inputClass} min-h-32`}
            maxLength={REPORT_MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Spielverlauf, was gut lief, woran wir arbeiten …"
          />
        </label>
        <p className="text-xs text-slate-500">
          Bitte keine Gesundheitsangaben und keine Nachnamen von Kindern. Berichte werden für die
          Wochenübersicht von einer KI zusammengefasst. {text.length}/{REPORT_MAX}
        </p>
        <ErrorText>{save.error?.message}</ErrorText>
        <div className="flex gap-2">
          <Button type="submit" disabled={!valid || save.isPending}>
            Speichern
          </Button>
          <Button type="button" variant="secondary" onClick={() => setEditing(false)}>
            Abbrechen
          </Button>
        </div>
      </form>
    </Card>
  )
}
