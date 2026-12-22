import { NotificationsBadge } from '../../features/notifications/NotificationsBadge'
import { FieldRequestsBadge } from '../../features/fields/FieldRequestsBadge'
import { Link, Outlet } from 'react-router'
import { club } from '../../config/club'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

/** Rahmen aller angemeldeten Seiten: Navigation unten (Handy) bzw. links (PC). */
export function AppLayout() {
  return (
    <div className="flex min-h-dvh">
      <SideNav badges={{ '/': <NotificationsBadge />, '/felder': <FieldRequestsBadge /> }} />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <header className="flex items-center gap-2 border-b-4 border-accent bg-primary px-4 py-2 text-white md:hidden">
          <Link to="/" className="flex items-center gap-2">
            <img src={club.logo} alt="" className="h-9 w-auto rounded bg-white p-0.5" />
            <span className="font-semibold">{club.shortName}</span>
          </Link>
        </header>
        <Outlet />
      </div>
      <BottomNav badges={{ '/': <NotificationsBadge />, '/felder': <FieldRequestsBadge /> }} />
    </div>
  )
}
