import { useAuth } from '../features/auth/useAuth'

/** Vorläufige Startseite (wird in AP-1.8 ersetzt). */
export function HomePlaceholder() {
  const { state, signOut, isAdmin } = useAuth()
  const name = state.status === 'signedIn' ? state.profile?.full_name : ''
  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-2xl font-bold">Hallo {name}</h1>
      {isAdmin && <p className="text-sm text-slate-600">Du bist Admin.</p>}
      <button className="mt-4 underline" onClick={() => void signOut()}>
        Abmelden
      </button>
    </main>
  )
}
