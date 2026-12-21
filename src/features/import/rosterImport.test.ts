import { parseRosterSheet, planRoster, teamKey } from './rosterImport'

describe('parseRosterSheet', () => {
  it('liest A Nachname, B Vorname, C Mannschaft, D Geburtsdatum, E Stammverein und überspringt die Kopfzeile', () => {
    const r = parseRosterSheet([
      ['Name', 'Vorname', 'Mannschaft', 'Geburtsdatum'],
      ['Ahorn', 'Lukas', 'U11', new Date(Date.UTC(2016, 2, 1))],
      [' Birke ', 'Felix', 'U 13', '05.06.2014', ' SV Gast '],
      [null, null, null, null],
      ['Eiche', 'Jonas', '', 'kaputt'],
    ])
    expect(r.rows).toEqual([
      {
        lastName: 'Ahorn',
        firstName: 'Lukas',
        teamName: 'U11',
        birthDate: '2016-03-01',
        homeClub: 'St. Martin Moos',
        homeClubGiven: false,
      },
      {
        lastName: 'Birke',
        firstName: 'Felix',
        teamName: 'U 13',
        birthDate: '2014-06-05',
        homeClub: 'SV Gast',
        homeClubGiven: true,
      },
      {
        lastName: 'Eiche',
        firstName: 'Jonas',
        teamName: '',
        birthDate: null,
        homeClub: 'St. Martin Moos',
        homeClubGiven: false,
      },
    ])
    expect(r.warnings).toHaveLength(2)
  })
  it('ohne Kopfzeile wird die erste Zeile als Spieler gelesen', () => {
    const r = parseRosterSheet([['Ahorn', 'Lukas', 'U11', null]])
    expect(r.rows).toHaveLength(1)
  })
})

describe('teamKey', () => {
  it('ignoriert Groß-/Kleinschreibung, Leerzeichen und Punkte', () => {
    expect(teamKey(' u 11 ')).toBe(teamKey('U11'))
    expect(teamKey('Erste M')).toBe(teamKey('Erste M.'))
  })
})

describe('planRoster', () => {
  const teams = [
    { id: 't11', name: 'U11' },
    { id: 't13', name: 'U13' },
  ]
  const row = (lastName: string, firstName: string, teamName: string) => ({
    lastName,
    firstName,
    teamName,
    birthDate: null,
    homeClub: 'St. Martin Moos',
    homeClubGiven: false,
  })
  it('ordnet Mannschaften zu, erkennt vorhandene Spieler, doppelte Zeilen und fehlende Mannschaften', () => {
    const plan = planRoster(
      [
        row('Ahorn', 'Lukas', 'u11'),
        row('Birke', 'Felix', 'U13'),
        row('birke', 'felix', 'U13'),
        row('Neu', 'Nina', 'U15'),
        row('Ohne', 'Team', ''),
        row('Weg', 'Gelassen', 'U11'),
      ],
      [true, true, true, true, true, false],
      teams,
      [
        {
          id: 'p1',
          team_id: 't11',
          first_name: 'Lukas',
          last_name: 'Ahorn',
          birth_date: null,
          home_club: 'St. Martin Moos',
        },
      ],
    )
    expect(plan.items.map((i) => i.status)).toEqual([
      'existing',
      'new',
      'duplicate',
      'missingTeam',
      'noTeam',
      'skipped',
    ])
    expect(plan.items[0].playerId).toBe('p1')
    expect(plan.items[1].teamId).toBe('t13')
    expect(plan.missingTeams).toEqual(['U15'])
  })
  it('gleicher Name in anderer Mannschaft gilt als neu', () => {
    const plan = planRoster([row('Ahorn', 'Lukas', 'U13')], [true], teams, [
      {
        id: 'p1',
        team_id: 't11',
        first_name: 'Lukas',
        last_name: 'Ahorn',
        birth_date: null,
        home_club: 'St. Martin Moos',
      },
    ])
    expect(plan.items[0].status).toBe('new')
  })
})
