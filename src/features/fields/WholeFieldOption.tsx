import type { FieldInfo } from './grid'

/**
 * Häkchen „Ganzes Feld“ für Spiele auf einer Platzhälfte: bucht (oder wünscht) die andere Hälfte
 * mit. Braucht die Mannschaft laut Feldbedarf ein ganzes Feld, erscheint ohne Häkchen ein Hinweis.
 */
export function WholeFieldOption({
  field,
  partner,
  needsWhole,
  checked,
  onChange,
}: {
  field: Pick<FieldInfo, 'name'>
  partner: Pick<FieldInfo, 'name'>
  /** Feldbedarf der Mannschaft ist „ganz“ */
  needsWhole: boolean
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-1">
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          className="h-5 w-5 shrink-0"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>
          Ganzes Feld
          <span className="block text-sm text-slate-600">
            {field.name} + {partner.name}
          </span>
        </span>
      </label>
      {needsWhole && !checked && (
        <p className="pb-2 text-sm text-amber-800">
          Diese Mannschaft braucht für Spiele ein ganzes Feld. {field.name} ist nur eine Hälfte.
        </p>
      )}
    </div>
  )
}
