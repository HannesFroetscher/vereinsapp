/** Vereinsangaben an einer Stelle (Name, Logo). Farben stehen in src/index.css (@theme). */
export const club = {
  name: 'AFC St. Martin Moos',
  shortName: 'AFC St. Martin Moos',
  appTitle: 'Trainer-App',
  logo: '/logo.png',
} as const

/** Standard-Stammverein für Spieler (vorbelegt im Import, Vorschlag im Formular). */
export const DEFAULT_HOME_CLUB = 'St. Martin Moos'
