import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabase'
import { AuthContext, type AuthContextValue, type AuthState, type Profile } from './AuthContext'

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) {
    console.warn('Profil konnte nicht geladen werden', error.message)
    return null
  }
  return data
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [state, setState] = useState<AuthState>({ status: 'loading', session: null, profile: null })

  const applySession = useCallback(
    async (session: Session | null) => {
      if (!session) {
        // Daten des vorherigen Nutzers verwerfen (geteilte Geräte).
        queryClient.clear()
        setState({ status: 'signedOut', session: null, profile: null })
        return
      }
      const profile = await fetchProfile(session.user.id)
      setState({ status: 'signedIn', session, profile })
    },
    [queryClient],
  )

  useEffect(() => {
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) void applySession(data.session)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || event === 'INITIAL_SESSION') return
      // Supabase-Aufrufe nicht direkt im Callback abwarten (Deadlock-Gefahr), daher entkoppeln.
      setTimeout(() => void applySession(session), 0)
    })
    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [applySession])

  const value = useMemo<AuthContextValue>(
    () => ({
      state,
      isAdmin: state.status === 'signedIn' && state.profile?.role === 'admin',
      signOut: async () => {
        await supabase.auth.signOut()
      },
      reloadProfile: async () => {
        if (state.status === 'signedIn') await applySession(state.session)
      },
    }),
    [state, applySession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
