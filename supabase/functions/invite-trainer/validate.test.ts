import { validateInvite } from './validate'

const team = '30000000-0000-0000-0000-000000000011'

describe('validateInvite', () => {
  it('akzeptiert gültige Daten und bereinigt sie', () => {
    const r = validateInvite({
      email: ' Max@Verein.IT ',
      full_name: ' Max Muster ',
      team_ids: [team, team],
    })
    expect(r).toEqual({
      ok: true,
      value: { email: 'max@verein.it', full_name: 'Max Muster', team_ids: [team], role: 'trainer' },
    })
  })
  it('meldet fehlende E-Mail', () => {
    expect(validateInvite({ email: '', full_name: 'A' })).toEqual({
      ok: false,
      error: 'E-Mail fehlt.',
    })
  })
  it('meldet ungültige E-Mail', () => {
    expect(validateInvite({ email: 'kein-at', full_name: 'A' })).toEqual({
      ok: false,
      error: 'E-Mail ist ungültig.',
    })
  })
  it('meldet zu langen Namen', () => {
    const r = validateInvite({ email: 'a@b.it', full_name: 'x'.repeat(101) })
    expect(r.ok).toBe(false)
  })
  it('lehnt ungültige Mannschafts-IDs und Rollen ab', () => {
    expect(validateInvite({ email: 'a@b.it', full_name: 'A', team_ids: ['x'] }).ok).toBe(false)
    expect(validateInvite({ email: 'a@b.it', full_name: 'A', role: 'superuser' }).ok).toBe(false)
  })
  it('lehnt Nicht-Objekte ab', () => {
    expect(validateInvite(null).ok).toBe(false)
  })
})
