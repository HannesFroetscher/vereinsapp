import { toZoned } from '../../lib/zonedTime'
import type { EventType } from '../attendance/eventLabels'

/**
 * Ordnet die Termine einer Excel-Liste vorhandenen Terminen der Mannschaft zu:
 * gleicher Tag (Europe/Rome), bevorzugt gleiche Terminart. Jeder vorhandene Termin wird
 * höchstens einmal verwendet. Ergebnis: je Excel-Termin die ID oder null (neu anlegen).
 */
export function matchEvents(
  sheetEvents: { date: string; type: EventType }[],
  existing: { id: string; starts_at: string; type: EventType }[],
): (string | null)[] {
  const used = new Set<string>()
  const byDate = new Map<string, typeof existing>()
  for (const e of existing) {
    const d = toZoned(e.starts_at).date
    byDate.set(d, [...(byDate.get(d) ?? []), e])
  }
  return sheetEvents.map((s) => {
    const candidates = (byDate.get(s.date) ?? []).filter((e) => !used.has(e.id))
    const hit = candidates.find((e) => e.type === s.type) ?? candidates[0]
    if (!hit) return null
    used.add(hit.id)
    return hit.id
  })
}
