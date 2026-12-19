import type { AttendanceStatus } from './eventLabels'

const buttons: { status: AttendanceStatus; label: string; aria: string; on: string }[] = [
  { status: 'anwesend', label: '✓', aria: 'anwesend', on: 'bg-accent text-white ring-accent' },
  {
    status: 'entschuldigt',
    label: 'E',
    aria: 'entschuldigt',
    on: 'bg-amber-400 text-slate-900 ring-amber-400',
  },
  {
    status: 'unentschuldigt',
    label: 'U',
    aria: 'unentschuldigt',
    on: 'bg-red-600 text-white ring-red-600',
  },
]

/** Eine Zeile der Anwesenheit mit drei großen Knöpfen. */
export function AttendanceRow({
  name,
  badge,
  status,
  disabled,
  onPress,
}: {
  name: string
  badge?: string | null
  status: AttendanceStatus | null
  disabled: boolean
  onPress: (s: AttendanceStatus) => void
}) {
  return (
    <li className="flex items-center gap-2 border-b border-slate-100 py-1.5 last:border-0">
      <span className="min-w-0 flex-1 truncate font-medium">
        {name}
        {badge && (
          <span className="ml-1.5 rounded bg-primary/10 px-1 text-xs font-bold text-primary">
            {badge}
          </span>
        )}
      </span>
      <span className="flex shrink-0 gap-1.5" role="group" aria-label={`Status ${name}`}>
        {buttons.map((b) => {
          const active = status === b.status
          return (
            <button
              key={b.status}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              aria-label={`${name}: ${b.aria}`}
              onClick={() => onPress(b.status)}
              className={`h-11 w-11 rounded-lg text-lg font-bold ring-1 transition-colors disabled:cursor-not-allowed ${
                active ? b.on : 'bg-white text-slate-400 ring-slate-300'
              } ${disabled && !active ? 'opacity-40' : ''}`}
            >
              {b.label}
            </button>
          )
        })}
      </span>
    </li>
  )
}
