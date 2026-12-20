import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { BackToAdmin } from '../admin/AdminPage'
import { useSeasons, useTeamsOfSeason } from '../admin/api'
import { useImportSquad, type ImportResult } from './api'
import { parseAttendanceSheet, type ParsedSheet } from './parseAttendanceSheet'

type Sheets = { sheet: string; data: unknown[][] }[]

/** Admin: Spielerliste (optional mit bisheriger Anwesenheit) aus Excel übernehmen. */
export function ImportPage() {
  const seasons = useSeasons()
  const [seasonId, setSeasonId] = useState('')
  const currentSeasonId = seasons.data?.find((s) => s.is_current)?.id ?? ''
  const activeSeasonId = seasonId || currentSeasonId
  const teams = useTeamsOfSeason(activeSeasonId || undefined).data ?? []
  const importSquad = useImportSquad()
  const [teamId, setTeamId] = useState('')
  const [sheets, setSheets] = useState<Sheets | null>(null)
  const [sheetName, setSheetName] = useState('')
  const [parsed, setParsed] = useState<ParsedSheet | null>(null)
  const [include, setInclude] = useState<boolean[]>([])
  const [withAttendance, setWithAttendance] = useState(true)
  const [readError, setReadError] = useState('')
  const [result, setResult] = useState<ImportResult | null>(null)

  function choose(all: Sheets, name: string) {
    const s = all.find((x) => x.sheet === name) ?? all[0]
    const p = parseAttendanceSheet(s.data)
    setSheetName(s.sheet)
    setParsed(p)
    setInclude(p.players.map(() => true))
    setResult(null)
  }

  async function onFile(file: File | undefined) {
    setReadError('')
    setParsed(null)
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

  function editPlayer(i: number, field: 'firstName' | 'lastName', value: string) {
    if (!parsed) return
    const players = parsed.players.map((p, j) => (j === i ? { ...p, [field]: value } : p))
    setParsed({ ...parsed, players })
  }

  const selected = include.filter(Boolean).length
  const canImport = !!teamId && !!parsed && selected > 0 && !importSquad.isPending

  return (
    <Page>
      <BackToAdmin />
      <PageHeader title="Excel-Import: Spieler und Anwesenheit" />
      <p className="mb-4 text-sm text-slate-600">
        Die Excel-Datei wird nur in deinem Browser gelesen. Übernommen werden ausschließlich die
        Zeilen, die du unten bestätigst. Auch alte Anwesenheitslisten früherer Saisonen lassen sich
        übernehmen: Termine am selben Tag werden ergänzt, vorhandene Einträge bleiben unverändert.
        Trainer können einzelne Spieler weiterhin selbst anlegen.
      </p>
      <details className="mb-4 rounded-lg bg-white p-3 text-sm ring-1 ring-slate-200">
        <summary className="cursor-pointer font-semibold text-primary">
          So muss die Excel-Datei aufgebaut sein
        </summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
          <li>Spalte A: Name (Nachname Vorname), Spalte B: Geburtsdatum</li>
          <li>ab Spalte C: eine Spalte je Einheit</li>
          <li>Zeile 1 (ab Spalte C): Datum der Einheit, z. B. 05.09.2026</li>
          <li>
            Zeile 2 (ab Spalte C): Art der Einheit – Training, Meisterschaft, Freundschaftsspiel,
            Turnier oder Hallentraining (auch T, MS, FS, TN, HAT)
          </li>
          <li>
            ab Zeile 3: je Spieler eine Zeile mit 1 = anwesend, E = entschuldigt, U =
            unentschuldigt, leer = abwesend
          </li>
        </ul>
        <div className="mt-2 overflow-x-auto">
          <table className="text-xs">
            <tbody className="[&_td]:border [&_td]:border-slate-300 [&_td]:px-2 [&_td]:py-1">
              <tr>
                <td>Name</td>
                <td>Geburtsdatum</td>
                <td>05.09.2026</td>
                <td>07.09.2026</td>
                <td>12.09.2026</td>
              </tr>
              <tr>
                <td></td>
                <td></td>
                <td>Training</td>
                <td>Training</td>
                <td>Meisterschaft</td>
              </tr>
              <tr>
                <td>Muster Max</td>
                <td>12.03.2015</td>
                <td>1</td>
                <td>E</td>
                <td>1</td>
              </tr>
              <tr>
                <td>Beispiel Anna</td>
                <td>01.06.2015</td>
                <td>1</td>
                <td></td>
                <td>U</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
      <Card className="mb-4 space-y-3">
        <Field label="Saison">
          <select
            className={inputClass}
            value={activeSeasonId}
            onChange={(e) => {
              setSeasonId(e.target.value)
              setTeamId('')
            }}
          >
            {(seasons.data ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.is_current ? ' (aktuell)' : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Mannschaft">
          <select className={inputClass} value={teamId} onChange={(e) => setTeamId(e.target.value)}>
            <option value="">Bitte wählen …</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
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

      {parsed && (
        <>
          <Card className="mb-4">
            <h2 className="mb-2 font-semibold">Vorschau</h2>
            <p className="text-sm">
              {parsed.players.length} Personen · {parsed.events.length} Termine ·{' '}
              {parsed.marks.length} Anwesenheitseinträge
            </p>
            {parsed.warnings.length > 0 && (
              <details
                className="mt-2 rounded-lg bg-amber-50 p-2 text-sm"
                open={parsed.warnings.length <= 5}
              >
                <summary className="cursor-pointer font-medium text-amber-900">
                  {parsed.warnings.length} Hinweise
                </summary>
                <ul className="mt-1 list-disc pl-5 text-amber-900">
                  {parsed.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </details>
            )}
            {parsed.events.length > 0 && (
              <label className="mt-3 flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  checked={withAttendance}
                  onChange={(e) => setWithAttendance(e.target.checked)}
                />
                Anwesenheit mitübernehmen (fehlende Termine werden mit Startzeit 17:00 angelegt)
              </label>
            )}
          </Card>

          <Card className="mb-4 overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-600">
                <tr className="border-b border-slate-200">
                  <th className="px-3 py-2">Übern.</th>
                  <th className="px-2 py-2">Nachname</th>
                  <th className="px-2 py-2">Vorname</th>
                  <th className="px-2 py-2">Geb.</th>
                  <th className="px-3 py-2">C/VC</th>
                </tr>
              </thead>
              <tbody>
                {parsed.players.map((p, i) => (
                  <tr key={i} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-1">
                      <input
                        type="checkbox"
                        aria-label={`${p.lastName} ${p.firstName} übernehmen`}
                        checked={include[i] ?? true}
                        onChange={(e) =>
                          setInclude((inc) => inc.map((v, j) => (j === i ? e.target.checked : v)))
                        }
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        aria-label={`Nachname Zeile ${i + 1}`}
                        className="w-full min-w-24 rounded border border-slate-200 px-2 py-1"
                        value={p.lastName}
                        onChange={(e) => editPlayer(i, 'lastName', e.target.value)}
                      />
                    </td>
                    <td className="px-2 py-1">
                      <input
                        aria-label={`Vorname Zeile ${i + 1}`}
                        className="w-full min-w-24 rounded border border-slate-200 px-2 py-1"
                        value={p.firstName}
                        onChange={(e) => editPlayer(i, 'firstName', e.target.value)}
                      />
                    </td>
                    <td className="px-2 py-1 whitespace-nowrap">
                      {p.birthDate ? p.birthDate.split('-').reverse().join('.') : '–'}
                    </td>
                    <td className="px-3 py-1">{p.captainRole ?? ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <ErrorText>{importSquad.error?.message}</ErrorText>
          {!teamId && (
            <p className="mb-2 text-sm text-slate-600">Bitte zuerst die Mannschaft wählen.</p>
          )}
          <Button
            disabled={!canImport}
            onClick={() =>
              importSquad.mutate(
                { teamId, sheet: parsed, include, withAttendance },
                { onSuccess: setResult },
              )
            }
          >
            {selected} Personen übernehmen
          </Button>
        </>
      )}

      {result && (
        <Card className="mt-4 bg-accent/10" role="status">
          <p className="font-semibold">Import abgeschlossen</p>
          <p className="text-sm">
            {result.created} Spieler neu angelegt, {result.existing} bereits vorhanden.
            {result.marks > 0 &&
              ` ${result.marks} Anwesenheitseinträge verarbeitet (vorhandene blieben unverändert); ${result.events} Termine neu angelegt, ${result.matchedEvents} vorhandenen Terminen zugeordnet.`}
          </p>
        </Card>
      )}
    </Page>
  )
}
