import { usernameEmail, validateManage } from './validate'

const team = '30000000-0000-0000-0000-000000000011'
const user = 'a1900000-0000-0000-0000-000000000001'

describe('validateManage', () => {
  it('Anlegen: bereinigt Benutzername, Name und Mannschaften', () => {
    expect(
      validateManage({
        action: 'create',
        username: ' Max.Muster ',
        password: 'geheim12345',
        full_name: ' Max Muster ',
        team_ids: [team, team],
      }),
    ).toEqual({
      ok: true,
      value: {
        action: 'create',
        username: 'max.muster',
        password: 'geheim12345',
        full_name: 'Max Muster',
        role: 'trainer',
        team_ids: [team],
      },
    })
  })
  it('Anlegen: lehnt ungültigen Benutzernamen und kurzes Passwort ab', () => {
    expect(
      validateManage({
        action: 'create',
        username: 'a b',
        password: 'x'.repeat(10),
        full_name: 'A',
      }),
    ).toMatchObject({ ok: false })
    expect(
      validateManage({ action: 'create', username: 'abc', password: 'kurz', full_name: 'A' }),
    ).toEqual({ ok: false, error: 'Das Passwort muss mindestens 10 Zeichen lang sein.' })
  })
  it('Anlegen: nimmt Co-Trainer und Betreuer an, unbekannte Rollen nicht', () => {
    const base = { action: 'create', username: 'abc', password: 'geheim12345', full_name: 'A' }
    for (const role of ['trainer', 'co_trainer', 'betreuer', 'admin'])
      expect(validateManage({ ...base, role })).toMatchObject({ ok: true, value: { role } })
    for (const role of ['chef', 'toString', 1])
      expect(validateManage({ ...base, role })).toEqual({
        ok: false,
        error: 'Rolle ist ungültig.',
      })
  })
  it('Ändern: braucht gültige ID und mindestens eine Änderung', () => {
    expect(validateManage({ action: 'update', user_id: 'x', password: 'geheim12345' })).toEqual({
      ok: false,
      error: 'Benutzer ist ungültig.',
    })
    expect(validateManage({ action: 'update', user_id: user })).toEqual({
      ok: false,
      error: 'Nichts zu ändern.',
    })
    expect(validateManage({ action: 'update', user_id: user, password: 'geheim12345' })).toEqual({
      ok: true,
      value: { action: 'update', user_id: user, password: 'geheim12345' },
    })
  })
  it('Löschen und unbekannte Aktion', () => {
    expect(validateManage({ action: 'delete', user_id: user })).toEqual({
      ok: true,
      value: { action: 'delete', user_id: user },
    })
    expect(validateManage({ action: 'x' })).toEqual({ ok: false, error: 'Unbekannte Aktion.' })
  })
  it('interne E-Mail', () => {
    expect(usernameEmail('max')).toBe('max@benutzer.invalid')
  })
})
