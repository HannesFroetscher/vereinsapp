import type { AttendanceStatus, EventType } from '../attendance/eventLabels'

export interface ParsedPlayer {
  firstName: string
  lastName: string
  birthDate: string | null
  captainRole: 'C' | 'VC' | null
}

export interface ParsedSheet {
  players: ParsedPlayer[]
  events: { date: string; type: EventType }[]
  marks: { playerIndex: number; eventIndex: number; status: AttendanceStatus }[]
  warnings: string[]
}

const TYPE_BY_SHORT: Record<string, EventType> = {
  T: 'training',
  MS: 'meisterschaft',
  FS: 'freundschaftsspiel',
  TN: 'turnier',
  HAT: 'hallentraining',
  MT: 'mannschaftstag',
}

/** Terminart aus Kürzel (T, MS, FS, TN, HAT) oder ausgeschriebenem Wort; sonst null. */
export function eventTypeOf(v: unknown): EventType | null {
  const t = text(v)
  const short = TYPE_BY_SHORT[t.toUpperCase()]
  if (short) return short
  const w = t.toLowerCase()
  if (!w) return null
  if (w.startsWith('halle')) return 'hallentraining'
  if (w.startsWith('train')) return 'training'
  if (w.startsWith('meister')) return 'meisterschaft'
  if (w.startsWith('freund') || w.startsWith('test')) return 'freundschaftsspiel'
  if (w.startsWith('turnier')) return 'turnier'
  if (w.startsWith('mannschaftstag')) return 'mannschaftstag'
  if (w.startsWith('sonst')) return 'sonstiges'
  return null
}

/** Zeilen, die keine Personen sind (Legenden, Summen). */
const SKIP_NAME =
  /^(name|anwesend|entschuldigt|unentschuldigt|abwesend|gesamt|summe|legende|prozent|anzahl|trainer|einheiten)\b/i

const pad = (n: number) => String(n).padStart(2, '0')

