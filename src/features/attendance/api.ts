import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Database } from '../../lib/database.types'
import { supabase } from '../../lib/supabase'
import type { AttendanceStatus } from './eventLabels'
import { markKey } from './matrixStats'
import { applyTimeChange } from './seriesEdit'
import type { Marks } from './toggleStatus'

type Tables = Database['public']['Tables']
export type EventRow = Tables['events']['Row']
export type EventInsert = Tables['events']['Insert']
export type EventValues = Pick<
  EventRow,
  'type' | 'starts_at' | 'ends_at' | 'location' | 'opponent' | 'is_home' | 'note'
>
export type AttendanceRow = Tables['attendance']['Row']
export type Scope = 'single' | 'following'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

/** Termine einer Mannschaft im Zeitraum [fromIso, toIso), aufsteigend. */
export function useEvents(teamId: string | undefined, fromIso: string, toIso: string) {
  return useQuery({
    queryKey: ['events', teamId, fromIso, toIso],
    enabled: !!teamId,
    queryFn: async () =>
      check(
        await supabase
          .from('events')
          .select('*')
          .eq('team_id', teamId!)
          .gte('starts_at', fromIso)
          .lt('starts_at', toIso)
          .order('starts_at'),
      ) ?? [],
  })
}

export function useEvent(eventId: string | undefined) {
  return useQuery({
    queryKey: ['event', eventId],
    enabled: !!eventId,
    queryFn: async () =>
      check(await supabase.from('events').select('*').eq('id', eventId!).maybeSingle()),
  })
}

/** Vorheriger und nächster Termin derselben Mannschaft (für die Blätter-Knöpfe). */
export function useAdjacentEvents(event: EventRow | null | undefined) {
  return useQuery({
    queryKey: ['adjacent-events', event?.id, event?.starts_at],
    enabled: !!event,
    queryFn: async () => {
      const [prev, next] = await Promise.all([
        supabase
          .from('events')
          .select('id, type, starts_at')
          .eq('team_id', event!.team_id)
          .lt('starts_at', event!.starts_at)
          .order('starts_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('events')
          .select('id, type, starts_at')
          .eq('team_id', event!.team_id)
          .gt('starts_at', event!.starts_at)
          .order('starts_at')
          .limit(1)
          .maybeSingle(),
      ])
      return { prev: check(prev), next: check(next) }
    },
  })
}

function useInvalidateEvents() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['events'] })
    void qc.invalidateQueries({ queryKey: ['event'] })
    void qc.invalidateQueries({ queryKey: ['today-events'] })
    void qc.invalidateQueries({ queryKey: ['adjacent-events'] })
    void qc.invalidateQueries({ queryKey: ['team-stats'] })
    void qc.invalidateQueries({ queryKey: ['matrix'] })
    void qc.invalidateQueries({ queryKey: ['field-bookings'] })
    void qc.invalidateQueries({ queryKey: ['bus-trips'] })
    void qc.invalidateQueries({ queryKey: ['away-games'] })
  }
}

/** Legt einen oder mehrere Termine an (Serie: gleiche series_id). */
export function useCreateEvents() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: async (rows: EventInsert[]) =>
      (check(await supabase.from('events').insert(rows).select('id')) ?? []).map((r) => r.id),
    onSuccess: invalidate,
  })
}

/**
 * Ändert einen Termin oder – bei Serienterminen mit scope 'following' – diesen und alle
 * folgenden derselben Serie. Bei 'following' bleibt das Datum jedes Termins erhalten;
 * Uhrzeit, Art, Ort, Gegner, Heim/Auswärts und Notiz werden übernommen.
 */
export function useUpdateEvent() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: async (args: {
      event: EventRow
      values: EventValues
      scope: Scope
      startTime: string
      endTime: string
    }) => {
      const { event, values, scope } = args
      if (scope === 'single' || !event.series_id) {
        check(await supabase.from('events').update(values).eq('id', event.id))
        return
      }
      const following =
        check(
          await supabase
            .from('events')
            .select('id, starts_at')
            .eq('team_id', event.team_id)
            .eq('series_id', event.series_id)
            .gte('starts_at', event.starts_at)
            .order('starts_at'),
        ) ?? []
      // Nur geänderte Spalten je Termin aktualisieren (kein Upsert: keine Wiederanlage
      // gelöschter Termine, created_by bleibt erhalten).
      const shared = {
        type: values.type,
        location: values.location,
        opponent: values.opponent,
        is_home: values.is_home,
        note: values.note,
      }
      const results = await Promise.all(
        applyTimeChange(following, args.startTime, args.endTime).map((t) =>
          supabase
            .from('events')
            .update({ ...shared, starts_at: t.starts_at, ends_at: t.ends_at })
            .eq('id', t.id),
        ),
      )
      const failed = results.find((r) => r.error)
      if (failed?.error) throw new Error(failed.error.message)
    },
    onSuccess: invalidate,
  })
}

