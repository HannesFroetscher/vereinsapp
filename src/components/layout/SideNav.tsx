import { NavLink } from 'react-router'
import { club } from '../../config/club'
import type { ReactNode } from 'react'
import { navItems } from './navItems'

/** Seitliche Navigation ab 768 px Breite. */
export function SideNav({
  badges,
}: {
  /** Zähler je Menüpunkt (z. B. offene Feldanfragen bei „/felder“) */
  badges?: Record<string, ReactNode>
} = {}) {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex"
    >
      <div className="mb-6 flex items-center gap-3 px-2">
        <img src={club.logo} alt="" className="h-12 w-auto" />
        <div className="leading-tight">
          <p className="font-bold text-primary">{club.shortName}</p>
          <p className="text-xs text-slate-500">{club.appTitle}</p>
        </div>
      </div>
      <ul className="space-y-1">
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 ${
                  isActive
                    ? 'bg-primary/10 font-semibold text-primary'
                    : 'text-slate-700 hover:bg-slate-100'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
              {badges?.[item.to] && <span className="ml-auto">{badges[item.to]}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