/** Excel-Datumswerte (Date, Seriennummer, „TT.MM.JJJJ“) → 'YYYY-MM-DD' oder null. */
export function toIsoDate(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${v.getUTCFullYear()}-${pad(v.getUTCMonth() + 1)}-${pad(v.getUTCDate())}`
  }
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    // Excel-Seriennummer: Tage seit 30.12.1899
    const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000)
    return toIsoDate(d)
  }
  if (typeof v === 'string') {
    // „05.09.2026“, „5.9.26“, auch mit Wochentag davor („Di 08.09.26“)
    const m = v
      .trim()
      .replace(/^[A-Za-zÄÖÜäöü]{2,3}\.?,?\s+/, '')
      .match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/)
    if (m) {
      const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
      const month = Number(m[2])
      const day = Number(m[1])
      const d = new Date(Date.UTC(year, month - 1, day))
      if (d.getUTCMonth() === month - 1 && d.getUTCDate() === day) return toIsoDate(d)
    }
  }
  return null
}

const text = (v: unknown) => (v == null ? '' : String(v).trim())

/** „Nachname Vorname (C)“ → Teile; erstes Wort = Nachname, Rest = Vorname. */
function splitName(raw: string): {
  firstName: string
  lastName: string
  captainRole: 'C' | 'VC' | null
} {
  let name = raw.replace(/\s+/g, ' ').trim()
  let captainRole: 'C' | 'VC' | null = null
  const cap = name.match(/\s*(?:\(\s*(VC|C)\s*\)|\s(VC|C))$/)
  if (cap) {
    captainRole = (cap[1] ?? cap[2]) as 'C' | 'VC'
    name = name.slice(0, cap.index).trim()
  }
  const [lastName, ...rest] = name.split(' ')
  return { lastName, firstName: rest.join(' '), captainRole }
}

function markOf(v: unknown): AttendanceStatus | null | 'invalid' {
  const t = text(v).toUpperCase()
  // leer, „-“ oder 0 = abwesend ohne Eintrag
  if (t === '' || t === '-' || t === '0') return null
  if (t === '1') return 'anwesend'
  if (t === 'E') return 'entschuldigt'
  if (t === 'U') return 'unentschuldigt'
  return 'invalid'
}

/**
 * Liest eine Anwesenheitsliste: Spalte A Name, Spalte B Geburtsdatum, ab Spalte C eine Spalte je
 * Einheit (Datumszeile, darunter die Art: Training, Meisterschaft, Freundschaftsspiel, Turnier,
 * Hallentraining oder Kürzel T/MS/FS/TN/HAT), Zellen 1/E/U, leer = abwesend. Fehler werden als Warnungen gesammelt, nie geworfen.
 */
export function parseAttendanceSheet(rows: unknown[][]): ParsedSheet {
  const warnings: string[] = []
  const cell = (r: number, c: number) => rows[r]?.[c]

  // Kopfzeile: erste Zeile mit Datum in Spalte C, sonst erste Zeile mit „Name“ in Spalte A
  let header = rows.findIndex((row) => toIsoDate(row?.[2]) !== null)
  if (header === -1) header = rows.findIndex((row) => /^name$/i.test(text(row?.[0])))

  const events: ParsedSheet['events'] = []
  let firstDataRow = header + 1
  if (header >= 0) {
    for (let c = 2; toIsoDate(cell(header, c)) !== null; c++) {
      events.push({ date: toIsoDate(cell(header, c))!, type: 'training' })
    }
  }
  if (events.length === 0) {
    warnings.push('Keine Termin-Spalten gefunden (Zeile mit Datum ab Spalte C fehlt).')
  } else {
    // Zeile mit der Terminart direkt unter der Datumszeile: Spalte A leer oder eine Terminart
    // erkannt (z. B. „Art“ in Spalte A und „Training“, „Turnier“ … ab Spalte C)
    const typeRow = header + 1
    const hasTypeRow =
      text(cell(typeRow, 0)) === '' || events.some((_e, i) => eventTypeOf(cell(typeRow, i + 2)))
    events.forEach((e, i) => {
      const short = hasTypeRow ? text(cell(typeRow, i + 2)) : ''
      const type = eventTypeOf(short)
      if (type) e.type = type
      else
        warnings.push(
          `Unbekannte Terminart „${short || 'leer'}“ am ${e.date} – als Training übernommen.`,
        )
    })
    if (hasTypeRow) firstDataRow = typeRow + 1
  }

  const players: ParsedPlayer[] = []
  const marks: ParsedSheet['marks'] = []
  for (let r = Math.max(firstDataRow, 0); r < rows.length; r++) {
    const rawName = text(cell(r, 0))
    if (!rawName || SKIP_NAME.test(rawName) || rawName.includes(':') || /^\d/.test(rawName))
      continue
    const { firstName, lastName, captainRole } = splitName(rawName)
    if (!firstName)
      warnings.push(`Zeile ${r + 1}: „${lastName}“ hat keinen Vornamen – bitte prüfen.`)
    const birthRaw = cell(r, 1)
    const birthDate = toIsoDate(birthRaw)
    if (birthRaw != null && text(birthRaw) !== '' && !birthDate)
      warnings.push(`Zeile ${r + 1}: Geburtsdatum „${text(birthRaw)}“ nicht erkannt.`)
    const playerIndex = players.push({ firstName, lastName, birthDate, captainRole }) - 1
    events.forEach((_e, eventIndex) => {
      const v = cell(r, eventIndex + 2)
      const status = markOf(v)
      if (status === 'invalid') {
        warnings.push(`Zeile ${r + 1}, ${events[eventIndex].date}: Wert „${text(v)}“ ignoriert.`)
      } else if (status) {
        marks.push({ playerIndex, eventIndex, status })
      }
    })
  }
  return { players, events, marks, warnings }
}
