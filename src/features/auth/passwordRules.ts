export const MIN_PASSWORD_LENGTH = 10

/** Liefert eine Fehlermeldung oder null, wenn das Passwort gültig ist. */
export function validateNewPassword(password: string, repeat: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.`
  }
  if (password !== repeat) return 'Die beiden Passwörter stimmen nicht überein.'
  return null
}

/** Nur relative Pfade innerhalb der App zulassen (keine offenen Weiterleitungen). */
export function safeRedirectTarget(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/'
  return value
}
