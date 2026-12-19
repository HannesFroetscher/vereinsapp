import { countPresent, missingPlayers, toggleStatus } from './toggleStatus'

describe('toggleStatus', () => {
  it('setzt einen neuen Status', () => {
    expect(toggleStatus(null, 'anwesend')).toBe('anwesend')
    expect(toggleStatus('anwesend', 'entschuldigt')).toBe('entschuldigt')
  })
  it('entfernt den Status beim erneuten Tippen', () => {
    expect(toggleStatus('anwesend', 'anwesend')).toBeNull()
  })
})

describe('Zähler und „Alle anwesend"', () => {
  const people = [
    { id: 'a', squad_role: 'spieler' as const },
    { id: 'b', squad_role: 'spieler' as const },
    { id: 'c', squad_role: 'spieler' as const },
    { id: 'x', squad_role: 'co_trainer' as const },
  ]
  const marks = { a: 'anwesend' as const, b: 'entschuldigt' as const, x: 'anwesend' as const }
  it('zählt nur Spieler', () => {
    expect(countPresent(people, marks)).toEqual({ present: 1, total: 3 })
  })
  it('„Alle anwesend" betrifft nur Spieler ohne Eintrag', () => {
    expect(missingPlayers(people, marks)).toEqual(['c'])
  })
})
