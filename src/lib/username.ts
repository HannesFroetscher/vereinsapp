/**
 * Konten mit Benutzername haben intern die E-Mail `<benutzername>@benutzer.invalid`
 * (reservierte Domain, nie zustellbar). Muss zu supabase/functions/manage-user/validate.ts passen.
 */
export const USERNAME_EMAIL_DOMAIN = 'benutzer.invalid'

/** Eingabe im Anmeldefeld: E-Mail bleibt E-Mail, sonst wird der Benutzername umgesetzt. */
export function loginEmail(input: string): string {
  const v = input.trim().toLowerCase()
  return v.includes('@') ? v : `${v}@${USERNAME_EMAIL_DOMAIN}`
}

/** Bei internen Adressen nichts anzeigen (Benutzername steht im Profil). */
export const isUsernameEmail = (email: string | null | undefined) =>
  !!email && email.endsWith(`@${USERNAME_EMAIL_DOMAIN}`)
