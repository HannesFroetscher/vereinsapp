import { useAuth } from '../auth/useAuth'
import { todayZoned } from '../../lib/zonedTime'
import { useFieldRequests } from './api'

/** Roter Zähler offener Feldwünsche am Menüpunkt „Feldplan“ (nur für den Admin). */
export function FieldRequestsBadge() {
  const { isAdmin } = useAuth()
  if (!isAdmin) return null
  return <Count />
}

function Count() {
  const n = useFieldRequests(todayZoned()).data?.length ?? 0
  if (n === 0) return null
  return (
    <span
      className={`inline-flex min-w-5 justify-center rounded-full bg-red-600 px-1 text-[11px] leading-5 font-bold text-white`}
      aria-label={`${n} offene Feldanfragen`}
    >
      {n}
    </span>
  )
}
