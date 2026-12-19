import type { ReactNode } from 'react'

/** Einheitlicher Inhaltsbereich mit Rand und maximaler Breite. */
export function Page({ children }: { children: ReactNode }) {
  return <main className="mx-auto w-full max-w-5xl p-4 md:p-8">{children}</main>
}
