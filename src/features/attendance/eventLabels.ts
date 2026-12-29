import type { Database } from '../../lib/database.types'

export type EventType = Database['public']['Enums']['event_type']
export type AttendanceStatus = Database['public']['Enums']['attendance_status']

export const EVENT_TYPES: EventType[] = [
  'training',
  'meisterschaft',
  'freundschaftsspiel',
  'turnier',
  'hallentraining',
  'mannschaftstag',
  'sonstiges',
]

export const eventLabel: Record<EventType, string> = {
  training: 'Training',
  meisterschaft: 'Meisterschaft',
  freundschaftsspiel: 'Freundschaftsspiel',
  turnier: 'Turnier',
  hallentraining: 'Hallentraining',
  mannschaftstag: 'Mannschaftstag',
  sonstiges: 'Sonstiges',
}

/** Kürzel wie in den bisherigen Excel-Listen. */
export const eventShort: Record<EventType, string> = {
  training: 'T',
  meisterschaft: 'MS',
  freundschaftsspiel: 'FS',
  turnier: 'TN',
  hallentraining: 'HAT',
  mannschaftstag: 'MT',
  sonstiges: 'S',
}

export const eventColor: Record<EventType, string> = {
  training: 'bg-accent/15 text-green-800',
  meisterschaft: 'bg-primary/15 text-primary',
  freundschaftsspiel: 'bg-sky-100 text-sky-800',
  turnier: 'bg-amber-100 text-amber-800',
  hallentraining: 'bg-teal-100 text-teal-800',
  mannschaftstag: 'bg-rose-100 text-rose-800',
  sonstiges: 'bg-slate-200 text-slate-700',
}

/** Termine, für die ein Bus gebucht werden kann (Auswärtsspiele prüft `busPossible`). */
export function busPossible(t: EventType, isHome: boolean | null): boolean {
  if (t === 'mannschaftstag' || t === 'sonstiges') return true
  return isGame(t) && isHome === false
}

/** Spielarten haben Gegner und Heim/Auswärts. */
export function isGame(t: EventType): boolean {
  return t === 'meisterschaft' || t === 'freundschaftsspiel' || t === 'turnier'
}

/** Buchungsart im Feldplan zur Terminart (gleich wie `change_event_field` in der Datenbank). */
export function bookingKind(t: EventType): 'training' | 'spiel' | 'sonstiges' {
  if (isGame(t)) return 'spiel'
  return t === 'training' || t === 'hallentraining' ? 'training' : 'sonstiges'
}

export const WEEKDAYS: { value: number; short: string }[] = [
  { value: 1, short: 'Mo' },
  { value: 2, short: 'Di' },
  { value: 3, short: 'Mi' },
  { value: 4, short: 'Do' },
  { value: 5, short: 'Fr' },
  { value: 6, short: 'Sa' },
  { value: 7, short: 'So' },
]
