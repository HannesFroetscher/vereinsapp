import { describe, expect, it } from 'vitest'
import { dayParam, gameFieldOptions, isFirstTeam } from './games'

const f = (id: string, name: string, key: string | null, priority: number) => ({
  id,
  venue_id: 'v',
  name,
  surface: 'naturrasen' as const,
  priority,
  full_field_key: key,
})
const mortin = [
  f('nr-nord', 'Naturrasen Nord', 'rasen', 40),
  f('nr-sued', 'Naturrasen Süd', 'rasen', 30),
  f('kr-nord', 'Kunstrasen Nord', 'kr', 10),
  f('kr-sued', 'Kunstrasen Süd', 'kr', 20),
]

describe('gameFieldOptions', () => {
  it('ganzes Feld in Mortin: beide Hälften zusammen, nach Priorität', () => {
    expect(gameFieldOptions(mortin, 'ganz')).toEqual([
      { key: 'kr', label: 'Kunstrasen (ganzes Feld)', fieldIds: ['kr-nord', 'kr-sued'] },
      { key: 'rasen', label: 'Naturrasen (ganzes Feld)', fieldIds: ['nr-sued', 'nr-nord'] },
    ])
  })
  it('halbes Feld: jede Hälfte einzeln', () => {
    expect(gameFieldOptions(mortin, 'halb').map((o) => o.key)).toEqual([
      'kr-nord',
      'kr-sued',
      'nr-sued',
      'nr-nord',
    ])
  })
  it('Plätze ohne Feldschlüssel sind immer ganz', () => {
    expect(gameFieldOptions([f('moos', 'Naturrasen', null, 60)], 'ganz')).toEqual([
      { key: 'moos', label: 'Naturrasen', fieldIds: ['moos'] },
    ])
  })
})

describe('dayParam', () => {
  it('nimmt nur gültige Tage', () => {
    expect(dayParam('2030-09-05', 'x')).toBe('2030-09-05')
    expect(dayParam('abc', 'x')).toBe('x')
    expect(dayParam('2030-13-45', 'x')).toBe('x')
    expect(dayParam(null, 'x')).toBe('x')
  })
})

describe('isFirstTeam', () => {
  it('erkennt die Erste Mannschaft', () => {
    expect(isFirstTeam('Erste M.')).toBe(true)
    expect(isFirstTeam('1. Mannschaft')).toBe(true)
    expect(isFirstTeam('U13')).toBe(false)
  })
})
