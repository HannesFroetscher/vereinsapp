import type { ReactNode } from 'react'

export interface NavItem {
  to: string
  label: string
  /** kürzere Beschriftung für die schmale Leiste am Handy */
  short?: string
  icon: ReactNode
}

const svg = (path: ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-6"
    aria-hidden="true"
  >
    {path}
  </svg>
)

/** Die Hauptbereiche der App, in dieser Reihenfolge in der Navigation. */
export const navItems: NavItem[] = [
  { to: '/', label: 'Start', icon: svg(<path d="M3 11l9-8 9 8M5 10v10h14V10" />) },
  {
    to: '/kalender',
    label: 'Kalender',
    icon: svg(
      <>
        <rect x="3" y="5" width="18" height="16" rx="1" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </>,
    ),
  },
  {
    to: '/anwesenheit',
    label: 'Anwesenheitslisten',
    short: 'Anwesen\u00adheit',
    icon: svg(
      <>
        <path d="M9 11l3 3 8-8" />
        <path d="M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11" />
      </>,
    ),
  },
  {
    to: '/felder',
    label: 'Feldeinteilung',
    short: 'Feld\u00adeinteilung',
    icon: svg(
      <>
        <rect x="3" y="5" width="18" height="14" rx="1" />
        <path d="M12 5v14" />
        <circle cx="12" cy="12" r="2.5" />
      </>,
    ),
  },
  {
    to: '/training',
    label: 'Training',
    icon: svg(
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7l4 3-1.5 5h-5L8 10z" />
      </>,
    ),
  },
  {
    to: '/mehr',
    label: 'Mehr',
    icon: svg(
      <>
        <circle cx="5" cy="12" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="19" cy="12" r="1" />
      </>,
    ),
  },
]
