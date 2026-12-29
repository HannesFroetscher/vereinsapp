import { useState } from 'react'
import { inputClass } from './form'

interface Props {
  /** Bezeichnung des Feldes, z. B. „Beginn“ (für Vorleseprogramme) */
  label: string
  /** „HH:MM“ oder '' */
  value: string
  onChange: (value: string) => void
  /** Pflichtfeld: „–“ (keine Uhrzeit) ist dann nicht wählbar */
  required?: boolean
  /** Erlaubte Minutenschritte, z. B. 15 wie im Feldplan. Ohne Angabe: Listen in 5ern, PC frei */
  stepMinutes?: number
}

const two = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, i) => two(i))

/**
 * Uhrzeit-Feld. Auf Touch-Geräten zwei Auswahllisten statt der eingebauten Uhr: Deren Knöpfe zum
 * Bestätigen sind auf manchen Android-Handys nicht zu sehen, und die App kann sie nicht gestalten.
 * Eine schon gespeicherte Zeit außerhalb der Schritte (z. B. 10:32) bleibt, bis man sie ändert.
 */
export function TimeInput({ label, value, onChange, required, stepMinutes }: Props) {
  const [touch] = useState(() => window.matchMedia?.('(pointer: coarse)').matches ?? false)

  const [initial] = useState(value)

  if (!touch)
    return (
      <input
        type="time"
        required={required}
        // min legt den Startpunkt der Schritte fest (sonst zählt der Browser ab dem aktuellen Wert)
        min={stepMinutes && '00:00'}
        step={stepMinutes && value !== initial ? stepMinutes * 60 : undefined}
        className={inputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    )

  const [hour = '', minute = ''] = value.split(':')
  const step = stepMinutes ?? 5
  const grid = Array.from({ length: 60 / step }, (_, i) => two(i * step))
  const minutes = !minute || grid.includes(minute) ? grid : [...grid, minute].sort()
  // Neue Stunde: Minuten außerhalb der Schritte auf den Schritt davor setzen
  const gridMinute = two(Math.floor(Number(minute) / step) * step)
  const selectClass = `${inputClass} min-w-0 flex-1 px-1.5!`

  return (
    <span className="flex items-center gap-1">
      <select
        aria-label={`${label}: Stunde`}
        required={required}
        className={selectClass}
        value={hour}
        onChange={(e) => onChange(e.target.value && `${e.target.value}:${gridMinute}`)}
      >
        {(!required || !hour) && <option value="">–</option>}
        {HOURS.map((h) => (
          <option key={h}>{h}</option>
        ))}
      </select>
      <span aria-hidden="true">:</span>
      <select
        aria-label={`${label}: Minute`}
        className={selectClass}
        value={minute}
        disabled={!hour}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
      >
        {!hour && <option value="">–</option>}
        {minutes.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </select>
    </span>
  )
}