/** Löscht einen Termin oder diesen und alle folgenden der Serie (Anwesenheit kaskadiert). */
export function useDeleteEvent() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: async ({ event, scope }: { event: EventRow; scope: Scope }) => {
      if (scope === 'single' || !event.series_id) {
        check(await supabase.from('events').delete().eq('id', event.id))
      } else {
        check(
          await supabase
            .from('events')
            .delete()
            .eq('team_id', event.team_id)
            .eq('series_id', event.series_id)
            .gte('starts_at', event.starts_at),
        )
      }
    },
    onSuccess: invalidate,
  })
}

/** Anwesenheit eines Termins als Map player_id → Status. */
export function useAttendance(eventId: string | undefined) {
  return useQuery({
    queryKey: ['attendance', eventId],
    enabled: !!eventId,
    queryFn: async () => {
      const rows =
        check(
          await supabase.from('attendance').select('player_id, status').eq('event_id', eventId!),
        ) ?? []
      const marks: Marks = {}
      for (const r of rows) marks[r.player_id] = r.status
      return marks
    },
  })
}

/**
 * Setzt den Status mehrerer Kadermitglieder (null = Eintrag entfernen).
 * Optimistisch: Anzeige sofort, bei Fehler zurück auf den alten Stand.
 */
export function useSetAttendance(eventId: string) {
  const qc = useQueryClient()
  const key = ['attendance', eventId]
  return useMutation({
    // Nacheinander ausführen, damit schnelles Doppeltippen in der richtigen Reihenfolge ankommt
    scope: { id: `attendance-${eventId}` },
    mutationFn: async (changes: { playerId: string; status: AttendanceStatus | null }[]) => {
      const upserts = changes.filter((c) => c.status)
      const removals = changes.filter((c) => !c.status).map((c) => c.playerId)
      if (upserts.length)
        check(
          await supabase.from('attendance').upsert(
            upserts.map((c) => ({ event_id: eventId, player_id: c.playerId, status: c.status! })),
            { onConflict: 'event_id,player_id' },
          ),
        )
      if (removals.length)
        check(
          await supabase
            .from('attendance')
            .delete()
            .eq('event_id', eventId)
            .in('player_id', removals),
        )
    },
    onMutate: async (changes) => {
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<Marks>(key)
      const next: Marks = { ...previous }
      for (const c of changes) {
        if (c.status) next[c.playerId] = c.status
        else delete next[c.playerId]
      }
      qc.setQueryData(key, next)
      return { previous }
    },
    onError: (_e, _v, ctx) => {
      if (ctx) qc.setQueryData(key, ctx.previous)
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: key })
      void qc.invalidateQueries({ queryKey: ['player-stats'] })
      void qc.invalidateQueries({ queryKey: ['team-stats'] })
      void qc.invalidateQueries({ queryKey: ['matrix'] })
    },
  })
}

/** Heutige Termine der angegebenen Mannschaften (für die Startseite). */
export function useTodayEvents(teamIds: string[], fromIso: string, toIso: string) {
  return useQuery({
    queryKey: ['today-events', teamIds, fromIso, toIso],
    enabled: teamIds.length > 0,
    queryFn: async () =>
      check(
        await supabase
          .from('events')
          .select('*, teams(name)')
          .in('team_id', teamIds)
          .gte('starts_at', fromIso)
          .lt('starts_at', toIso)
          .order('starts_at'),
      ) ?? [],
  })
}

/**
 * Rohdaten für Auswertung und Matrix: vergangene Termine der Mannschaft im Zeitraum,
 * Kader und alle Anwesenheitseinträge.
 */
export function useAttendanceMatrix(teamId: string | undefined, fromIso: string, toIso: string) {
  return useQuery({
    queryKey: ['matrix', teamId, fromIso, toIso],
    enabled: !!teamId && !!fromIso,
    queryFn: async () => {
      const nowIso = new Date().toISOString()
      const until = toIso < nowIso ? toIso : nowIso
      const [events, people] = await Promise.all([
        supabase
          .from('events')
          .select('id, type, starts_at')
          .eq('team_id', teamId!)
          .gte('starts_at', fromIso)
          .lte('starts_at', until)
          .order('starts_at'),
        supabase.from('players').select('*').eq('team_id', teamId!),
      ])
      // Anwesenheit seitenweise laden (PostgREST liefert höchstens 1000 Zeilen je Anfrage)
      const PAGE = 1000
      const rows: { event_id: string; player_id: string; status: AttendanceStatus }[] = []
      for (let from = 0; ; from += PAGE) {
        const page =
          check(
            await supabase
              .from('attendance')
              .select('event_id, player_id, status, events!inner(team_id, starts_at)')
              .eq('events.team_id', teamId!)
              .gte('events.starts_at', fromIso)
              .lte('events.starts_at', until)
              .order('event_id')
              .order('player_id')
              .range(from, from + PAGE - 1),
          ) ?? []
        rows.push(...page)
        if (page.length < PAGE) break
      }
      const evs = check(events) ?? []
      const marks: Record<string, AttendanceStatus> = {}
      for (const r of rows) marks[markKey(r.event_id, r.player_id)] = r.status
      const marked = new Set(rows.map((r) => r.player_id))
      // Inaktive nur, wenn sie Einträge haben
      const squad = (check(people) ?? []).filter((p) => p.is_active || marked.has(p.id))
      return { events: evs, people: squad, marks }
    },
  })
}
