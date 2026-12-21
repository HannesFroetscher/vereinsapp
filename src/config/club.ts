/** Vereinsangaben an einer Stelle (Name, Logo). Farben stehen in src/index.css (@theme). */
export const club = {
  name: 'AFC St. Martin Moos',
  shortName: 'AFC St. Martin Moos',
  appTitle: 'Trainer-App',
  logo: '/logo.png',
} as const

/** Standard-Stammverein für Spieler (vorbelegt im Import, Vorschlag im Formular). */
export const DEFAULT_HOME_CLUB = 'St. Martin Moos'

/**
 * Plätze außerhalb des Feldplans: im Termin als Ort wählbar und auf Start/Kalender
 * angezeigt, erscheinen aber nicht in der Feldeinteilung.
 */
export const EXTRA_PLACES = ['St. Leonhard'] as const

/** Wert im Platz-Auswahlfeld für einen Ort ohne Feldplan-Buchung. */
export const PLACE_PREFIX = 'ort:'
