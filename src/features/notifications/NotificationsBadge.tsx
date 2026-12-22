import { useUnreadNotifications } from './api'

/** Blauer Zähler ungelesener Mitteilungen am Menüpunkt „Start“. */
export function NotificationsBadge() {
  const n = useUnreadNotifications().data?.length ?? 0
  if (n === 0) return null
  return (
    <span
      className="inline-flex min-w-5 justify-center rounded-full bg-sky-600 px-1 text-[11px] leading-5 font-bold text-white"
      aria-label={`${n} neue Mitteilungen`}
    >
      {n}
    </span>
  )
}
