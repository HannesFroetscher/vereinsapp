import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Button } from '../../components/ui/Button'
import { ErrorText } from '../../components/ui/form'
import { Spinner } from '../../components/ui/Spinner'
import { supabase } from '../../lib/supabase'
import { addDays, formatDate, todayZoned, toUtcIso, toZoned } from '../../lib/zonedTime'
import { club } from '../../config/club'
import { useBuses, useBusTrips } from '../buses/api'
import { useClubEvents } from '../club/api'
import { confirmedOnly, useBookings, useVenues, type BookingRow } from './api'
import { fromMin, layoutField, SLOT_MINUTES, toMin } from './grid'
import { DEFAULT_TEAM_COLOR, textOn } from './teamColors'
import {
  dot,
  mondayOf,
  otherPlaceGames,
  otherTeamEvents,
  printRange,
  type PrintEvent,
  type SideItem,
} from './weekPrint'

const OTHER_COLOR = '#c4b5fd'
const DAY_NAMES = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
/** Höhe eines Tagesblocks und der Kopfzeile in mm (7 Tage passen auf eine A4-Seite). */
const DAY_MM = 38
const HEAD_MM = 4.5

/** Termine aller Mannschaften der Woche (für Spiele ohne Feld und Gegner/Uhrzeit). */
function useWeekEvents(fromIso: string, toIso: string) {
  return useQuery({
    queryKey: ['events', 'week-print', fromIso, toIso],
    queryFn: async (): Promise<PrintEvent[]> => {
      const res = await supabase
        .from('events')
        .select(
          'id, team_id, type, starts_at, ends_at, is_home, opponent, location, teams(name, color)',
        )
        .gte('starts_at', fromIso)
        .lt('starts_at', toIso)
        .order('starts_at')
      if (res.error) throw new Error(res.error.message)
      return res.data ?? []
    },
  })
}

/**
 * `/felder/druck?woche=…` – Feldeinteilung einer Woche auf einer A4-Seite zum Drucken oder als
 * PDF speichern, wie die bisherige Papiervorlage: je Tag das Raster der Plätze, daneben Spiele
 * auf anderen Plätzen, Busreservierungen und Sonstiges.
 */
