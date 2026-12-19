import { toUtcIso, toZoned } from '../../lib/zonedTime'

/** Setzt für Termine neue Uhrzeiten; das Datum (in Europe/Rome) bleibt erhalten. */
export function applyTimeChange(
  events: { id: string; starts_at: string }[],
  startTime: string,
  endTime: string,
): { id: string; starts_at: string; ends_at: string | null }[] {
  return events.map((e) => {
    const { date } = toZoned(e.starts_at)
    return {
      id: e.id,
      starts_at: toUtcIso(date, startTime),
      ends_at: endTime ? toUtcIso(date, endTime) : null,
    }
  })
}
