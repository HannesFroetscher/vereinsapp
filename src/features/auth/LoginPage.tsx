import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { supabase } from '../../lib/supabase'
import { AuthCard, inputClass, primaryButtonClass } from './AuthCard'
import { safeRedirectTarget } from './passwordRules'
import { useAuth } from './useAuth'

export function LoginPage() {
  const { state } = useAuth()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const target = safeRedirectTarget(params.get('weiter'))

  if (state.status === 'signedIn') return <Navigate to={target} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (err) setError('E-Mail oder Passwort falsch.')
  }

  return (
    <AuthCard title="Anmelden">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">E-Mail</span>
          <input
            type="email"
            autoComplete="email"
            required
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Passwort</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy ? 'Anmelden …' : 'Anmelden'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm">
        <Link to="/passwort-vergessen" className="text-primary underline">
          Passwort vergessen?
        </Link>
      </p>
    </AuthCard>
  )
}
