import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ErrorText } from '../../components/ui/form'
import { formatDate, toZoned } from '../../lib/zonedTime'
import { useMarkRead, useUnreadNotifications } from './api'

const ICON: Record<string, string> = {
  field_request_confirmed: '✅',
  field_request_rejected: '❌',
}

/**
 * Startseite: ungelesene Mitteilungen (z. B. „Feldwunsch bestätigt/abgelehnt“). „OK“ markiert
 * als gelesen; die Karte verschwindet, wenn alles gelesen ist.
 */
export function NotificationsCard() {
  const list = useUnreadNotifications().data ?? []
  const mark = useMarkRead()
  if (list.length === 0) return null
  return (
    <Card className="mb-5 ring-2 ring-sky-300" aria-label="Mitteilungen">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="flex-1 font-semibold">Mitteilungen ({list.length})</h2>
        {list.length > 1 && (
          <Button
            variant="ghost"
            disabled={mark.isPending}
            onClick={() => mark.mutate(list.map((n) => n.id))}
          >
            Alle gelesen
          </Button>
        )}
      </div>
      <ErrorText>{mark.error?.message}</ErrorText>
      <ul className="divide-y divide-slate-100">
        {list.map((n) => (
          <li key={n.id} className="flex items-center gap-3 py-2">
            <span aria-hidden="true" className="text-xl">
              {ICON[n.kind] ?? 'ℹ️'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{n.title}</p>
              <p className="text-sm text-slate-600">
                {n.link ? (
                  <Link to={n.link} className="hover:text-primary hover:underline">
                    {n.body}
                  </Link>
                ) : (
                  n.body
                )}
              </p>
              <p className="text-xs text-slate-400">
                {formatDate(n.created_at)}, {toZoned(n.created_at).time}
              </p>
            </div>
            <Button
              variant="secondary"
              disabled={mark.isPending}
              aria-label={`${n.title} gelesen`}
              onClick={() => mark.mutate([n.id])}
            >
              OK
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  )
}
