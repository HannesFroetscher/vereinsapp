import { Outlet } from 'react-router'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

/** Rahmen aller angemeldeten Seiten: Navigation unten (Handy) bzw. links (PC). */
export function AppLayout() {
  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <Outlet />
      </div>
      <BottomNav />
    </div>
  )
}
