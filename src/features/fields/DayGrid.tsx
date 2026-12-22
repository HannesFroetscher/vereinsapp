import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fromMin, GRID_SCROLL_START, gridRange, layoutField, SLOT_MINUTES, toMin } from './grid'
import type { BookingRow } from './api'
import { DEFAULT_TEAM_COLOR, textOn } from './teamColors'

export interface GridVenue {
  id: string
  name: string
  fields: { id: string; name: string; short_name: string }[]
}

export interface Selection {
  fieldId: string
  start: number
  end: number
}

/** Farbe für „Sonstiges“ ohne Mannschaft (Musikkapelle, Camps, Externe …) */
const OTHER_COLOR = '#c4b5fd'

const KIND_SHORT: Record<string, string> = { spiel: 'Spiel', sperre: 'Gesperrt', sonstiges: '' }

/**
 * Raster eines Tages wie in der Excel-Vorlage: Zeilen = Plätze (nach Anlage), Spalten =
 * 15-Minuten-Kästchen. Graues Kästchen vor der Einheit = Kabine/Puffer.
 */
export function DayGrid({
  date,
  venues,
  bookings,
  selection,
  isClickable,
  isFree,
  onCellClick,
  onBookingClick,
  unavailableFieldIds,
}: {
  date: string
  venues: GridVenue[]
  bookings: BookingRow[]
  selection?: Selection | null
  isClickable?: (fieldId: string, minute: number) => boolean
  /** Kästchen hellgrün hervorheben (frei buchbar) */
  isFree?: (fieldId: string, minute: number) => boolean
  onCellClick?: (fieldId: string, minute: number) => void
  onBookingClick?: (b: BookingRow) => void
  /** Plätze, die an diesem Tag nicht bespielbar sind (nicht buchbar, schraffiert) */
  unavailableFieldIds?: Set<string>
}) {
  const [start, end] = gridRange(date, bookings)
  const slots = (end - start) / SLOT_MINUTES
  const pct = (m: number) => `${((m - start) / (end - start)) * 100}%`
  // Beim Öffnen steht 16:00 ganz links; davor (ab 9:00) und danach wird gescrollt. Damit das
  // auch am PC geht, füllt der Bereich ab 16:00 mindestens die sichtbare Breite.
  const scroller = useRef<HTMLDivElement>(null)
  const first = Math.max(start, GRID_SCROLL_START)
  const [view, setView] = useState({ width: 0, label: 144 })
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () => {
      const label = el.querySelector<HTMLElement>('[role=row] > div')?.offsetWidth ?? 144
      setView((v) =>
        v.width === el.clientWidth && v.label === label ? v : { width: el.clientWidth, label },
      )
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const track = Math.max(
    slots * 28,
    first < end ? ((view.width - view.label) * (end - start)) / (end - first) : 0,
  )
  const scrollKey = `${date}|${start}|${end}|${Math.round(track)}`
  useEffect(() => {
    const el = scroller.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    el.scrollLeft = Math.max(0, ((first - start) / (end - start)) * track)
    // nur beim Wechsel des Tages, des Zeitbereichs oder der Breite neu positionieren
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollKey])
  const labels = Array.from({ length: (end - start) / 30 }, (_, i) => start + i * 30)

  return (
    <div ref={scroller} className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <div role="grid" aria-label="Feldeinteilung" style={{ minWidth: `${track + view.label}px` }}>
        {/* Kopf: Uhrzeiten wie im Excel (15.00, 15.30, …) */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
          <div className="sticky left-0 z-20 w-24 shrink-0 border-r border-slate-200 bg-slate-50 px-2 py-1 font-semibold md:w-36">
            Uhrzeit
          </div>
          <div
            className="grid flex-1"
            style={{ gridTemplateColumns: `repeat(${labels.length}, 1fr)` }}
          >
            {labels.map((m) => (
              <div key={m} className="border-l border-slate-200 px-1 py-1">
                {fromMin(m).replace(':', '.')}
              </div>
            ))}
          </div>
        </div>

        {venues.map((v) => (
          <div key={v.id}>
            <div className="border-b border-slate-200 bg-slate-100 py-0.5 text-xs font-semibold tracking-wide text-slate-600 uppercase">
              {/* bleibt beim seitlichen Scrollen links sichtbar */}
              <span className="sticky left-0 z-20 inline-block bg-slate-100 px-2">{v.name}</span>
            </div>
            {v.fields.map((f) => {
              const fb = bookings.filter((b) => b.field_id === f.id)
              const laid = layoutField(fb)
              const off = unavailableFieldIds?.has(f.id) ?? false
              return (
                <div
                  key={f.id}
                  role="row"
                  aria-label={`${v.name} ${f.name}${off ? ', nicht bespielbar' : ''}`}
                  className="flex border-b border-slate-100 last:border-b-0"
                >
                  <div className="sticky left-0 z-20 flex w-24 shrink-0 items-center border-r border-slate-200 bg-white px-2 text-xs leading-tight font-medium md:w-36 md:text-sm">
                    <span>
                      {f.short_name}
                      {off && (
                        <span className="block text-[10px] font-semibold text-red-700">
                          nicht bespielbar
                        </span>
                      )}
                    </span>
                  </div>
                  <div
                    className={`relative h-12 flex-1 ${off ? 'bg-[repeating-linear-gradient(45deg,#fee2e2_0,#fee2e2_6px,#fff_6px,#fff_12px)]' : ''}`}
                  >
                    {/* Kästchen */}
                    <div
                      className="absolute inset-0 grid"
                      style={{ gridTemplateColumns: `repeat(${slots}, 1fr)` }}
                    >
                      {Array.from({ length: slots }, (_, i) => {
                        const m = start + i * SLOT_MINUTES
                        const clickable = !off && !!onCellClick && (isClickable?.(f.id, m) ?? true)
                        const selected =
                          selection?.fieldId === f.id && m >= selection.start && m < selection.end
                        const cls = `h-full border-l ${m % 60 === 0 ? 'border-slate-300' : 'border-slate-100'} ${
                          selected ? 'bg-primary/30' : ''
                        }`
                        return clickable ? (
                          <button
                            key={m}
                            type="button"
                            aria-label={`${f.short_name} ${fromMin(m)}`}
                            className={`${cls} ${isFree?.(f.id, m) && !selected ? 'bg-green-50' : ''} hover:bg-primary/15`}
                            onClick={() => onCellClick(f.id, m)}
                          />
                        ) : (
                          <div key={m} className={cls} />
                        )
                      })}
                    </div>
                    {/* Buchungen */}
                    {laid.map(({ booking: b, from, to, lane, lanes }) => {
                      const color =
                        b.kind === 'sperre'
                          ? '#64748b'
                          : b.kind === 'sonstiges' && !b.team_id
                            ? OTHER_COLOR
                            : (b.teams?.color ?? (b.team_id ? DEFAULT_TEAM_COLOR : '#cbd5e1'))
                      const bufferEnd = b.with_buffer ? from + SLOT_MINUTES : from
                      const label = [
                        b.is_request ? 'Wunsch:' : '',
                        b.teams?.name,
                        KIND_SHORT[b.kind],
                        b.kind === 'sonstiges' ? b.note : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')
                        .replace('Wunsch: · ', 'Wunsch: ')
                      // Feldwunsch: nur gestrichelt umrandet, Mannschaftsfarbe als schmaler Streifen
                      if (b.is_request)
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => onBookingClick?.(b)}
                            aria-label={`${label} ${fromMin(toMin(b.start_time))}–${fromMin(toMin(b.end_time))}, noch nicht bestätigt`}
                            className="absolute z-10 flex items-center overflow-hidden rounded-sm border-2 border-dashed border-slate-500 bg-slate-200/90 text-left text-[11px] leading-tight text-slate-700 italic"
                            style={{
                              left: pct(Math.max(start, from)),
                              width: `calc(${pct(Math.min(end, to))} - ${pct(Math.max(start, from))})`,
                              top: `${(lane * 100) / lanes}%`,
                              height: `${100 / lanes}%`,
                              borderLeft: `6px solid ${color}`,
                            }}
                          >
                            <span className="truncate px-1 font-semibold">{label}</span>
                          </button>
                        )
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onBookingClick?.(b)}
                          aria-label={`${label || 'Belegt'} ${fromMin(toMin(b.start_time))}–${fromMin(toMin(b.end_time))}${b.cabin ? `, Kabine ${b.cabin}` : ''}${b.cabin_guest ? `, Gäste ${b.cabin_guest}` : ''}${lanes > 1 ? ', geteilt' : ''}`}
                          className={`absolute z-10 flex overflow-hidden rounded-sm text-left text-[11px] leading-tight shadow-sm ring-1 ring-black/10 ${
                            b.kind === 'spiel' ? 'ring-2 ring-slate-900' : ''
                          }`}
                          style={{
                            left: pct(Math.max(start, from)),
                            width: `calc(${pct(Math.min(end, to))} - ${pct(Math.max(start, from))})`,
                            top: `${(lane * 100) / lanes}%`,
                            height: `${100 / lanes}%`,
                          }}
                        >
                          {b.with_buffer && (
                            <span
                              className="flex h-full shrink-0 items-center justify-center bg-slate-300 font-semibold text-slate-800"
                              style={{ width: `${((bufferEnd - from) / (to - from)) * 100}%` }}
                            >
                              {b.cabin}
                              {b.cabin_guest ? `/${b.cabin_guest}` : ''}
                            </span>
                          )}
                          <span
                            className={`flex h-full min-w-0 flex-1 items-center px-1 font-semibold ${
                              b.kind === 'sperre'
                                ? 'bg-[repeating-linear-gradient(45deg,#64748b_0,#64748b_5px,#94a3b8_5px,#94a3b8_10px)]'
                                : ''
                            }`}
                            style={{
                              background: b.kind === 'sperre' ? undefined : color,
                              color: textOn(color),
                            }}
                          >
                            <span className="truncate">{label || 'Belegt'}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
