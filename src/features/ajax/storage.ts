import type { AjaxConfig, AjaxRound, Score } from './schedule'

/** Stand des Ajax-Turniers im Browser (bleibt nach Neuladen erhalten, je Gerät). */
export interface AjaxState {
  config: AjaxConfig
  schedule: AjaxRound[] | null
  names: Record<number, string>
  results: Record<string, Score>
}

const KEY = 'vereinsapp.ajax-turnier.v1'

export const defaultState = (): AjaxState => ({
  config: { players: 12, fields: [3, 3], rounds: 6, minutes: 8, seed: 1 },
  schedule: null,
  names: {},
  results: {},
})

export function loadAjax(): AjaxState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultState()
    const s = JSON.parse(raw) as AjaxState
    if (!s?.config || !Array.isArray(s.config.fields)) return defaultState()
    return { ...defaultState(), ...s }
  } catch {
    return defaultState()
  }
}

export function saveAjax(s: AjaxState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // Speicher voll oder gesperrt: Turnier läuft trotzdem weiter, nur ohne Sichern
  }
}
