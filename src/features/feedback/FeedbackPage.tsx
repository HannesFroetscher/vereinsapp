import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorText, Field, inputClass } from '../../components/ui/form'
import { Page } from '../../components/ui/Page'
import { PageHeader } from '../../components/ui/PageHeader'
import { Spinner } from '../../components/ui/Spinner'
import { formatDateTime } from '../../lib/zonedTime'
import { useAuth } from '../auth/useAuth'
import {
  useDeleteFeedback,
  useFeedback,
  useSendFeedback,
  useSetFeedbackDone,
  type Feedback,
} from './api'

/**
 * „Feedback an den Verein“ (unter Mehr): Trainer schreiben an die Admins, auf Wunsch anonym,
 * und sehen ihr bisheriges Feedback. Admins sehen alle Rückmeldungen haken sie ab oder löschen sie.
 */
export function FeedbackPage() {
  const { state, isAdmin } = useAuth()
  const myId = state.status === 'signedIn' ? state.session.user.id : null
  const list = useFeedback()
  const send = useSendFeedback()
  const setDone = useSetFeedbackDone()
  const remove = useDeleteFeedback()
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [sent, setSent] = useState(false)
  const [showDone, setShowDone] = useState(false)

  const all = list.data ?? []
  const inbox = isAdmin ? all.filter((f) => showDone || !f.done) : []
  const mine = all.filter((f) => f.user_id === myId)

  const item = (f: Feedback, admin: boolean) => (
    <li
      key={f.id}
      className={`rounded-lg p-3 ring-1 ring-slate-200 ${f.done ? 'bg-slate-50' : 'bg-white'}`}
    >
      <p className="text-xs text-slate-500">
        {formatDateTime(f.created_at)}
        {admin && ` · ${f.user_id ? (f.author ?? 'Unbekannt') : 'anonym'}`}
        {f.done && ' · erledigt'}
      </p>
      <p className="mt-1 text-sm whitespace-pre-wrap">{f.message}</p>
      {admin && (
        <div className="mt-1 flex flex-wrap gap-1">
          <Button
            variant="ghost"
            className="min-h-9 text-sm"
            disabled={setDone.isPending}
            onClick={() => setDone.mutate({ id: f.id, done: !f.done })}
          >
            {f.done ? 'Wieder offen' : '✓ Erledigt'}
          </Button>
          <Button
            variant="ghost"
            className="min-h-9 text-sm text-red-700 hover:bg-red-50"
            disabled={remove.isPending}
            onClick={() => {
              if (window.confirm('Dieses Feedback endgültig löschen?')) remove.mutate(f.id)
            }}
          >
            🗑 Löschen
          </Button>
        </div>
      )}
    </li>
  )

  return (
    <Page>
      <Link to="/mehr" className="mb-2 inline-block text-sm text-primary underline">
        ← Mehr
      </Link>
      <PageHeader title="Feedback an den Verein" />

      {isAdmin && (
        <section className="mb-6" aria-label="Eingegangenes Feedback">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              Eingegangen ({all.filter((f) => !f.done).length} offen)
            </h2>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showDone}
                onChange={(e) => setShowDone(e.target.checked)}
              />
              Erledigte zeigen
            </label>
          </div>
          {list.isLoading && <Spinner />}
          <ErrorText>
            {list.error?.message || setDone.error?.message || remove.error?.message}
          </ErrorText>
          {!list.isLoading && inbox.length === 0 && <EmptyState>Kein offenes Feedback.</EmptyState>}
          <ul className="flex flex-col gap-2">{inbox.map((f) => item(f, true))}</ul>
        </section>
      )}

      <Card className="mb-6">
        <h2 className="mb-1 font-semibold">Feedback schreiben</h2>
        <p className="mb-3 text-sm text-slate-600">
          Lob, Kritik, Ideen oder Wünsche an den Verein. Es lesen nur die Admins.
        </p>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!message.trim()) return
            setSent(false)
            send.mutate(
              { message: message.trim(), userId: anonymous ? null : myId },
              {
                onSuccess: () => {
                  setMessage('')
                  setSent(true)
                },
              },
            )
          }}
        >
          <Field label="Deine Nachricht">
            <textarea
              className={inputClass}
              rows={5}
              maxLength={4000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
            />
            Anonym senden (ohne meinen Namen; erscheint dann nicht in meiner Liste)
          </label>
          <ErrorText>{send.error?.message}</ErrorText>
          {sent && (
            <p role="status" className="text-sm text-green-700">
              Danke! Dein Feedback ist angekommen.
            </p>
          )}
          <Button type="submit" disabled={send.isPending || !message.trim()}>
            {send.isPending ? 'Wird gesendet …' : 'Feedback senden'}
          </Button>
        </form>
      </Card>

      {mine.length > 0 && (
        <section aria-label="Mein Feedback">
          <h2 className="mb-2 font-semibold">Mein bisheriges Feedback</h2>
          <ul className="flex flex-col gap-2">{mine.map((f) => item(f, false))}</ul>
        </section>
      )}
    </Page>
  )
}
