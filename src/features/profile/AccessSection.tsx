import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { supabase } from '../../lib/supabase'
import { useManageUser } from '../admin/api'
import { validateNewPassword } from '../auth/passwordRules'

/** Zugang: Admin ändert Benutzername/Passwort fremder Konten und löscht sie; jeder ändert sein eigenes Passwort. */
export function AccessSection({
  profileId,
  username,
  fullName,
  isSelf,
  isAdmin,
}: {
  profileId: string
  username: string | null
  fullName: string
  isSelf: boolean
  isAdmin: boolean
}) {
  return (
    <Card className="mb-4">
      <h2 className="mb-2 font-semibold">Zugang</h2>
      <p className="mb-3 text-sm text-slate-600">
        {username ? (
          <>
            Benutzername: <span className="font-semibold text-slate-900">{username}</span>
          </>
        ) : (
          'Anmeldung mit E-Mail-Adresse.'
        )}
      </p>
      {isSelf ? (
        <OwnPassword />
      ) : (
        isAdmin && <AdminAccess profileId={profileId} username={username} fullName={fullName} />
      )}
    </Card>
  )
}

function OwnPassword() {
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="space-y-3"
      aria-label="Eigenes Passwort ändern"
      onSubmit={async (e) => {
        e.preventDefault()
        const problem = validateNewPassword(password, repeat)
        if (problem) return setMsg({ ok: false, text: problem })
        setBusy(true)
        const { error } = await supabase.auth.updateUser({ password })
        setBusy(false)
        if (error) return setMsg({ ok: false, text: 'Passwort konnte nicht geändert werden.' })
        setPassword('')
        setRepeat('')
        setMsg({ ok: true, text: 'Passwort geändert.' })
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Neues Passwort">
          <input
            type="password"
            autoComplete="new-password"
            className={inputClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Field label="Neues Passwort wiederholen">
          <input
            type="password"
            autoComplete="new-password"
            className={inputClass}
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
          />
        </Field>
      </div>
      {msg && (
        <p role="status" className={`text-sm ${msg.ok ? 'text-green-700' : 'text-red-700'}`}>
          {msg.text}
        </p>
      )}
      <Button type="submit" variant="secondary" disabled={busy || !password}>
        Passwort ändern
      </Button>
    </form>
  )
}

function AdminAccess({
  profileId,
  username,
  fullName,
}: {
  profileId: string
  username: string | null
  fullName: string
}) {
  const manage = useManageUser()
  const navigate = useNavigate()
  const [name, setName] = useState(username ?? '')
  const [password, setPassword] = useState('')
  const [done, setDone] = useState('')

  const run = (body: Parameters<typeof manage.mutate>[0], text: string) => {
    setDone('')
    manage.mutate(body, { onSuccess: () => setDone(text) })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <Field label={username ? 'Benutzername ändern' : 'Benutzername vergeben'}>
            <input
              className={inputClass}
              autoCapitalize="none"
              autoComplete="off"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
        </div>
        <Button
          variant="secondary"
          disabled={manage.isPending || !name.trim() || name.trim().toLowerCase() === username}
          onClick={() =>
            run(
              { action: 'update', user_id: profileId, username: name.trim().toLowerCase() },
              'Benutzername gespeichert. Die Anmeldung geht ab jetzt nur noch damit.',
            )
          }
        >
          Speichern
        </Button>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1">
          <Field label="Neues Passwort setzen (mind. 10 Zeichen)">
            <input
              className={inputClass}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
        </div>
        <Button
          variant="secondary"
          disabled={manage.isPending || password.length < 10}
          onClick={() =>
            run(
              { action: 'update', user_id: profileId, password },
              'Neues Passwort gesetzt. Gib es persönlich weiter.',
            )
          }
        >
          Passwort setzen
        </Button>
      </div>
      <ErrorText>{manage.error?.message}</ErrorText>
      {done && (
        <p role="status" className="text-sm text-green-700">
          {done}
        </p>
      )}
      <Button
        variant="danger"
        disabled={manage.isPending}
        onClick={() => {
          if (
            !window.confirm(
              `Benutzer „${fullName || username || 'ohne Namen'}“ endgültig löschen? Das Konto, die Trainerdaten und die Mannschaftszuordnung werden entfernt. Eingetragene Präsenzen und Termine bleiben.`,
            )
          )
            return
          manage.mutate(
            { action: 'delete', user_id: profileId },
            { onSuccess: () => navigate('/admin/trainer', { replace: true }) },
          )
        }}
      >
        Benutzer löschen
      </Button>
    </div>
  )
}
