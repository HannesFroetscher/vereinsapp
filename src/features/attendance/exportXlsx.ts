import type { Database } from '../../lib/database.types'
import { toZoned } from '../../lib/zonedTime'
import { eventShort, type AttendanceStatus, type EventType } from './eventLabels'
import { computeStats, markKey } from './matrixStats'

type SquadRole = Database['public']['Enums']['squad_role']
export type Cell = string | number | null

export interface ExportData {
  events: { id: string; type: EventType; starts_at: string }[]
  people: {
    id: string
    first_name: string
    last_name: string
    birth_date: string | null
    squad_role: SquadRole
  }[]
  marks: Partial<Record<string, AttendanceStatus>>
}

const markText: Record<AttendanceStatus, Cell> = {
  anwesend: 1,
  entschuldigt: 'E',
  unentschuldigt: 'U',
}

const deDate = (isoDate: string) => isoDate.split('-').reverse().join('.')

/**
 * Tabelle im Layout der bisherigen Excel-Listen: Zeile 1 Datum je Termin, Zeile 2 Kürzel,
 * danach je Person 1/E/U und am Ende Anwesend, Prozent, Unentschuldigt.
 * Personen in der gegebenen Reihenfolge; Co-Trainer/Betreuer in eigenem Bereich am Ende.
 */
export function buildAttendanceRows(data: ExportData): Cell[][] {
  const width = 2 + data.events.length + 3
  const header: Cell[] = [
    'Name',
    'Geburtsdatum',
    ...data.events.map((e) => deDate(toZoned(e.starts_at).date)),
    'Anwesend',
    'Prozent',
    'Unentschuldigt',
  ]
  const types: Cell[] = [
    null,
    null,
    ...data.events.map((e) => eventShort[e.type]),
    null,
    null,
    null,
  ]
  const stats = new Map(computeStats(data, 'alle').map((s) => [s.person.id, s]))
  const row = (p: ExportData['people'][number]): Cell[] => {
    const s = stats.get(p.id)!
    return [
      `${p.last_name} ${p.first_name}`.trim(),
      p.birth_date ? deDate(p.birth_date) : null,
      ...data.events.map((e) => {
        const m = data.marks[markKey(e.id, p.id)]
        return m ? markText[m] : null
      }),
      s.present,
      s.pct,
      s.unexcused,
    ]
  }
  const players = data.people.filter((p) => p.squad_role === 'spieler')
  const staff = data.people.filter((p) => p.squad_role !== 'spieler')
  const rows: Cell[][] = [header, types, ...players.map(row)]
  if (staff.length) {
    rows.push(Array<Cell>(width).fill(null))
    rows.push(['Co-Trainer & Betreuer', ...Array<Cell>(width - 1).fill(null)])
    rows.push(...staff.map(row))
  }
  rows.push(Array<Cell>(width).fill(null))
  rows.push(['Gesamt Einheiten:', data.events.length, ...Array<Cell>(width - 2).fill(null)])
  return rows
}

export function exportFileName(team: string, season: string): string {
  const clean = (s: string) =>
    s
      .trim()
      .replace(/[\\/]+/g, '-')
      .replace(/\s+/g, '_')
  return `Anwesenheit_${clean(team)}_${clean(season)}.xlsx`
}

/** Erzeugt die Datei im Browser und startet den Download (Bibliothek wird erst hier geladen). */
export async function downloadAttendanceXlsx(data: ExportData, fileName: string) {
  const { default: writeExcelFile } = await import('write-excel-file/browser')
  await writeExcelFile([{ sheet: 'Anwesenheit', data: buildAttendanceRows(data) }]).toFile(fileName)
}
