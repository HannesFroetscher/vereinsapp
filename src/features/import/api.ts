import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { toUtcIso, addDays } from '../../lib/zonedTime'
import type { ParsedSheet } from './parseAttendanceSheet'
import { matchEvents } from './matchEvents'
import { nameKey, planImport } from './planImport'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

export interface ImportResult {
  created: number
  existing: number
  events: number
  marks: number
  /** Excel-Termine, die einem vorhandenen Termin zugeordnet wurden */
  matchedEvents: number
}

/** Startzeit für importierte Termine ohne bekannte Uhrzeit. */
export const IMPORT_START_TIME = '17:00'

/**
 * Übernimmt Spieler (und optional die bisherige Anwesenheit) in eine Mannschaft.
 * Läuft mit den Rechten des angemeldeten Admins (RLS); keine Datei verlässt den Browser.
 */
export function useImportSquad() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (args: {
      teamId: string
      sheet: ParsedSheet
      include: boolean[]
      withAttendance: boolean
    }): Promise<ImportResult> => {
      const { teamId, sheet, include, withAttendance } = args
      const existing =
        check(
          await supabase
            .from('players')
            .select('id, first_name, last_name, captain_role')
            .eq('team_id', teamId),
        ) ?? []
      const { toCreate, existingIds } = planImport(sheet.players, include, existing)
      // Kapitänsrollen nur übernehmen, wenn sie in der Mannschaft noch frei sind
      const taken = new Set(existing.map((p) => p.captain_role).filter(Boolean))
      const rows = toCreate.map(({ player }) => {
        const role =
          player.captainRole && !taken.has(player.captainRole) ? player.captainRole : null
        if (role) taken.add(role)
        return {
          id: crypto.randomUUID(),
          team_id: teamId,
          first_name: player.firstName.trim(),
          last_name: player.lastName.trim(),
          birth_date: player.birthDate,
          captain_role: role,
        }
      })
      // IDs im Browser vergeben, damit die Zuordnung nicht von der Rückgabereihenfolge abhängt
      if (rows.length) check(await supabase.from('players').insert(rows))
      const created = rows
      const idByIndex: Record<number, string> = { ...existingIds }
      toCreate.forEach((c, i) => (idByIndex[c.index] = rows[i].id))
      // Gleiche Namen in der Datei: spätere Zeilen auf den ersten Eintrag abbilden
      sheet.players.forEach((p, i) => {
        if (idByIndex[i] || include[i] === false) return
        const first = sheet.players.findIndex(
          (q, j) =>
            idByIndex[j] && nameKey(q.firstName, q.lastName) === nameKey(p.firstName, p.lastName),
        )
        if (first >= 0) idByIndex[i] = idByIndex[first]
      })

      const result: ImportResult = {
        created: created.length,
        existing: Object.keys(existingIds).length,
        events: 0,
        marks: 0,
        matchedEvents: 0,
      }
      if (!withAttendance || sheet.events.length === 0) return result

      // Vorhandene Termine im Zeitraum laden und nach Tag zuordnen (alte Listen ergänzen)
      const dates = sheet.events.map((e) => e.date).sort()
      const from = toUtcIso(dates[0], '00:00')
      const to = toUtcIso(addDays(dates.at(-1)!, 1), '00:00')
      const existingRes = await supabase
        .from('events')
        .select('id, starts_at, type')
        .eq('team_id', teamId)
        .gte('starts_at', from)
        .lt('starts_at', to)
      if (existingRes.error)
        throw new Error(`Spieler übernommen, Termine nicht geprüft: ${existingRes.error.message}`)
      const matched = matchEvents(sheet.events, existingRes.data ?? [])
      const eventIds = matched.map((id) => id ?? crypto.randomUUID())
      const newEvents = sheet.events
        .map((e, i) => ({
          id: eventIds[i],
          team_id: teamId,
          type: e.type,
          starts_at: toUtcIso(e.date, IMPORT_START_TIME),
          note: 'aus Excel übernommen',
        }))
        .filter((_e, i) => matched[i] === null)
      if (newEvents.length) {
        const evRes = await supabase.from('events').insert(newEvents)
        if (evRes.error)
          throw new Error(
            `Spieler übernommen, Termine nicht: ${evRes.error.message}. Ein erneuter Import legt keine doppelten Spieler an.`,
          )
      }
      const marks = sheet.marks
        .filter((m) => idByIndex[m.playerIndex])
        .map((m) => ({
          event_id: eventIds[m.eventIndex],
          player_id: idByIndex[m.playerIndex],
          status: m.status,
        }))
      // Vorhandene Einträge bleiben unverändert, nur fehlende werden ergänzt
      if (marks.length) {
        const res = await supabase
          .from('attendance')
          .upsert(marks, { onConflict: 'event_id,player_id', ignoreDuplicates: true })
        if (res.error) {
          const cleanup = newEvents.length
            ? await supabase
                .from('events')
                .delete()
                .in(
                  'id',
                  newEvents.map((e) => e.id),
                )
            : { error: null }
          throw new Error(
            `Spieler übernommen, Anwesenheit nicht: ${res.error.message}.` +
              (cleanup.error
                ? ' Bitte die neuen Termine („aus Excel übernommen“) von Hand löschen.'
                : ''),
          )
        }
      }
      return {
        ...result,
        events: newEvents.length,
        matchedEvents: matched.filter(Boolean).length,
        marks: marks.length,
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries()
    },
  })
}
