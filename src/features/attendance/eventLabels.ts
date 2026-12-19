import type { Database } from '../../lib/database.types'

export type EventType = Database['public']['Enums']['event_type']
export type AttendanceStatus = Database['public']['Enums']['attendance_status']

export const EVENT_TYPES: EventType[] = [
  'training',
  'meisterschaft',
  'freundschaftsspiel',
  'turnier',
  'hallentraining',
]

export const eventLabel: Record<EventType, string> = {
  training: 'Training',
  meisterschaft: 'Meisterschaft',
  freundschaftsspiel: 'Freundschaftsspiel',
  turnier: 'Turnier',
  hallentraining: 'Hallentraining',
}

/** Kürzel wie in den bisherigen Excel-Listen. */
export const eventShort: Record<EventType, string> = {
  training: 'T',
  meisterschaft: 'MS',
  freundschaftsspiel: 'FS',
  turnier: 'TN',
  hallentraining: 'HAT',
}

export const eventColor: Record<EventType, string> = {
  training: 'bg-accent/15 text-green-800',
  meisterschaft: 'bg-primary/15 text-primary',
  freundschaftsspiel: 'bg-sky-100 text-sky-800',
  turnier: 'bg-amber-100 text-amber-800',
  hallentraining: 'bg-teal-100 text-teal-800',
}

/** Spielarten haben Gegner und Heim/Auswärts. */
export function isGame(t: EventType): boolean {
  return t === 'meisterschaft' || t === 'freundschaftsspiel' || t === 'turnier'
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
