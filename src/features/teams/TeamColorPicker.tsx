import { useState } from 'react'
import { ErrorText } from '../../components/ui/form'
import { DEFAULT_TEAM_COLOR, SUGGESTED_COLORS, textOn } from '../fields/teamColors'
import { useSetTeamColor } from './api'

/** „Farbe im Feldplan“ auf der Mannschaftsseite: Trainer wählen die Farbe ihrer Mannschaft. */
export function TeamColorPicker({ teamId, color }: { teamId: string; color: string | null }) {
  const set = useSetTeamColor(teamId)
  const [open, setOpen] = useState(false)
  const [custom, setCustom] = useState((color ?? DEFAULT_TEAM_COLOR).toUpperCase())
  const current = (color ?? DEFAULT_TEAM_COLOR).toUpperCase()
  const choose = (c: string) => set.mutate(c.toUpperCase(), { onSuccess: () => setOpen(false) })

  return (
    <div className="mb-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex min-h-11 items-center gap-2 text-sm font-semibold text-primary"
      >
        <span
          aria-hidden="true"
          className="inline-block h-6 w-10 rounded ring-1 ring-slate-300"
          style={{ background: current, color: textOn(current) }}
        />
        Farbe im Feldplan ändern
      </button>
      {open && (
        <div className="mt-1 flex flex-wrap items-center gap-1 rounded-lg bg-white p-2 ring-1 ring-slate-200">
          {SUGGESTED_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Farbe ${c}`}
              aria-pressed={c.toUpperCase() === current}
              disabled={set.isPending}
              onClick={() => choose(c)}
              className={`h-10 w-10 rounded-lg ring-1 ring-slate-300 ${c.toUpperCase() === current ? 'outline-3 outline-offset-1 outline-primary' : ''}`}
              style={{ background: c }}
            />
          ))}
          <label className="ml-1 flex items-center gap-1 text-sm">
            Eigene:
            <input
              type="color"
              aria-label="Eigene Farbe"
              className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
              value={custom}
              onChange={(e) => setCustom(e.target.value.toUpperCase())}
            />
          </label>
          {custom !== current && (
            <button
              type="button"
              disabled={set.isPending}
              onClick={() => choose(custom)}
              className="min-h-10 rounded-lg bg-primary px-3 text-sm font-semibold text-white"
            >
              Übernehmen
            </button>
          )}
          <ErrorText>{set.error?.message}</ErrorText>
        </div>
      )}
    </div>
  )
}
