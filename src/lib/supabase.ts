import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { readSupabaseEnv } from './env'

const { url, anonKey } = readSupabaseEnv(import.meta.env)

/** Der einzige Supabase-Client der App (nur öffentlicher Key, Rechte per RLS in der DB). */
export const supabase = createClient<Database>(url, anonKey)
