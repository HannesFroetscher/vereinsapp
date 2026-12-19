import { planImport } from './planImport'

const p = (lastName: string, firstName: string) => ({
  lastName,
  firstName,
  birthDate: null,
  captainRole: null,
})

describe('planImport', () => {
  it('legt vorhandene Spieler nicht doppelt an (Groß-/Kleinschreibung egal)', () => {
    const r = planImport(
      [p('Ahorn', 'Lukas'), p('Birke', 'Felix'), p('Eiche', 'Jonas')],
      [true, true, false],
      [{ id: 'x', first_name: 'lukas', last_name: 'AHORN' }],
    )
    expect(r.existingIds).toEqual({ 0: 'x' })
    expect(r.toCreate.map((c) => c.index)).toEqual([1])
  })
  it('doppelte Zeilen in der Datei werden nur einmal angelegt', () => {
    const r = planImport([p('Ahorn', 'Lukas'), p('Ahorn', 'Lukas')], [], [])
    expect(r.toCreate).toHaveLength(1)
  })
})
