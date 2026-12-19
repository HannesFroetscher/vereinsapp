// Edge Function: Trainer per E-Mail einladen (nur für Admins).
// POST { email, full_name, team_ids?, role? } -> { user_id } | { error }
// Bewusst ohne externe Abhängigkeiten: spricht die Supabase-APIs direkt per fetch an.
import { validateInvite } from './validate.ts'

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

  // 1. Aufrufer prüfen: angemeldet und Admin (serverseitig, mit seinem eigenen Token).
  const userRes = await fetch(`${url}/auth/v1/user`, { headers: asCaller })
  if (!userRes.ok) return json(401, { error: 'Nicht angemeldet.' })
  const adminRes = await fetch(`${url}/rest/v1/rpc/is_admin`, {
    method: 'POST',
    headers: asCaller,
    body: '{}',
  })
  if (!adminRes.ok || (await adminRes.json()) !== true) {
    return json(403, { error: 'Nur Admins dürfen Trainer einladen.' })
  }

  // 2. Eingaben prüfen.
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'Ungültige Anfrage.' })
  }
  const parsed = validateInvite(body)
  if (!parsed.ok) return json(400, { error: parsed.error })
  const input = parsed.value

  // 3. Einladen mit Service-Role (nur hier, nie im Frontend).
  const origin = req.headers.get('origin') ?? Deno.env.get('SITE_URL') ?? ''
  const redirect = origin ? `?redirect_to=${encodeURIComponent(`${origin}/passwort-setzen`)}` : ''
  const inviteRes = await fetch(`${url}/auth/v1/invite${redirect}`, {
    method: 'POST',
    headers: asService,
    body: JSON.stringify({ email: input.email, data: { full_name: input.full_name } }),
  })
  if (!inviteRes.ok) {
    const text = (await inviteRes.text()).toLowerCase()
    const exists = inviteRes.status === 422 || text.includes('already')
    return json(exists ? 409 : 500, {
      error: exists ? 'Für diese E-Mail gibt es bereits ein Konto.' : 'Einladung fehlgeschlagen.',
    })
  }
  const invited = (await inviteRes.json()) as { id?: string }
  const userId = invited.id
  if (!userId) return json(500, { error: 'Einladung fehlgeschlagen.' })

  // 4. Rolle und Mannschaften setzen (das Profil legt ein DB-Trigger an).
  const roleRes = await fetch(`${url}/rest/v1/profiles?id=eq.${userId}`, {
    method: 'PATCH',
    headers: asService,
    body: JSON.stringify({ role: input.role, full_name: input.full_name }),
  })
  if (!roleRes.ok) {
    return json(500, { error: 'Konto angelegt, aber Rolle konnte nicht gesetzt werden.' })
  }
  if (input.team_ids.length > 0) {
    const teamRes = await fetch(`${url}/rest/v1/team_trainers`, {
      method: 'POST',
      headers: { ...asService, Prefer: 'resolution=ignore-duplicates' },
      body: JSON.stringify(input.team_ids.map((team_id) => ({ team_id, profile_id: userId }))),
    })
    if (!teamRes.ok) {
      return json(500, {
        error: 'Konto angelegt, aber Mannschaften konnten nicht zugeordnet werden.',
      })
    }
  }
  return json(200, { user_id: userId })
})
