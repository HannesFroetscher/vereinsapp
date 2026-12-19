import { canEditTeam } from './canEditTeam'

describe('canEditTeam', () => {
  it('erlaubt die eigene Mannschaft', () => {
    expect(canEditTeam('a', ['a'], false)).toBe(true)
  })
  it('verbietet fremde Mannschaften', () => {
    expect(canEditTeam('b', ['a'], false)).toBe(false)
  })
  it('erlaubt Admins alles', () => {
    expect(canEditTeam('b', [], true)).toBe(true)
  })
})
