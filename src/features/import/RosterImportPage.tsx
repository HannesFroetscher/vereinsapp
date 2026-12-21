import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { BackToAdmin } from '../admin/AdminPage'
import { useSeasons } from '../admin/api'
import { parseRosterSheet, planRoster, type RosterRow, type RosterStatus } from './rosterImport'
import { useImportRoster, useRosterContext, type RosterResult } from './rosterApi'

type Sheets = { sheet: string; data: unknown[][] }[]

const STATUS: Record<RosterStatus, { label: string; cls: string }> = {
  new: { label: 'neu', cls: 'bg-accent/15 text-green-800' },
  existing: { label: 'vorhanden', cls: 'bg-slate-100 text-slate-600' },
  duplicate: { label: 'doppelt in Datei', cls: 'bg-slate-100 text-slate-600' },
  missingTeam: { label: 'Mannschaft fehlt', cls: 'bg-amber-100 text-amber-900' },
  noTeam: { label: 'ohne Mannschaft', cls: 'bg-amber-100 text-amber-900' },
  skipped: { label: 'abgewählt', cls: 'bg-slate-100 text-slate-500' },
}

/** Admin: Vereinsliste (A Nachname, B Vorname, C Mannschaft, D Geburtsdatum, E Stammverein) übernehmen. */
export function RosterImportPage() {
  const seasons = useSeasons()
  const [seasonId, setSeasonId] = useState('')
  const activeSeasonId = seasonId || (seasons.data?.find((s) => s.is_current)?.id ?? '')
  const ctx = useRosterContext(activeSeasonId || undefined)
  const importRoster = useImportRoster()
  const [sheets, setSheets] = useState<Sheets | null>(null)
  const [sheetName, setSheetName] = useState('')
  const [rows, setRows] = useState<RosterRow[] | null>(null)
  const [warnings, setWarnings] = useState<string[]>([])
  const [include, setInclude] = useState<boolean[]>([])
  const [createTeams, setCreateTeams] = useState(false)
  const [readError, setReadError] = useState('')
  const [result, setResult] = useState<RosterResult | null>(null)

  function choose(all: Sheets, name: string) {
    const s = all.find((x) => x.sheet === name) ?? all[0]
    const p = parseRosterSheet(s.data)
    setSheetName(s.sheet)
    setRows(p.rows)
    setWarnings(p.warnings)
    setInclude(p.rows.map(() => true))
    setResult(null)
  }

  async function onFile(file: File | undefined) {
    setReadError('')
    setRows(null)
    setSheets(null)
    setResult(null)
    if (!file) return
    try {
      const { default: readExcelFile } = await import('read-excel-file/browser')
      const all = (await readExcelFile(file)) as Sheets
      setSheets(all)
      choose(all, all[0]?.sheet ?? '')
    } catch {
      setReadError('Die Datei konnte nicht gelesen werden. Bitte eine .xlsx-Datei wählen.')
    }
  }

  function edit(i: number, field: 'lastName' | 'firstName' | 'teamName', value: string) {
    setRows((rs) => rs && rs.map((r, j) => (j === i ? { ...r, [field]: value } : r)))
  }

  const plan = useMemo(
    () => (rows && ctx.data ? planRoster(rows, include, ctx.data.teams, ctx.data.players) : null),
    [rows, include, ctx.data],
  )
  const count = (s: RosterStatus) => plan?.items.filter((it) => it.status === s).length ?? 0
  const toCreate = count('new') + (createTeams ? count('missingTeam') : 0)
  const canImport = !!plan && toCreate + count('existing') > 0 && !importRoster.isPending

  return (
    <Page>
      <BackToAdmin />
      <PageHeader title="Vereinsliste importieren" />
      <p className="mb-4 text-sm text-slate-600">
        Eine Excel-Liste mit allen Spielern des Vereins: <strong>Spalte A</strong> Nachname,{' '}
        <strong>B</strong> Vorname, <strong>C</strong> Mannschaft, <strong>D</strong> Geburtsdatum,{' '}
        <strong>E</strong> Stammverein (leer = St. Martin Moos). Eine Kopfzeile darf vorhanden sein.
        Die Mannschaft wird über ihren Namen in der gewählten Saison gefunden („U 11“ = „U11“).
        Vorhandene Spieler werden nicht doppelt angelegt; fehlt bei ihnen das Geburtsdatum, wird es
        ergänzt; ein angegebener Stammverein wird übernommen. Die Datei wird nur in deinem Browser
        gelesen.
      </p>
      <Card className="mb-4 space-y-3">
        <Field label="Saison">
          <select
            className={inputClass}
            value={activeSeasonId}
            onChange={(e) => setSeasonId(e.target.value)}
          >
            {(seasons.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.is_current ? ' (aktuell)' : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Excel-Datei (.xlsx)">
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className={inputClass}
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </Field>
        {sheets && sheets.length > 1 && (
          <Field label="Tabellenblatt">
            <select
              className={inputClass}
              value={sheetName}
              onChange={(e) => choose(sheets, e.target.value)}
            >
              {sheets.map((s) => (
                <option key={s.sheet}>{s.sheet}</option>
              ))}
            </select>
          </Field>
        )}
        <ErrorText>{readError}</ErrorText>
      </Card>

      {rows && plan && (
        <>
          <Card className="mb-4">
            <h2 className="mb-2 font-semibold">Vorschau</h2>
            <p className="text-sm">
              {rows.length} Personen · {count('new')} neu · {count('existing')} vorhanden
              {count('missingTeam') + count('noTeam') > 0 &&
                ` · ${count('missingTeam') + count('noTeam')} ohne passende Mannschaft`}
            </p>
            {warnings.length > 0 && (
              <details
                className="mt-2 rounded-lg bg-amber-50 p-2 text-sm"
                open={warnings.length <= 5}
              >
                <summary className="cursor-pointer font-medium text-amber-900">
                  {warnings.length} Hinweise
                </summary>
                <ul className="mt-1 list-disc pl-5 text-amber-900">
                  {warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </details>
            )}
            {plan.missingTeams.length > 0 && (
              <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                <p>
                  Diese Mannschaften gibt es in der Saison noch nicht:{' '}
                  <strong>{plan.missingTeams.join(', ')}</strong>. Du kannst den Namen in der
                  Tabelle korrigieren oder die Mannschaften anlegen lassen.
                </p>
                <label className="mt-2 flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    checked={createTeams}
                    onChange={(e) => setCreateTeams(e.target.checked)}
                  />
                  Fehlende Mannschaften anlegen
                </label>
              </div>
            )}
          </Card>

          <Card className="mb-4 overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-600">
                <tr className="border-b border-slate-200">
                  <th className="px-3 py-2">Übern.</th>
                  <th className="px-2 py-2">Nachname</th>
                  <th className="px-2 py-2">Vorname</th>
                  <th className="px-2 py-2">Mannschaft</th>
                  <th className="px-2 py-2">Geb.</th>
                  <th className="px-2 py-2">Stammverein</th>
                  <th className="px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const st = STATUS[plan.items[i].status]
                  return (
                    <tr key={i} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-1">
                        <input
                          type="checkbox"
                          aria-label={`${r.lastName} ${r.firstName} übernehmen`}
                          checked={include[i] ?? true}
                          onChange={(e) =>
                            setInclude((inc) => inc.map((v, j) => (j === i ? e.target.checked : v)))
                          }
                        />
                      </td>
                      {(['lastName', 'firstName', 'teamName'] as const).map((f) => (
                        <td key={f} className="px-2 py-1">
                          <input
                            aria-label={`${f === 'lastName' ? 'Nachname' : f === 'firstName' ? 'Vorname' : 'Mannschaft'} Zeile ${i + 1}`}
                            className="w-full min-w-20 rounded border border-slate-200 px-2 py-1"
                            value={r[f]}
                            onChange={(e) => edit(i, f, e.target.value)}
                          />
                        </td>
                      ))}
                      <td className="px-2 py-1 whitespace-nowrap">
                        {r.birthDate ? r.birthDate.split('-').reverse().join('.') : '–'}
                      </td>
                      <td className="px-2 py-1 whitespace-nowrap">{r.homeClub}</td>
                      <td className="px-3 py-1">
                        <span
                          className={`rounded px-1.5 py-0.5 text-xs whitespace-nowrap ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>

          <ErrorText>{importRoster.error?.message}</ErrorText>
          <Button
            disabled={!canImport}
            onClick={() =>
              importRoster.mutate(
                {
                  seasonId: activeSeasonId,
                  rows,
                  include,
                  createMissingTeams: createTeams,
                },
                { onSuccess: setResult },
              )
            }
          >
            {toCreate} Spieler neu anlegen
          </Button>
        </>
      )}

      {result && (
        <Card className="mt-4 bg-accent/10" role="status">
          <p className="font-semibold">Import abgeschlossen</p>
          <p className="text-sm">
            {result.created} Spieler neu angelegt, {result.existing} bereits vorhanden
            {result.birthDatesAdded > 0 &&
              ` (bei ${result.birthDatesAdded} das Geburtsdatum ergänzt)`}
            {result.clubsUpdated > 0 && ` (bei ${result.clubsUpdated} den Stammverein geändert)`}.
            {result.teamsCreated > 0 &&
              ` ${result.teamsCreated} ${result.teamsCreated === 1 ? 'Mannschaft' : 'Mannschaften'} neu angelegt.`}
            {result.skipped > 0 && ` ${result.skipped} Zeilen nicht übernommen.`}
          </p>
        </Card>
      )}
    </Page>
  )
}
