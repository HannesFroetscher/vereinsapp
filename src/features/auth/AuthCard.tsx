import type { ReactNode } from 'react'
import { club } from '../../config/club'

/** Rahmen für Login- und Passwortseiten. */
export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <div className="mb-4 flex flex-col items-center text-center">
          <img src={club.logo} alt={`Wappen ${club.name}`} className="mb-2 h-24 w-auto" />
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{club.name}</p>
          <p className="text-xs text-slate-500">{club.appTitle}</p>
        </div>
        <h1 className="mb-6 text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </main>
  )
}

export const inputClass =
  'block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30'
export const primaryButtonClass =
  'inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-primary px-4 py-2.5 font-semibold text-white hover:bg-primary-dark disabled:opacity-60'
