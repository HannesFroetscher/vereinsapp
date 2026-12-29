import { addDays, toUtcIso, toZoned, todayZoned } from '../../lib/zonedTime'

/** Bereiche des Logbuchs (Spalte `area`, vergeben in der Migration activity_log). */
export const areaLabel: Record<string, string> = {
  anmeldung: 'Anmeldungen',
  termine: 'Termine',
  praesenz: 'Präsenzen',
  feldplan: 'Feldplan',
  kader: 'Kader & Notizen',
  busse: 'Busse & Veo-Kamera',
  vereinstermine: 'Vereinstermine',
  training: 'Training',
  dokumente: 'Dokumente',
  feedback: 'Feedback',
  benutzer: 'Benutzer',
  verwaltung: 'Mannschaften & Saisonen',
}

export type Change = { label: string; old?: string | null; new?: string | null }

export const PERIODS = [
  { value: 'heute', label: 'Heute', days: 0 },
  { value: '7', label: 'Letzte 7 Tage', days: 6 },
  { value: '30', label: 'Letzte 30 Tage', days: 29 },
  { value: 'alle', label: 'Alles', days: null },
] as const
export type Period = (typeof PERIODS)[number]['value']

/** Beginn des Zeitraums (Mitternacht in Südtirol) als UTC, `null` = ohne Grenze. */
export function periodStart(period: Period, today = todayZoned()): string | null {
  const days = PERIODS.find((p) => p.value === period)?.days
  return days == null ? null : toUtcIso(addDays(today, -days), '00:00')
}

/** Suchtext für `ilike`: Platzhalter % und _ wörtlich nehmen. */
export function likePattern(search: string): string {
  return `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`
}

/** Einträge (neueste zuerst) nach Tag in Südtirol gruppieren. */
export function groupByDay<T extends { at: string }>(rows: T[]): { date: string; rows: T[] }[] {
  const days: { date: string; rows: T[] }[] = []
  for (const row of rows) {
    const { date } = toZoned(row.at)
    const last = days.at(-1)
    if (last?.date === date) last.rows.push(row)
    else days.push({ date, rows: [row] })
  }
  return days
}
