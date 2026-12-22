import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Modal } from '../../components/ui/Modal'
import { supabase } from '../../lib/supabase'
import { addDays, formatDate, toUtcIso } from '../../lib/zonedTime'
import { useQueryClient } from '@tanstack/react-query'
import { bookLinked, eventTypeForKind } from './api'
import { occupied } from './grid'

/**
 * Admin: alle Buchungen einer Woche (Mo–So) wöchentlich bis zu einem Datum kopieren.
 * Jede Buchung (mit ihrem Termin) wird einzeln eingefügt; Konflikte werden übersprungen und
 * gemeldet. Mannschaftsbuchungen bekommen in jeder Woche einen eigenen Termin.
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
      const b = await supabase
        .from('field_bookings')
        .select(
          'id, field_id, date, start_time, end_time, team_id, kind, cabin, with_buffer, note, event_id, teams(name), fields(short_name, name, venues(name)), events(type, location, opponent, is_home, note)',
        )
        .gte('date', monday)
        .lte('date', sunday)
        .eq('is_request', false)
      if (b.error) throw new Error(b.error.message)
      // vorhandene Einträge im Zielzeitraum: nichts doppelt anlegen, belegte Plätze nicht teilen
      const tb = await supabase
        .from('field_bookings')
        .select('field_id, date, start_time, end_time, with_buffer')
        .gt('date', sunday)
        .lte('date', until)
        .eq('is_request', false)
      if (tb.error) throw new Error(tb.error.message)
      // nur gegen vor dem Kopieren vorhandene Buchungen prüfen, damit geteilte Plätze mitkommen
      const taken = tb.data ?? []
      let ok = 0
      const skipped: string[] = []
      // Buchungen desselben Termins (z. B. beide Hälften eines ganzen Feldes) gemeinsam kopieren
      const groups = new Map<string, NonNullable<typeof b.data>>()
      for (const row of b.data ?? []) {
        const key = row.event_id ?? row.id
        groups.set(key, [...(groups.get(key) ?? []), row])
      }
      for (let shift = 7; addDays(monday, shift) <= until; shift += 7) {
        for (const group of groups.values()) {
          const first = group[0]
          const date = addDays(first.date, shift)
          if (date > until) continue
          const label = `${formatDate(toUtcIso(date, '12:00'))} ${first.start_time.slice(0, 5)} ${group.map((g) => g.fields?.short_name ?? '').join('+')} ${first.teams?.name ?? ''}`
          const clash = group.some((row) => {
            const [s0, e0] = occupied(row)
            return taken.some(
              (t) =>
                t.field_id === row.field_id &&
                t.date === date &&
                occupied(t)[0] < e0 &&
                occupied(t)[1] > s0,
            )
          })
          if (clash) {
            skipped.push(`${label}: Platz schon belegt`)
            continue
          }
          const ev = first.events
          const field = first.fields
          try {
            // Mannschaftsbuchungen bekommen wie im Original einen Termin (Kopie des Vorbilds)
            await bookLinked(
              group.map((row) => ({
                field_id: row.field_id,
                date,
                start_time: row.start_time,
                end_time: row.end_time,
                team_id: row.team_id,
                kind: row.kind,
                cabin: row.cabin,
                with_buffer: row.with_buffer,
                note: row.note,
              })),
              ev
                ? {
                    type: ev.type,
                    location: ev.location,
                    opponent: ev.opponent,
                    is_home: ev.is_home,
                    note: ev.note,
                  }
                : {
                    type: eventTypeForKind(first.kind),
                    location: field ? `${field.venues?.name ?? ''} · ${field.name}` : null,
                  },
            )
            ok += group.length
          } catch (e) {
            skipped.push(`${label}: ${(e as Error).message}`)
          }
        }
      }
      setReport({ ok, skipped })
      void qc.invalidateQueries({ queryKey: ['field-bookings'] })
      void qc.invalidateQueries({ queryKey: ['events'] })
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
            Alle Buchungen der Woche ab {formatDate(toUtcIso(monday, '12:00'))} werden in jede
            folgende Woche kopiert. Schon belegte Kästchen werden übersprungen.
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
