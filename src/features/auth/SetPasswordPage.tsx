import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '../../lib/supabase'
import { AuthCard, inputClass, primaryButtonClass } from './AuthCard'
import { MIN_PASSWORD_LENGTH, validateNewPassword } from './passwordRules'
import { useAuth } from './useAuth'

/** Ziel des Einladungs- und Zurücksetzen-Links: Supabase meldet den Nutzer über den Link an. */
export function SetPasswordPage() {
  const { state } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (state.status === 'loading') {
    return <AuthCard title="Passwort setzen">Wird geladen …</AuthCard>
  }
  if (state.status === 'signedOut') {
    return (
      <AuthCard title="Passwort setzen">
        <p className="mb-4">Der Link ist ungültig oder abgelaufen.</p>
        <Link to="/passwort-vergessen" className="text-primary underline">
          Neuen Link anfordern
        </Link>
      </AuthCard>
    )
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const problem = validateNewPassword(password, repeat)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (err) {
      setError('Das Passwort konnte nicht gespeichert werden. Bitte versuche es erneut.')
      return
    }
    navigate('/', { replace: true })
  }

  return (
    <AuthCard title="Passwort setzen">
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Neues Passwort (mind. {MIN_PASSWORD_LENGTH} Zeichen)
          </span>
          <input
            type="password"
            autoComplete="new-password"
            required
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Passwort wiederholen</span>
          <input
            type="password"
            autoComplete="new-password"
            required
            className={inputClass}
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          Passwort speichern
        </button>
      </form>
    </AuthCard>
  )
}
