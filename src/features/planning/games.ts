import { formatDate, toUtcIso } from '../../lib/zonedTime'
import type { PlanField } from './distribute'

export interface FieldOption {
  key: string
  label: string
  fieldIds: string[]
}

/**
 * Platzauswahl für ein Heimspiel an einem Ort. `ganz`: in Mortin beide Hälften eines Feldes
 * zusammen (gleicher `full_field_key`), sonst der ganze Platz; `halb`: jeder Platz einzeln.
 * Sortiert nach Priorität.
 */
export function gameFieldOptions(
  fields: (PlanField & { full_field_key: string | null })[],
  need: 'halb' | 'ganz',
): FieldOption[] {
  const sorted = [...fields].sort((a, b) => a.priority - b.priority)
  if (need === 'halb') return sorted.map((f) => ({ key: f.id, label: f.name, fieldIds: [f.id] }))
  const out: FieldOption[] = []
  for (const f of sorted) {
    if (!f.full_field_key) {
      out.push({ key: f.id, label: f.name, fieldIds: [f.id] })
      continue
    }
    if (out.some((o) => o.key === f.full_field_key)) continue
    const parts = sorted.filter((x) => x.full_field_key === f.full_field_key)
    out.push({
      key: f.full_field_key,
      label: `${f.name.replace(/\s+\S+$/, '')} (ganzes Feld)`,
      fieldIds: parts.map((p) => p.id),
    })
  }
  return out
}

/** Vorschlag für die Spieldauer in Minuten (Platz belegt ab Anstoß). */
export const defaultGameMinutes = (need: 'halb' | 'ganz') => (need === 'ganz' ? 120 : 90)
/** So lange vor dem Anstoß ist der Platz zum Aufwärmen belegt. */
export const WARMUP_MINUTES = 30

/** Erste Mannschaft (eigene Kabine 1): Name enthält „Erste“, „1. Mannschaft“ oder „Kampf“. */
export const isFirstTeam = (name: string) => /erste|1\.\s*mannschaft|kampf/i.test(name)

/** Gültiger Kalendertag aus der Adresse (?woche=), sonst `fallback`. */
export function dayParam(value: string | null, fallback: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback
  return Number.isNaN(new Date(`${value}T12:00:00Z`).getTime()) ? fallback : value
}

/** Kalendertag (YYYY-MM-DD) als „Di., 03.09.2030“. */
export const fmtDay = (date: string) => formatDate(toUtcIso(date, '12:00'))

/** Höchstens so viele Mannschaften gleichzeitig je Platz (Admin; Grenze auch in der Datenbank). */
export const MAX_TEAMS = 3
