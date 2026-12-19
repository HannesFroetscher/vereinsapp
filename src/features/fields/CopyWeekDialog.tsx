import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { supabase } from '../../lib/supabase'
import { addDays, formatDate, toUtcIso } from '../../lib/zonedTime'
import { useQueryClient } from '@tanstack/react-query'
import { occupied } from './grid'

/**
 * Admin: alle Buchungen und Freigaben einer Woche (Mo–So) wöchentlich bis zu einem Datum kopieren.
 * Jede Zeile wird einzeln eingefügt; Konflikte werden übersprungen und gemeldet.
 */
export function CopyWeekDialog({ monday, onClose }: { monday: string; onClose: () => void }) {
  const qc = useQueryClient()
  const [until, setUntil] = useState(addDays(monday, 13))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] = useState<{ ok: number; skipped: string[] } | null>(null)

  async function run() {
    setBusy(true)
    setError('')
    try {
      const sunday = addDays(monday, 6)
      const [b, w] = await Promise.all([
        supabase
          .from('field_bookings')
          .select(
            'field_id, date, start_time, end_time, team_id, kind, cabin, with_buffer, note, teams(name), fields(short_name)',
          )
          .gte('date', monday)
          .lte('date', sunday),
        supabase
          .from('field_windows')
          .select('field_id, date, start_time, end_time')
          .gte('date', monday)
          .lte('date', sunday),
      ])
      if (b.error || w.error) throw new Error((b.error ?? w.error)!.message)
      // vorhandene Einträge im Zielzeitraum: nichts doppelt anlegen, belegte Plätze nicht teilen
      const [tb, tw] = await Promise.all([
        supabase
          .from('field_bookings')
          .select('field_id, date, start_time, end_time, with_buffer')
          .gt('date', sunday)
          .lte('date', until),
        supabase
          .from('field_windows')
          .select('field_id, date, start_time, end_time')
          .gt('date', sunday)
          .lte('date', until),
      ])
      if (tb.error || tw.error) throw new Error((tb.error ?? tw.error)!.message)
      // nur gegen vor dem Kopieren vorhandene Buchungen prüfen, damit geteilte Plätze mitkommen
      const taken = tb.data ?? []
      const winKeys = new Set(
        (tw.data ?? []).map((x) => `${x.field_id}|${x.date}|${x.start_time}|${x.end_time}`),
      )
      let ok = 0
      const skipped: string[] = []
      for (let shift = 7; addDays(monday, shift) <= until; shift += 7) {
        for (const win of w.data ?? []) {
          const date = addDays(win.date, shift)
          if (date > until) continue
          const key = `${win.field_id}|${date}|${win.start_time}|${win.end_time}`
          if (winKeys.has(key)) continue
          const r = await supabase.from('field_windows').insert({ ...win, date })
          if (!r.error) {
            ok++
            winKeys.add(key)
          }
        }
        for (const { teams, fields, ...row } of b.data ?? []) {
          const date = addDays(row.date, shift)
          if (date > until) continue
          const label = `${formatDate(toUtcIso(date, '12:00'))} ${row.start_time.slice(0, 5)} ${fields?.short_name ?? ''} ${teams?.name ?? ''}`
          const [s0, e0] = occupied(row)
          const clash = taken.some(
            (t) =>
              t.field_id === row.field_id &&
              t.date === date &&
              occupied(t)[0] < e0 &&
              occupied(t)[1] > s0,
          )
          if (clash) {
            skipped.push(`${label}: Platz schon belegt`)
            continue
          }
          const r = await supabase.from('field_bookings').insert({ ...row, date })
          if (r.error) skipped.push(`${label}: ${r.error.message}`)
          else ok++
        }
      }
      setReport({ ok, skipped })
      void qc.invalidateQueries({ queryKey: ['field-bookings'] })
      void qc.invalidateQueries({ queryKey: ['field-windows'] })
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Woche kopieren" onClose={onClose}>
      {!report ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            Alle Buchungen und Freigaben der Woche ab {formatDate(toUtcIso(monday, '12:00'))} werden
            in jede folgende Woche kopiert. Schon belegte Kästchen werden übersprungen.
          </p>
          <Field label="Wöchentlich bis einschließlich">
            <input
              type="date"
              className={inputClass}
              value={until}
              min={addDays(monday, 7)}
              onChange={(e) => setUntil(e.target.value)}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <div className="flex gap-2">
            <Button disabled={busy || until < addDays(monday, 7)} onClick={() => void run()}>
              {busy ? 'Kopiere …' : 'Kopieren'}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Abbrechen
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3" role="status">
          <p>{report.ok} Einträge kopiert.</p>
          {report.skipped.length > 0 && (
            <details className="rounded-lg bg-amber-50 p-2 text-sm text-amber-900" open>
              <summary>{report.skipped.length} übersprungen</summary>
              <ul className="mt-1 list-disc pl-5">
                {report.skipped.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </details>
          )}
          <Button onClick={onClose}>Fertig</Button>
        </div>
      )}
    </Modal>
  )
}
