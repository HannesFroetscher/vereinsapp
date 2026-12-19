import { formatDate } from '../../lib/zonedTime'
import { eventShort } from './eventLabels'
import { markKey, type MatrixData } from './matrixStats'

const cell = {
  anwesend: { text: '1', cls: 'bg-accent/20 text-green-900' },
  entschuldigt: { text: 'E', cls: 'bg-amber-100 text-amber-900' },
  unentschuldigt: { text: 'U', cls: 'bg-red-100 text-red-800' },
} as const

/** Spieler × Termine wie in der Excel-Liste; erste Spalte fixiert, horizontal scrollbar. */
type MatrixPerson = MatrixData['people'][number] & { section?: string }

export function AttendanceMatrix({
  events,
  people,
  marks,
}: {
  events: MatrixData['events']
  people: MatrixPerson[]
  marks: MatrixData['marks']
}) {
  if (events.length === 0) return <p className="text-slate-600">Noch keine vergangenen Termine.</p>
  return (
    <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
      <table className="border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 min-w-36 border-b border-slate-200 bg-white px-3 py-2 text-left">
              Name
            </th>
            {events.map((e) => (
              <th
                key={e.id}
                className="border-b border-l border-slate-200 px-1 py-1 text-center font-normal"
              >
                <span className="block text-xs text-slate-500">
                  {formatDate(e.starts_at).slice(5, 10)}
                </span>
                <span className="block text-xs font-bold">{eventShort[e.type]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {people.map((p) => (
            <tr key={p.id}>
              <th
                scope="row"
                className={`sticky left-0 z-10 border-b border-slate-100 bg-white px-3 py-1.5 text-left font-medium whitespace-nowrap ${
                  p.section ? 'border-t-4 border-t-slate-200' : ''
                }`}
              >
                {p.last_name} {p.first_name}
              </th>
              {events.map((e) => {
                const s = marks[markKey(e.id, p.id)]
                return (
                  <td
                    key={e.id}
                    className={`h-9 min-w-9 border-b border-l border-slate-100 text-center font-semibold ${
                      s ? cell[s].cls : ''
                    } ${p.section ? 'border-t-4 border-t-slate-200' : ''}`}
                  >
                    {s ? cell[s].text : ''}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
