import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { planRoster, type ExistingRosterPlayer, type RosterRow } from './rosterImport'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

const PAGE = 1000

async function loadTeams(seasonId: string) {
  return (
    check(
      await supabase
        .from('teams')
        .select('id, name, sort_order')
        .eq('season_id', seasonId)
        .order('sort_order'),
    ) ?? []
  )
}

/** Alle Spieler der Mannschaften einer Saison (seitenweise, falls über 1000). */
async function loadPlayers(teamIds: string[]): Promise<ExistingRosterPlayer[]> {
  if (teamIds.length === 0) return []
  const all: ExistingRosterPlayer[] = []
  for (let from = 0; ; from += PAGE) {
    const page =
      check(
        await supabase
          .from('players')
          .select('id, team_id, first_name, last_name, birth_date, home_club')
          .in('team_id', teamIds)
          .order('id')
          .range(from, from + PAGE - 1),
      ) ?? []
    all.push(...page)
    if (page.length < PAGE) return all
  }
}

/** Mannschaften und Spieler einer Saison für die Vorschau. */
export function useRosterContext(seasonId: string | undefined) {
  return useQuery({
    queryKey: ['players', 'roster-import', seasonId],
    enabled: !!seasonId,
    queryFn: async () => {
      const teams = await loadTeams(seasonId!)
      const players = await loadPlayers(teams.map((t) => t.id))
      return { teams, players }
    },
  })
}

export interface RosterResult {
  created: number
  existing: number
  birthDatesAdded: number
  clubsUpdated: number
  teamsCreated: number
  skipped: number
}

/**
 * Vereinsliste übernehmen: Spieler der jeweiligen Mannschaft zuordnen, vorhandene nicht doppelt
 * anlegen, fehlende Geburtsdaten ergänzen und auf Wunsch fehlende Mannschaften anlegen.
 */
export function useImportRoster() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (args: {
      seasonId: string
      rows: RosterRow[]
      include: boolean[]
      createMissingTeams: boolean
    }): Promise<RosterResult> => {
      const { seasonId, rows, include, createMissingTeams } = args
      let teams = await loadTeams(seasonId)
      let teamsCreated = 0
      if (createMissingTeams) {
        const { missingTeams } = planRoster(rows, include, teams, [])
        if (missingTeams.length) {
          const maxSort = Math.max(0, ...teams.map((t) => t.sort_order))
          check(
            await supabase.from('teams').insert(
              missingTeams.map((name, i) => ({
                season_id: seasonId,
                name,
                sort_order: maxSort + 10 * (i + 1),
              })),
            ),
          )
          teamsCreated = missingTeams.length
          teams = await loadTeams(seasonId)
        }
      }
      const existing = await loadPlayers(teams.map((t) => t.id))
      const { items } = planRoster(rows, include, teams, existing)

      const inserts = items.flatMap((it, i) =>
        it.status === 'new'
          ? [
              {
                team_id: it.teamId!,
                first_name: rows[i].firstName,
                last_name: rows[i].lastName,
                birth_date: rows[i].birthDate,
                home_club: rows[i].homeClub,
              },
            ]
          : [],
      )
      for (let i = 0; i < inserts.length; i += 500) {
        check(await supabase.from('players').insert(inserts.slice(i, i + 500)))
      }

      // Fehlende Geburtsdaten bei vorhandenen Spielern ergänzen (vorhandene bleiben unverändert)
      const byId = new Map(existing.map((p) => [p.id, p]))
      let birthDatesAdded = 0
      for (const [i, it] of items.entries()) {
        if (it.status !== 'existing' || !rows[i].birthDate) continue
        if (byId.get(it.playerId!)?.birth_date) continue
        check(
          await supabase
            .from('players')
            .update({ birth_date: rows[i].birthDate })
            .eq('id', it.playerId!)
            .is('birth_date', null),
        )
        birthDatesAdded++
      }

      // Stammverein vorhandener Spieler übernehmen, wenn er in der Datei steht und abweicht
      let clubsUpdated = 0
      for (const [i, it] of items.entries()) {
        if (it.status !== 'existing' || !rows[i].homeClubGiven) continue
        if (byId.get(it.playerId!)?.home_club === rows[i].homeClub) continue
        check(
          await supabase
            .from('players')
            .update({ home_club: rows[i].homeClub })
            .eq('id', it.playerId!),
        )
        clubsUpdated++
      }

      return {
        created: inserts.length,
        clubsUpdated,
        existing: items.filter((it) => it.status === 'existing').length,
        birthDatesAdded,
        teamsCreated,
        skipped: items.filter((it) => !['new', 'existing'].includes(it.status)).length,
      }
    },
    onSuccess: () => void qc.invalidateQueries(),
  })
}
