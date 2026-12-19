import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'
import type { Database } from '../../lib/database.types'

export type Profile = Database['public']['Tables']['profiles']['Row']

export type AuthState =
  | { status: 'loading'; session: null; profile: null }
  | { status: 'signedOut'; session: null; profile: null }
  | { status: 'signedIn'; session: Session; profile: Profile | null }

export interface AuthContextValue {
  state: AuthState
  isAdmin: boolean
  signOut: () => Promise<void>
  reloadProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
