import type { AppRole } from './api'

/** Rollen in Auswahl-Reihenfolge. Co-Trainer und Betreuer haben die gleichen Rechte wie Trainer. */
export const roleLabel: Record<AppRole, string> = {
  trainer: 'Trainer',
  co_trainer: 'Co-Trainer',
  betreuer: 'Betreuer',
  admin: 'Admin',
}
export const ROLES = Object.keys(roleLabel) as AppRole[]
