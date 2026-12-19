import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { supabase } from '../../lib/supabase'
import { AuthCard, inputClass, primaryButtonClass } from './AuthCard'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    // Ergebnis bewusst ignorieren: keine Auskunft, ob die E-Mail existiert.
    await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/passwort-setzen`,
    })
    setBusy(false)
    setSent(true)
  }

  return (
    <AuthCard title="Passwort vergessen">
      {sent ? (
        <p role="status">
          Falls ein Konto mit dieser E-Mail existiert, haben wir dir einen Link zum Zurücksetzen
          geschickt.
        </p>
      ) : (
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
          <button type="submit" disabled={busy} className={primaryButtonClass}>
            Link anfordern
          </button>
        </form>
      )}
      <p className="mt-4 text-center text-sm">
        <Link to="/login" className="text-primary underline">
          Zurück zur Anmeldung
        </Link>
      </p>
    </AuthCard>
  )
}
