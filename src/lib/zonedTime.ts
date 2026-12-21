/**
 * Datum/Uhrzeit in der Vereins-Zeitzone (Südtirol = Europe/Rome) ohne Zusatzbibliothek.
 * Datumswerte sind 'YYYY-MM-DD', Uhrzeiten 'HH:MM'.
 */
export const CLUB_TZ = 'Europe/Rome'

const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: CLUB_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

function zonedParts(ms: number) {
  const p: Record<string, string> = {}
  for (const { type, value } of partsFmt.formatToParts(new Date(ms))) p[type] = value
  return p
}

/** Abstand der Zeitzone zu UTC in Millisekunden zum Zeitpunkt `ms`. */
function offsetAt(ms: number): number {
  const p = zonedParts(ms)
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second)
  return asUtc - Math.floor(ms / 1000) * 1000
}

/** Ortszeit (Datum + Uhrzeit in Europe/Rome) → UTC-ISO-String. */
export function toUtcIso(date: string, time: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const naive = Date.UTC(y, m - 1, d, hh, mm)
  let ms = naive - offsetAt(naive)
  ms = naive - offsetAt(ms) // zweiter Schritt korrigiert Tage mit Zeitumstellung
  return new Date(ms).toISOString()
}

/** UTC-ISO-String → Datum und Uhrzeit in Europe/Rome. */
export function toZoned(iso: string): { date: string; time: string } {
  const p = zonedParts(Date.parse(iso))
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

/** Heutiges Datum in Europe/Rome. */
export function todayZoned(now: Date = new Date()): string {
  return toZoned(now.toISOString()).date
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

/** Wochentag 1 = Montag … 7 = Sonntag. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return wd === 0 ? 7 : wd
}

const dateFmt = new Intl.DateTimeFormat('de-DE', {
  timeZone: CLUB_TZ,
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const monthFmt = new Intl.DateTimeFormat('de-DE', {
  timeZone: CLUB_TZ,
  month: 'long',
  year: 'numeric',
})

/** z. B. „Mo., 14.09.2026" */
export function formatDate(iso: string): string {
  return dateFmt.format(new Date(iso))
}

/** z. B. „September 2026" */
export function formatMonth(iso: string): string {
  return monthFmt.format(new Date(iso))
}

/** Datum mit Uhrzeit (Rom), z. B. „Mo., 21.12.2026 15:30“. */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} ${toZoned(iso).time}`
}