export function WeekPrintPage() {
  const [params, setParams] = useSearchParams()
  const monday = mondayOf(params.get('woche') ?? params.get('datum') ?? todayZoned())
  const sunday = addDays(monday, 6)
  const fromIso = toUtcIso(monday, '00:00')
  const toIso = toUtcIso(addDays(monday, 7), '00:00')
  const venues = useVenues()
  const bookings = useBookings(monday, sunday)
  const events = useWeekEvents(fromIso, toIso)
  const trips = useBusTrips(fromIso, toIso)
  const buses = useBuses()
  const clubEvents = useClubEvents(fromIso, toIso)
  const queries = [venues, bookings, events, trips, buses, clubEvents]
  const loading = queries.some((q) => q.isLoading)
  const error = queries.find((q) => q.error)?.error?.message
  const go = (d: string) => setParams({ woche: mondayOf(d) }, { replace: true })

  // Ausdruck: nur bestätigte Buchungen (keine Wünsche)
  const allBookings = confirmedOnly(bookings.data ?? [])
  const allEvents = events.data ?? []
  const eventById = new Map(allEvents.map((e) => [e.id, e]))
  const busName = (id: string) => buses.data?.find((b) => b.id === id)?.name ?? 'Bus'
  const fieldCount = (venues.data ?? []).reduce((n, v) => n + v.fields.length, 0) || 1
  const rowMm = (DAY_MM - HEAD_MM) / fieldCount

  const busItems = (date: string): SideItem[] =>
    (trips.data ?? [])
      .filter((t) => toZoned(t.depart_at).date === date)
      .map((t) => ({
        key: t.id,
        text: `${busName(t.bus_id)}: ${
          t.club_events?.title ?? t.events?.teams?.name ?? ''
        } ${dot(toZoned(t.depart_at).time)}–${dot(toZoned(t.return_at).time)}`,
      }))
  const otherItems = (date: string): SideItem[] => [
    ...(clubEvents.data ?? [])
      .filter((c) => toZoned(c.starts_at).date === date)
      .map((c) => ({
        key: c.id,
        text: `${dot(toZoned(c.starts_at).time)} ${c.title}${c.location ? ` (${c.location})` : ''}`,
        color: '#fde68a',
      })),
    ...otherTeamEvents(date, allEvents, allBookings),
  ]

  const barText = (b: BookingRow) => {
    if (b.kind === 'sperre') return b.note || 'Gesperrt'
    if (!b.team_id) return b.note || 'Sonstiges'
    const ev = b.event_id ? eventById.get(b.event_id) : undefined
    const name = b.teams?.name ?? ''
    if (b.kind === 'spiel' && ev?.opponent) return `${name} VS ${ev.opponent}`
    return name
  }
  const barColor = (b: BookingRow) =>
    b.kind === 'sperre'
      ? '#64748b'
      : !b.team_id
        ? OTHER_COLOR
        : (b.teams?.color ?? DEFAULT_TEAM_COLOR)

  const side = (items: SideItem[]) => (
    <div className="wp-side">
      {items.map((it) => (
        <div
          key={it.key}
          className="wp-item"
          style={it.color ? { background: it.color, color: textOn(it.color) } : undefined}
        >
          {it.text}
        </div>
      ))}
    </div>
  )

  return (
    <div className="wp-root">
      <style>{PRINT_CSS}</style>
      <div className="wp-toolbar print:hidden">
        <Link to={`/felder?datum=${monday}`} className="text-sm text-primary underline">
          ← Feldplan
        </Link>
        <div className="flex items-center gap-1">
          <Button variant="ghost" aria-label="Vorige Woche" onClick={() => go(addDays(monday, -7))}>
            ←
          </Button>
          <span className="font-semibold">
            {formatDate(toUtcIso(monday, '12:00'))} – {formatDate(toUtcIso(sunday, '12:00'))}
          </span>
          <Button variant="ghost" aria-label="Nächste Woche" onClick={() => go(addDays(monday, 7))}>
            →
          </Button>
        </div>
        <Button onClick={() => window.print()} disabled={loading}>
          🖨 Drucken / als PDF speichern
        </Button>
        <p className="w-full text-xs text-slate-600">
          Tipp: Im Druckdialog „Als PDF speichern“ wählen; Format A4 hoch, Ränder „Standard“ oder
          „Keine“.
        </p>
        <ErrorText>{error}</ErrorText>
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <div className="wp-scroll">
          <div className="wp-sheet" aria-label="Feldeinteilung Woche">
            <div className="wp-title">
              <strong>Feldeinteilung</strong> {club.name} · {formatDate(toUtcIso(monday, '12:00'))}{' '}
              – {formatDate(toUtcIso(sunday, '12:00'))}
            </div>
            {Array.from({ length: 7 }, (_, i) => {
              const date = addDays(monday, i)
              const dayBookings = allBookings.filter((b) => b.date === date)
              const [start, end] = printRange(date, allBookings)
              const span = end - start
              const pct = (m: number) => `${((m - start) / span) * 100}%`
              // bei langen Tagen (Wochenende) nur volle Stunden beschriften
              const step = span > 7 * 60 ? 60 : 30
              const halfHours = Array.from(
                { length: Math.ceil(span / step) },
                (_, k) => start + k * step,
              ).filter((m) => m > start && m < end)
              const slots = span / SLOT_MINUTES
              return (
                <section key={date} className="wp-day" style={{ height: `${DAY_MM}mm` }}>
                  <div className="wp-dayname">
                    <span>
                      {DAY_NAMES[i]}, {date.slice(8, 10)}.{date.slice(5, 7)}.
                    </span>
                  </div>
                  <div className="wp-venues">
                    <div style={{ height: `${HEAD_MM}mm` }} />
                    {(venues.data ?? []).map((v) => (
                      <div
                        key={v.id}
                        className="wp-venue"
                        style={{ height: `${rowMm * v.fields.length}mm` }}
                      >
                        <span>{v.name}</span>
                      </div>
                    ))}
                  </div>
                  <div className="wp-fields">
                    <div className="wp-head" style={{ height: `${HEAD_MM}mm` }}>
                      Uhrzeit
                    </div>
                    {(venues.data ?? []).flatMap((v) =>
                      v.fields.map((f) => (
                        <div key={f.id} className="wp-field" style={{ height: `${rowMm}mm` }}>
                          {f.short_name}
                        </div>
                      )),
                    )}
                  </div>
                  <div className="wp-grid">
                    {/* senkrechte Rasterlinien: kräftig je halbe Stunde, fein je Viertelstunde */}
                    {Array.from(
                      { length: slots - 1 },
                      (_, k) => start + (k + 1) * SLOT_MINUTES,
                    ).map((m) => (
                      <div
                        key={m}
                        aria-hidden="true"
                        className={m % 30 === 0 ? 'wp-vline wp-vline-half' : 'wp-vline'}
                        style={{ left: pct(m) }}
                      />
                    ))}
                    <div className="wp-head wp-times" style={{ height: `${HEAD_MM}mm` }}>
                      {halfHours.map((m) => (
                        <span key={m} style={{ left: pct(m) }}>
                          {dot(fromMin(m))}
                        </span>
                      ))}
                    </div>
                    {(venues.data ?? []).flatMap((v) =>
                      v.fields.map((f) => {
                        const laid = layoutField(dayBookings.filter((b) => b.field_id === f.id))
                        return (
                          <div
                            key={f.id}
                            className="wp-row"
                            style={{
                              height: `${rowMm}mm`,
                            }}
                          >
                            {laid.map(({ booking: b, from, to, lane, lanes }) => {
                              const color = barColor(b)
                              const bufferEnd = b.with_buffer ? from + SLOT_MINUTES : from
                              const top = `${(lane / lanes) * 100}%`
                              const height = `${100 / lanes}%`
                              return (
                                <div key={b.id}>
                                  {b.with_buffer && (
                                    <div
                                      className="wp-buffer"
                                      style={{
                                        left: pct(from),
                                        width: `calc(${pct(bufferEnd)} - ${pct(from)})`,
                                        top,
                                        height,
                                      }}
                                    >
                                      {b.cabin ?? ''}
                                    </div>
                                  )}
                                  <div
                                    className="wp-bar"
                                    title={`${barText(b)} ${fromMin(toMin(b.start_time))}–${fromMin(to)}`}
                                    style={{
                                      left: pct(bufferEnd),
                                      width: `calc(${pct(to)} - ${pct(bufferEnd)})`,
                                      top,
                                      height,
                                      background: color,
                                      color: textOn(color),
                                    }}
                                  >
                                    {!b.with_buffer && b.cabin ? (
                                      <span className="wp-cabin">{b.cabin}</span>
                                    ) : null}
                                    {barText(b)}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        )
                      }),
                    )}
                  </div>
                  <div className="wp-col">
                    <div className="wp-head" style={{ height: `${HEAD_MM}mm` }}>
                      Spiele auf anderen Plätzen
                    </div>
                    {side(otherPlaceGames(date, allEvents, allBookings))}
                  </div>
                  <div className="wp-col wp-col-bus">
                    <div className="wp-head" style={{ height: `${HEAD_MM}mm` }}>
                      Reservierung Bus
                    </div>
                    {side(busItems(date))}
                  </div>
                  <div className="wp-col">
                    <div className="wp-head" style={{ height: `${HEAD_MM}mm` }}>
                      Sonstiges
                    </div>
                    {side(otherItems(date))}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

const PRINT_CSS = `
@page { size: A4 portrait; margin: 7mm; }
.wp-root { padding: 12px; }
.wp-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 12px; }
.wp-scroll { overflow-x: auto; }
.wp-sheet { width: 196mm; margin: 0 auto; background: #fff; color: #0f172a;
  font-family: Arial, Helvetica, sans-serif; font-size: 6.5pt; line-height: 1.15;
  -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.wp-title { height: 5mm; font-size: 9pt; }
.wp-day { display: flex; border: 0.3mm solid #0f172a; border-bottom: none; overflow: hidden; }
.wp-day:last-child { border-bottom: 0.3mm solid #0f172a; }
.wp-dayname, .wp-venue { display: flex; align-items: center; justify-content: center;
  writing-mode: vertical-rl; transform: rotate(180deg); font-weight: 700; }
.wp-dayname { width: 5mm; border-left: 0.3mm solid #0f172a; font-size: 7.5pt; }
.wp-venues { width: 4.5mm; display: flex; flex-direction: column; }
.wp-venue { border-right: 0.2mm solid #94a3b8; border-top: 0.2mm solid #94a3b8; font-size: 6.5pt; }
.wp-fields { width: 17mm; display: flex; flex-direction: column; border-right: 0.3mm solid #0f172a; }
.wp-field { display: flex; align-items: center; padding-left: 1mm; border-top: 0.2mm solid #94a3b8;
  font-weight: 700; font-size: 5.5pt; line-height: 1; overflow: hidden; }
.wp-head { display: flex; align-items: center; justify-content: center; text-align: center;
  font-weight: 700; font-size: 5.5pt; line-height: 1; border-bottom: 0.2mm solid #94a3b8; overflow: hidden; }
.wp-grid { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; }
.wp-times { position: relative; z-index: 1; background: #fff; justify-content: flex-start; font-style: italic; }
.wp-times span { position: absolute; transform: translateX(-50%); font-size: 6pt; }
.wp-row { position: relative; z-index: 1; border-top: 0.2mm solid #94a3b8; }
.wp-vline { position: absolute; top: 0; bottom: 0; border-left: 0.15mm solid #cbd5e1; z-index: 0; }
.wp-vline-half { border-left: 0.25mm solid #64748b; }
.wp-bar, .wp-buffer { position: absolute; display: flex; align-items: center; justify-content: center;
  overflow: hidden; text-align: center; line-height: 1; font-weight: 700; font-size: 6pt; border: 0.15mm solid #fff;
  box-sizing: border-box; }
.wp-buffer { background: #d1d5db; color: #0f172a; }
.wp-cabin { background: #d1d5db; color: #0f172a; padding: 0 0.6mm; margin-right: 0.8mm; }
.wp-col { width: 26mm; display: flex; flex-direction: column; border-left: 0.3mm solid #0f172a; }
.wp-col-bus { width: 22mm; }
.wp-side { flex: 1; overflow: hidden; display: flex; flex-direction: column; gap: 0.3mm; padding: 0.3mm; }
.wp-item { padding: 0.3mm 0.5mm; text-align: center; font-weight: 700; font-size: 5.8pt;
  border-radius: 0.5mm; background: #f1f5f9; }
@media print {
  .wp-toolbar { display: none; }
  .wp-root { padding: 0; }
  .wp-scroll { overflow: visible; }
  .wp-sheet { margin: 0; }
}
`
