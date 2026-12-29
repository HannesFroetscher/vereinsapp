import { useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { TimeInput } from '../../components/ui/TimeInput'
import { addDays, toUtcIso, toZoned, todayZoned } from '../../lib/zonedTime'
import { BusFields } from '../buses/BusFields'
import { busChoiceError, type BusChoice } from '../buses/trips'
import { FieldPicker } from '../fields/FieldPicker'
import { useVenues } from '../fields/api'
import { partnerField, SLOT_MINUTES, type FieldNeed } from '../fields/grid'
import { EXTRA_PLACES, PLACE_PREFIX } from '../../config/club'
import type { EventRow, EventValues, Scope } from './api'
import {
  bookingKind,
  busPossible,
  EVENT_TYPES,
  eventLabel,
  isGame,
  type EventType,
} from './eventLabels'

export interface EventFormResult {
  values: EventValues
  scope: Scope
  startTime: string
  endTime: string
  /** Nur bei neuen Terminen mit `allowBus`: gleich einen Bus buchen */
  bus?: { busIds: string[]; departAt: string; returnAt: string; note: string | null }
  /** Nur bei neuen Terminen mit `allowField`: gewünschter Platz (wird gleich gebucht) */
  fieldId?: string
  /** Platzauswahl wie gewählt ('' = kein Platz, `ort:<Name>`, Platz-ID), wenn angezeigt */
  fieldChoice?: string
  /** Ganzes Feld gewählt: die andere Platzhälfte zu `fieldId` */
  partnerFieldId?: string
  /** Neue Spiele bzw. Bearbeiten mit `currentVeo`: Veo-Kamera reserviert (false = freigeben) */
  veo?: boolean
}

interface Props {
  event?: EventRow
  busy: boolean
  error?: string
  onSave: (r: EventFormResult) => void
  onCancel: () => void
  /** Beim Anlegen: Busbuchung für Auswärtsspiele, Mannschaftstage und Sonstiges anbieten */
  allowBus?: boolean
  /** Beim Anlegen: gewünschten Platz eintragen (nicht bei Auswärtsspielen) */
  allowField?: boolean
  /** Vorschlag für das Datum eines neuen Termins */
  defaultDate?: string
  /** Beim Bearbeiten: bisheriger Platz (Buchung des Termins) – Platzwahl wird angezeigt */
  currentField?: { fieldId: string; isRequest: boolean; whole: boolean } | null
  /** Feldbedarf der Mannschaft bei Spielen: „ganz“ wählt bei Platzhälften das ganze Feld vor */
  fieldNeed?: FieldNeed
  /** Beim Bearbeiten: ist die Veo-Kamera für diesen Termin reserviert? – Häkchen wird angezeigt */
  currentVeo?: boolean
  /** Beim Bearbeiten: anderes Spiel, das die Kamera zu dieser Zeit hat (z. B. „U13 am 05.01. 15:00“) */
  veoConflict?: string | null
}

/** Einzeltermin anlegen oder bearbeiten; bei Serienterminen mit Auswahl des Umfangs. */
export function EventForm({
  event,
  busy,
  error,
  onSave,
  onCancel,
  allowBus,
  allowField,
  defaultDate,
  currentField,
  fieldNeed,
  currentVeo,
  veoConflict,
}: Props) {
  const start = event
    ? toZoned(event.starts_at)
    : { date: defaultDate ?? todayZoned(), time: '17:00' }
  const end = event?.ends_at ? toZoned(event.ends_at).time : event ? '' : '18:30'
  const [type, setType] = useState<EventType>(event?.type ?? 'training')
  const [date, setDate] = useState(start.date)
  const [startTime, setStartTime] = useState(start.time)
  const [endTime, setEndTime] = useState(end)
  const [location, setLocation] = useState(event?.location ?? '')
  const [opponent, setOpponent] = useState(event?.opponent ?? '')
  const [home, setHome] = useState<'' | 'heim' | 'auswaerts'>(
    event?.is_home == null ? '' : event.is_home ? 'heim' : 'auswaerts',
  )
  const [note, setNote] = useState(event?.note ?? '')
  const [scope, setScope] = useState<Scope>('single')
  const isSeries = !!event?.series_id
  const timeError = endTime && endTime <= startTime ? 'Das Ende muss nach dem Beginn liegen.' : ''
  const [bus, setBus] = useState<BusChoice | null>(null)
  const [veo, setVeo] = useState(!!currentVeo)
  const showVeo = (!event || currentVeo !== undefined) && isGame(type)
  const game = isGame(type)
  const showBus = !!allowBus && busPossible(type, game && home ? home === 'heim' : null)
  const busError = showBus && bus ? busChoiceError(bus) : ''
  const [fieldId, setFieldId] = useState(() => {
    if (currentField) return currentField.fieldId
    const loc = event?.location?.trim() ?? ''
    return (EXTRA_PLACES as readonly string[]).includes(loc) ? `${PLACE_PREFIX}${loc}` : ''
  })
  const showField = (!!allowField || currentField !== undefined) && !(game && home === 'auswaerts')
  const venues = useVenues()
  const placeOptions = [
    ...(venues.data ?? []).flatMap((v) => v.fields.map((f) => `${v.name} · ${f.name}`)),
    ...EXTRA_PLACES,
  ]
  const extraPlace =
    showField && fieldId.startsWith(PLACE_PREFIX) ? fieldId.slice(PLACE_PREFIX.length) : ''

  // Ganzes Feld: für Spiele auf einer Platzhälfte (und wenn der Termin es schon hat). Ohne eigene
  // Wahl: bisheriger Stand, bei neuem Platz oder neuem Spiel der Feldbedarf der Mannschaft
  const [wholeChoice, setWholeChoice] = useState<boolean | null>(null)
  const partner =
    showField && fieldId && !extraPlace && (game || currentField?.whole)
      ? partnerField(
          fieldId,
          (venues.data ?? []).flatMap((v) => v.fields),
        )
      : null
  const keepsHalf = !!currentField && !currentField.whole && !!event && isGame(event.type)
  const whole =
    !!partner &&
    (wholeChoice ?? (!!currentField?.whole || (game && fieldNeed === 'ganz' && !keepsHalf)))

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (timeError || busError) return
    onSave({
      fieldId: showField && fieldId && !extraPlace ? fieldId : undefined,
      fieldChoice: showField ? fieldId : undefined,
      partnerFieldId: whole ? partner.id : undefined,
      veo: showVeo ? veo : currentVeo ? false : undefined,
      bus:
        showBus && bus
          ? {
              busIds: bus.busIds,
              departAt: toUtcIso(date, bus.depart),
              returnAt: toUtcIso(bus.returnNextDay ? addDays(date, 1) : date, bus.back),
              note: bus.note.trim() || null,
            }
          : undefined,
      scope,
      startTime,
      endTime,
      values: {
        type,
        starts_at: toUtcIso(date, startTime),
        ends_at: endTime ? toUtcIso(date, endTime) : null,
        location: extraPlace || location.trim() || null,
        opponent: game ? opponent.trim() || null : null,
        is_home: game && home ? home === 'heim' : null,
        note: note.trim() || null,
      },
    })
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      {isSeries && (
        <fieldset className="rounded-lg bg-slate-50 p-3">
          <legend className="sr-only">Umfang</legend>
          <p className="mb-2 text-sm font-medium">Dieser Termin gehört zu einer Serie.</p>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="radio"
              name="scope"
              checked={scope === 'single'}
              onChange={() => setScope('single')}
            />
            Nur diesen Termin ändern
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="radio"
              name="scope"
              checked={scope === 'following'}
              onChange={() => setScope('following')}
            />
            Diesen und alle folgenden ändern
          </label>
        </fieldset>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Terminart">
          <select
            className={inputClass}
            value={type}
            onChange={(e) => setType(e.target.value as EventType)}
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {eventLabel[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={scope === 'following' ? 'Datum (bleibt je Termin gleich)' : 'Datum'}>
          <input
            type="date"
            required
            disabled={scope === 'following'}
            className={inputClass}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label="Beginn">
          <TimeInput
            label="Beginn"
            stepMinutes={SLOT_MINUTES}
            required
            value={startTime}
            onChange={setStartTime}
          />
        </Field>
        <Field label="Ende (optional)">
          <TimeInput
            label="Ende"
            stepMinutes={SLOT_MINUTES}
            value={endTime}
            onChange={setEndTime}
          />
        </Field>
        <Field label="Ort (optional)">
          <input
            className={inputClass}
            value={location}
            list="event-place-options"
            onChange={(e) => setLocation(e.target.value)}
          />
          <datalist id="event-place-options">
            {placeOptions.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </Field>
        {isGame(type) && (
          <>
            <Field label="Gegner">
              <input
                className={inputClass}
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
              />
            </Field>
            <Field label="Heim / Auswärts">
              <select
                className={inputClass}
                value={home}
                onChange={(e) => setHome(e.target.value as '' | 'heim' | 'auswaerts')}
              >
                <option value="">–</option>
                <option value="heim">Heim</option>
                <option value="auswaerts">Auswärts</option>
              </select>
            </Field>
          </>
        )}
      </div>
      <Field label="Notiz (optional)">
        <textarea
          className={inputClass}
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>
      {showField && (
        <FieldPicker
          date={date}
          startTime={startTime}
          endTime={endTime}
          value={fieldId}
          onChange={setFieldId}
          kind={bookingKind(type)}
          whole={
            partner
              ? {
                  checked: whole,
                  needsWhole: game && fieldNeed === 'ganz',
                  onChange: setWholeChoice,
                }
              : undefined
          }
          eventId={event?.id}
          current={currentField ?? undefined}
        />
      )}
      {showVeo && (
        <div className="rounded-lg bg-slate-50 px-3">
          <label className="flex min-h-11 items-center gap-2">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={veo}
              onChange={(e) => setVeo(e.target.checked)}
            />
            🎥 Veo-Kamera reservieren
          </label>
          {veo && !currentVeo && veoConflict && (
            <p className="pb-2 text-sm text-amber-800">
              Zu dieser Zeit schon vergeben ({veoConflict}). Verschieb den Termin oder gib die
              Kamera dort frei.
            </p>
          )}
        </div>
      )}
      {showBus && <BusFields date={date} startTime={startTime} value={bus} onChange={setBus} />}
      <ErrorText>{timeError || busError || error}</ErrorText>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy || !!timeError || !!busError}>
          Speichern
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Abbrechen
        </Button>
      </div>
    </form>
  )
}
