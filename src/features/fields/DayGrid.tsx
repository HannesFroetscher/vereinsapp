import { useEffect, useRef } from 'react'
import { fromMin, gridRange, layoutField, SLOT_MINUTES, toMin, type Window } from './grid'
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

const KIND_SHORT: Record<string, string> = { spiel: 'Spiel', sperre: 'Gesperrt', sonstiges: '' }

/**
 * Raster eines Tages wie in der Excel-Vorlage: Zeilen = Plätze (nach Anlage), Spalten =
 * 15-Minuten-Kästchen. Graues Kästchen vor der Einheit = Kabine/Puffer.
 */
export function DayGrid({
  date,
  venues,
  bookings,
  windows,
  selection,
  isClickable,
  onCellClick,
  onBookingClick,
}: {
  date: string
  venues: GridVenue[]
  bookings: BookingRow[]
  windows: Window[]
  selection?: Selection | null
  isClickable?: (fieldId: string, minute: number) => boolean
  onCellClick?: (fieldId: string, minute: number) => void
  onBookingClick?: (b: BookingRow) => void
}) {
  const [start, end] = gridRange(date, bookings, windows)
  const slots = (end - start) / SLOT_MINUTES
  const pct = (m: number) => `${((m - start) / (end - start)) * 100}%`
  const minWidth = `${slots * 28}px`
  // Am Handy zur ersten Belegung/Freigabe scrollen (sonst 15:00), damit nichts versteckt bleibt
  const scroller = useRef<HTMLDivElement>(null)
  const first = Math.min(
    ...bookings.map((b) => toMin(b.start_time) - SLOT_MINUTES),
    ...windows.map((w) => toMin(w.start_time)),
    15 * 60,
  )
  const firstKey = `${date}|${first}`
  useEffect(() => {
    const el = scroller.current
    if (!el || el.scrollWidth <= el.clientWidth) return
    const label = el.querySelector<HTMLElement>('[role=row] > div')?.offsetWidth ?? 96
    const track = el.scrollWidth - label
    el.scrollLeft = Math.max(0, ((first - start) / (end - start)) * track - 8)
    // nur beim Wechsel des Tages bzw. der ersten Belegung neu positionieren
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstKey])
  const labels = Array.from({ length: (end - start) / 30 }, (_, i) => start + i * 30)

  return (
    <div ref={scroller} className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <div role="grid" aria-label="Feldeinteilung" style={{ minWidth: `calc(${minWidth} + 9rem)` }}>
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
              const fw = windows.filter((w) => w.field_id === f.id)
              const laid = layoutField(fb)
              return (
                <div
                  key={f.id}
                  role="row"
                  aria-label={`${v.name} ${f.name}`}
                  className="flex border-b border-slate-100 last:border-b-0"
                >
                  <div className="sticky left-0 z-20 flex w-24 shrink-0 items-center border-r border-slate-200 bg-white px-2 text-xs leading-tight font-medium md:w-36 md:text-sm">
                    {f.short_name}
                  </div>
                  <div className="relative h-12 flex-1">
                    {/* freigegebene Fenster */}
                    {fw.map((w) => (
                      <div
                        key={w.id}
                        aria-hidden="true"
                        className="absolute inset-y-0 bg-[repeating-linear-gradient(45deg,#dcfce7_0,#dcfce7_6px,#f0fdf4_6px,#f0fdf4_12px)]"
                        style={{
                          left: pct(Math.max(start, toMin(w.start_time))),
                          width: `calc(${pct(Math.min(end, toMin(w.end_time)))} - ${pct(Math.max(start, toMin(w.start_time)))})`,
                        }}
                      />
                    ))}
                    {/* Kästchen */}
                    <div
                      className="absolute inset-0 grid"
                      style={{ gridTemplateColumns: `repeat(${slots}, 1fr)` }}
                    >
                      {Array.from({ length: slots }, (_, i) => {
                        const m = start + i * SLOT_MINUTES
                        const clickable = !!onCellClick && (isClickable?.(f.id, m) ?? true)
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
                            className={`${cls} hover:bg-primary/15`}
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
                          : (b.teams?.color ?? (b.team_id ? DEFAULT_TEAM_COLOR : '#cbd5e1'))
                      const bufferEnd = b.with_buffer ? from + SLOT_MINUTES : from
                      const label = [
                        b.teams?.name,
                        KIND_SHORT[b.kind],
                        b.kind === 'sonstiges' ? b.note : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onBookingClick?.(b)}
                          aria-label={`${label || 'Belegt'} ${fromMin(toMin(b.start_time))}–${fromMin(toMin(b.end_time))}${b.cabin ? `, Kabine ${b.cabin}` : ''}${lanes > 1 ? ', geteilt' : ''}`}
                          className={`absolute z-10 flex overflow-hidden rounded-sm text-left text-[11px] leading-tight shadow-sm ring-1 ring-black/10 ${
                            b.kind === 'spiel' ? 'ring-2 ring-slate-900' : ''
                          }`}
                          style={{
                            left: pct(Math.max(start, from)),
                            width: `calc(${pct(Math.min(end, to))} - ${pct(Math.max(start, from))})`,
                            top: lanes > 1 ? `${lane * 50}%` : 0,
                            height: lanes > 1 ? '50%' : '100%',
                          }}
                        >
                          {b.with_buffer && (
                            <span
                              className="flex h-full shrink-0 items-center justify-center bg-slate-300 font-semibold text-slate-800"
                              style={{ width: `${((bufferEnd - from) / (to - from)) * 100}%` }}
                            >
                              {b.cabin}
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
