import { NavLink } from 'react-router'
import type { ReactNode } from 'react'
import { navItems } from './navItems'

/** Navigation am unteren Rand für Handys (unter 768 px). */
export function BottomNav({
  badges,
}: {
  /** Zähler je Menüpunkt (z. B. offene Feldanfragen bei „/felder“) */
  badges?: Record<string, ReactNode>
} = {}) {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-6">
        {navItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${
                  isActive ? 'font-semibold text-primary' : 'text-slate-500'
                }`
              }
            >
              {item.icon}
              {badges?.[item.to] && (
                <span className="absolute top-1 right-2">{badges[item.to]}</span>
              )}
              <span className="max-w-full px-0.5 text-center leading-tight">{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
