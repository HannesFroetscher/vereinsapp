export interface SupabaseEnv {
  url: string
  anonKey: string
}

/** Liest die Supabase-Konfiguration und wirft einen verständlichen Fehler, wenn etwas fehlt. */
export function readSupabaseEnv(env: Record<string, string | undefined>): SupabaseEnv {
  const url = env.VITE_SUPABASE_URL?.trim()
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim()
  const missing = [!url && 'VITE_SUPABASE_URL', !anonKey && 'VITE_SUPABASE_ANON_KEY'].filter(
    Boolean,
  )
  if (missing.length > 0) {
    throw new Error(
      `Supabase-Konfiguration fehlt: ${missing.join(', ')}. ` +
        'Lege eine Datei .env.local nach dem Muster von .env.example an.',
    )
  }
  return { url: url!, anonKey: anonKey! }
}
