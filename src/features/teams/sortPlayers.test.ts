import type { Player } from './api'
import { captainConflict, groupSquad, sortPlayers } from './sortPlayers'

const p = (
  id: string,
  last: string,
  active = true,
  cap: 'C' | 'VC' | null = null,
  role: Player['squad_role'] = 'spieler',
): Player => ({
  id,
  team_id: 't',
  first_name: 'X',
  last_name: last,
  birth_date: null,
  home_club: 'St. Martin Moos',
  captain_role: cap,
  is_active: active,
  squad_role: role,
  created_at: '',
})

describe('sortPlayers', () => {
  it('sortiert nach Nachname, inaktive ans Ende', () => {
    const r = sortPlayers([p('1', 'Zeller'), p('2', 'Ahorn', false), p('3', 'Bauer')])
    expect(r.map((x) => x.id)).toEqual(['3', '1', '2'])
  })
})

describe('captainConflict', () => {
  const list = [p('1', 'A', true, 'C'), p('2', 'B')]
  it('meldet zweiten Kapitän', () => {
    expect(captainConflict(list, 'C', '2')?.id).toBe('1')
  })
  it('erlaubt den bestehenden Kapitän selbst', () => {
    expect(captainConflict(list, 'C', '1')).toBeNull()
  })
  it('kein Konflikt ohne Rolle oder bei freier Rolle', () => {
    expect(captainConflict(list, null)).toBeNull()
    expect(captainConflict(list, 'VC')).toBeNull()
  })
})

describe('groupSquad', () => {
  it('trennt Spieler von Co-Trainern und Betreuern (Co-Trainer zuerst)', () => {
    const r = groupSquad([
      p('b', 'Zorn', true, null, 'betreuer'),
      p('s2', 'Zeller'),
      p('c', 'Mayr', true, null, 'co_trainer'),
      p('s1', 'Ahorn'),
    ])
    expect(r.players.map((x) => x.id)).toEqual(['s1', 's2'])
    expect(r.staff.map((x) => x.id)).toEqual(['c', 'b'])
  })
})
