// Reine Validierung ohne Deno- oder Netzwerkabhängigkeit (getestet mit Vitest).

/** Konten mit Benutzername bekommen intern diese E-Mail (reservierte Domain, nie zustellbar). */
export const USERNAME_EMAIL_DOMAIN = 'benutzer.invalid'
export const MIN_PASSWORD_LENGTH = 10
const USERNAME_RE = /^[a-z0-9._-]{3,30}$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const usernameEmail = (username: string) => `${username}@${USERNAME_EMAIL_DOMAIN}`

/** Rollen eines Profils. Co-Trainer und Betreuer haben die gleichen Rechte wie Trainer. */
export const ROLE_LABEL = {
  trainer: 'Trainer',
  co_trainer: 'Co-Trainer',
  betreuer: 'Betreuer',
  admin: 'Admin',
} as const
type Role = keyof typeof ROLE_LABEL
const isRole = (v: unknown): v is Role => typeof v === 'string' && Object.hasOwn(ROLE_LABEL, v)

export type ManageInput =
  | {
      action: 'create'
      username: string
      password: string
      full_name: string
      role: Role
      team_ids: string[]
    }
  | { action: 'update'; user_id: string; username?: string; password?: string }
  | { action: 'delete'; user_id: string }

type Result = { ok: true; value: ManageInput } | { ok: false; error: string }

function username(v: unknown): string | { error: string } {
  const u = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if (!u) return { error: 'Benutzername fehlt.' }
  if (!USERNAME_RE.test(u))
    return { error: 'Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich, Bindestrich.' }
  return u
}

function password(v: unknown): string | { error: string } {
  const p = typeof v === 'string' ? v : ''
  if (p.length < MIN_PASSWORD_LENGTH)
    return { error: `Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.` }
  if (p.length > 72) return { error: 'Das Passwort ist zu lang (max. 72 Zeichen).' }
  return p
}

/** Prüft den Request-Body. Liefert entweder die bereinigten Daten oder eine Fehlermeldung. */
export function validateManage(body: unknown): Result {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'Ungültige Anfrage.' }
  const b = body as Record<string, unknown>
  if (b.action === 'create') {
    const u = username(b.username)
    if (typeof u !== 'string') return { ok: false, ...u }
    const p = password(b.password)
    if (typeof p !== 'string') return { ok: false, ...p }
    const fullName = typeof b.full_name === 'string' ? b.full_name.trim() : ''
    if (!fullName) return { ok: false, error: 'Name fehlt.' }
    if (fullName.length > 100) return { ok: false, error: 'Name ist zu lang (max. 100 Zeichen).' }
    const teamIds = b.team_ids ?? []
    if (!Array.isArray(teamIds) || !teamIds.every((t) => typeof t === 'string' && UUID_RE.test(t)))
      return { ok: false, error: 'Mannschaften sind ungültig.' }
    const role = b.role ?? 'trainer'
    if (!isRole(role)) return { ok: false, error: 'Rolle ist ungültig.' }
    return {
      ok: true,
      value: {
        action: 'create',
        username: u,
        password: p,
        full_name: fullName,
        role,
        team_ids: [...new Set(teamIds as string[])],
      },
    }
  }
  if (b.action === 'update' || b.action === 'delete') {
    const id = typeof b.user_id === 'string' ? b.user_id : ''
    if (!UUID_RE.test(id)) return { ok: false, error: 'Benutzer ist ungültig.' }
    if (b.action === 'delete') return { ok: true, value: { action: 'delete', user_id: id } }
    const value: ManageInput = { action: 'update', user_id: id }
    if (b.username !== undefined) {
      const u = username(b.username)
      if (typeof u !== 'string') return { ok: false, ...u }
      value.username = u
    }
    if (b.password !== undefined) {
      const p = password(b.password)
      if (typeof p !== 'string') return { ok: false, ...p }
      value.password = p
    }
    if (!value.username && !value.password) return { ok: false, error: 'Nichts zu ändern.' }
    return { ok: true, value }
  }
  return { ok: false, error: 'Unbekannte Aktion.' }
}
