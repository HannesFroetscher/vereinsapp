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
}

const two = (n: number) => String(n).padStart(2, '0')
const HOURS = Array.from({ length: 24 }, (_, i) => two(i))
const MINUTES = Array.from({ length: 12 }, (_, i) => two(i * 5))

/**
 * Uhrzeit-Feld. Auf Touch-Geräten zwei Auswahllisten statt der eingebauten Uhr: Deren Knöpfe zum
 * Bestätigen sind auf manchen Android-Handys nicht zu sehen, und die App kann sie nicht gestalten.
 */
export function TimeInput({ label, value, onChange, required }: Props) {
  const [touch] = useState(() => window.matchMedia?.('(pointer: coarse)').matches ?? false)

  if (!touch)
    return (
      <input
        type="time"
        required={required}
        className={inputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    )

  const [hour = '', minute = ''] = value.split(':')
  // Schon gespeicherte Zeiten wie 10:32 bleiben erhalten
  const minutes = !minute || MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort()
  const selectClass = `${inputClass} min-w-0 flex-1 px-1.5!`

  return (
    <span className="flex items-center gap-1">
      <select
        aria-label={`${label}: Stunde`}
        required={required}
        className={selectClass}
        value={hour}
        onChange={(e) => onChange(e.target.value && `${e.target.value}:${minute || '00'}`)}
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
