import { USERNAME_EMAIL_DOMAIN as fnDomain } from '../../supabase/functions/manage-user/validate'
import { isUsernameEmail, loginEmail, USERNAME_EMAIL_DOMAIN } from './username'

describe('loginEmail', () => {
  it('setzt Benutzernamen in die interne Adresse um', () => {
    expect(loginEmail(' Max.Muster ')).toBe('max.muster@benutzer.invalid')
  })
  it('lässt E-Mail-Adressen stehen', () => {
    expect(loginEmail('Trainer1@Example.test')).toBe('trainer1@example.test')
  })
  it('erkennt interne Adressen', () => {
    expect(isUsernameEmail('max@benutzer.invalid')).toBe(true)
    expect(isUsernameEmail('max@verein.it')).toBe(false)
  })
  it('gleiche Domain wie die Edge Function', () => {
    expect(USERNAME_EMAIL_DOMAIN).toBe(fnDomain)
  })
})
