import { addDays, toUtcIso, weekdayOf } from '../../lib/zonedTime'

export interface SeriesInput {
  /** 1 = Montag … 7 = Sonntag */
  weekdays: number[]
  startTime: string
  endTime: string
  /** Startdatum der Serie (einschließlich) */
  from: string
  /** Enddatum der Serie (einschließlich) */
  to: string
  skipDates?: string[]
}

/** Höchstzahl an Terminen einer Serie (Schutz vor Tippfehlern beim Jahr). */
export const MAX_SERIES_EVENTS = 300

/** Erzeugt alle Termine einer Trainingsserie in UTC; berechnet in Europe/Rome. */
export function generateSeries(input: SeriesInput): { starts_at: string; ends_at: string }[] {
  if (input.endTime <= input.startTime) throw new Error('Ende muss nach dem Beginn liegen.')
  const skip = new Set(input.skipDates ?? [])
  const days = new Set(input.weekdays)
  const out: { starts_at: string; ends_at: string }[] = []
  for (let d = input.from; d <= input.to; d = addDays(d, 1)) {
    if (!days.has(weekdayOf(d)) || skip.has(d)) continue
    out.push({ starts_at: toUtcIso(d, input.startTime), ends_at: toUtcIso(d, input.endTime) })
    if (out.length > MAX_SERIES_EVENTS)
      throw new Error(`Mehr als ${MAX_SERIES_EVENTS} Termine – bitte Zeitraum prüfen.`)
  }
  return out
}
