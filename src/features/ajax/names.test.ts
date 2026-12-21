import { shortName, shortNames } from './names'

describe('Kurznamen', () => {
  it('Vorname und Anfangsbuchstabe', () => {
    expect(shortName('Max', 'mustermann')).toBe('Max M.')
  })
  it('gleiche Kurznamen bekommen den vollen Nachnamen', () => {
    expect(
      shortNames([
        { first_name: 'Lukas', last_name: 'Mair' },
        { first_name: 'Lukas', last_name: 'Moser' },
        { first_name: 'Jonas', last_name: 'Pichler' },
      ]),
    ).toEqual(['Lukas Mair', 'Lukas Moser', 'Jonas P.'])
  })
})
