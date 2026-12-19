import { readSupabaseEnv } from './env'

describe('readSupabaseEnv', () => {
  it('liefert URL und Key', () => {
    expect(
      readSupabaseEnv({ VITE_SUPABASE_URL: 'http://x', VITE_SUPABASE_ANON_KEY: 'k' }),
    ).toEqual({ url: 'http://x', anonKey: 'k' })
  })

  it('nennt fehlende Variablen', () => {
    expect(() => readSupabaseEnv({ VITE_SUPABASE_URL: 'http://x' })).toThrow(
      /VITE_SUPABASE_ANON_KEY/,
    )
    expect(() => readSupabaseEnv({})).toThrow(/VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY/)
  })
})
