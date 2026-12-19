import { eventColor, eventLabel, eventShort, type EventType } from './eventLabels'

export function EventBadge({ type }: { type: EventType }) {
  return (
    <span
      title={eventLabel[type]}
      className={`inline-flex min-w-10 justify-center rounded-md px-1.5 py-0.5 text-xs font-bold ${eventColor[type]}`}
    >
      {eventShort[type]}
    </span>
  )
}
