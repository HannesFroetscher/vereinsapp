import { safeRedirectTarget, validateNewPassword } from './passwordRules'

describe('validateNewPassword', () => {
  it('lehnt zu kurze Passwörter ab', () => {
    expect(validateNewPassword('kurz', 'kurz')).toMatch(/mindestens 10/)
  })
  it('lehnt ungleiche Passwörter ab', () => {
    expect(validateNewPassword('langespasswort1', 'langespasswort2')).toMatch(/stimmen nicht/)
  })
  it('akzeptiert gültige Passwörter', () => {
    expect(validateNewPassword('langespasswort', 'langespasswort')).toBeNull()
  })
})

describe('safeRedirectTarget', () => {
  it('erlaubt interne Pfade', () => {
    expect(safeRedirectTarget('/anwesenheit?x=1')).toBe('/anwesenheit?x=1')
  })
  it('blockiert externe Ziele', () => {
    expect(safeRedirectTarget('https://boese.example')).toBe('/')
    expect(safeRedirectTarget('//boese.example')).toBe('/')
    expect(safeRedirectTarget(null)).toBe('/')
    expect(safeRedirectTarget('/\\boese.example')).toBe('/')
  })
})
