// Edge Function: Benutzer verwalten (nur für Admins), ohne E-Mail-Einladung.
// POST { action: 'create', username, password, full_name, role?, team_ids? } -> { user_id }
// POST { action: 'update', user_id, username?, password? } -> { ok }
// POST { action: 'delete', user_id } -> { ok }
// Die Service-Role bleibt hier auf dem Server; das Frontend sieht sie nie.
import { usernameEmail, validateManage } from './validate.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'Nur POST erlaubt.' })

  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return json(401, { error: 'Nicht angemeldet.' })

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const asCaller = {
    apikey: anonKey,
    Authorization: authHeader,
    'Content-Type': 'application/json',
  }
  const asService = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  }

  // 1. Aufrufer prüfen: angemeldet und Admin (mit seinem eigenen Token).
  const userRes = await fetch(`${url}/auth/v1/user`, { headers: asCaller })
  if (!userRes.ok) return json(401, { error: 'Nicht angemeldet.' })
  const caller = (await userRes.json()) as { id?: string }
  const adminRes = await fetch(`${url}/rest/v1/rpc/is_admin`, {
    method: 'POST',
    headers: asCaller,
    body: '{}',
  })
  if (!adminRes.ok || (await adminRes.json()) !== true)
    return json(403, { error: 'Nur Admins dürfen Benutzer verwalten.' })

  // 2. Eingaben prüfen.
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'Ungültige Anfrage.' })
  }
  const parsed = validateManage(body)
  if (!parsed.ok) return json(400, { error: parsed.error })
  const input = parsed.value

  const taken = async (status: number, text: string) =>
    status === 422 || text.toLowerCase().includes('already')

  if (input.action === 'create') {
    const res = await fetch(`${url}/auth/v1/admin/users`, {
      method: 'POST',
      headers: asService,
      body: JSON.stringify({
        email: usernameEmail(input.username),
        password: input.password,
        email_confirm: true,
        user_metadata: { full_name: input.full_name, username: input.username },
      }),
    })
    if (!res.ok) {
      const text = await res.text()
      return (await taken(res.status, text))
        ? json(409, { error: 'Diesen Benutzernamen gibt es schon.' })
        : json(500, { error: 'Konto konnte nicht angelegt werden.' })
    }
    const userId = ((await res.json()) as { id?: string }).id
    if (!userId) return json(500, { error: 'Konto konnte nicht angelegt werden.' })
    const roleRes = await fetch(`${url}/rest/v1/profiles?id=eq.${userId}`, {
      method: 'PATCH',
      headers: asService,
      body: JSON.stringify({
        role: input.role,
        full_name: input.full_name,
        username: input.username,
      }),
    })
    if (!roleRes.ok) return json(500, { error: 'Konto angelegt, aber Profil unvollständig.' })
    if (input.team_ids.length > 0) {
      const teamRes = await fetch(`${url}/rest/v1/team_trainers`, {
        method: 'POST',
        headers: { ...asService, Prefer: 'resolution=ignore-duplicates' },
        body: JSON.stringify(input.team_ids.map((team_id) => ({ team_id, profile_id: userId }))),
      })
      if (!teamRes.ok)
        return json(500, { error: 'Konto angelegt, aber Mannschaften nicht zugeordnet.' })
    }
    return json(200, { user_id: userId })
  }

  if (input.action === 'delete') {
    if (input.user_id === caller.id)
      return json(400, { error: 'Das eigene Konto kann nicht gelöscht werden.' })
    const res = await fetch(`${url}/auth/v1/admin/users/${input.user_id}`, {
      method: 'DELETE',
      headers: asService,
    })
    if (!res.ok) return json(res.status === 404 ? 404 : 500, { error: 'Löschen fehlgeschlagen.' })
    return json(200, { ok: true })
  }

  // update: Benutzername (= interne E-Mail) und/oder Passwort
  const patch: Record<string, unknown> = {}
  if (input.username) {
    patch.email = usernameEmail(input.username)
    patch.email_confirm = true
  }
  if (input.password) patch.password = input.password
  const res = await fetch(`${url}/auth/v1/admin/users/${input.user_id}`, {
    method: 'PUT',
    headers: asService,
    body: JSON.stringify(patch),
  })
  if (!res.ok) {
    const text = await res.text()
    return (await taken(res.status, text)) && input.username
      ? json(409, { error: 'Diesen Benutzernamen gibt es schon.' })
      : json(500, { error: 'Ändern fehlgeschlagen.' })
  }
  if (input.username) {
    const pRes = await fetch(`${url}/rest/v1/profiles?id=eq.${input.user_id}`, {
      method: 'PATCH',
      headers: asService,
      body: JSON.stringify({ username: input.username }),
    })
    if (!pRes.ok) return json(500, { error: 'Benutzername im Profil nicht gespeichert.' })
  }
  return json(200, { ok: true })
})
