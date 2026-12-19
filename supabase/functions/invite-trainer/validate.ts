// Reine Validierung ohne Deno- oder Netzwerkabhängigkeit (getestet mit Vitest).

export interface InviteInput {
  email: string
  full_name: string
  team_ids: string[]
  role: 'trainer' | 'admin'
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Prüft den Request-Body. Liefert entweder die bereinigten Daten oder eine Fehlermeldung. */
export function validateInvite(
  body: unknown,
): { ok: true; value: InviteInput } | { ok: false; error: string } {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'Ungültige Anfrage.' }
  const b = body as Record<string, unknown>
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : ''
  const fullName = typeof b.full_name === 'string' ? b.full_name.trim() : ''
  if (!email) return { ok: false, error: 'E-Mail fehlt.' }
  if (!EMAIL_RE.test(email) || email.length > 254)
    return { ok: false, error: 'E-Mail ist ungültig.' }
  if (!fullName) return { ok: false, error: 'Name fehlt.' }
  if (fullName.length > 100) return { ok: false, error: 'Name ist zu lang (max. 100 Zeichen).' }
  const teamIds = b.team_ids ?? []
  if (!Array.isArray(teamIds) || !teamIds.every((t) => typeof t === 'string' && UUID_RE.test(t))) {
    return { ok: false, error: 'Mannschaften sind ungültig.' }
  }
  const role = b.role ?? 'trainer'
  if (role !== 'trainer' && role !== 'admin') return { ok: false, error: 'Rolle ist ungültig.' }
  return {
    ok: true,
    value: { email, full_name: fullName, team_ids: [...new Set(teamIds as string[])], role },
  }
}
