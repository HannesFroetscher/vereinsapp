import { describe, expect, it } from 'vitest'
import { busBusy, busChoiceError, defaultTripTimes } from './trips'

describe('defaultTripTimes', () => {
  it('Abfahrt 90 min vor Anstoß, Rückkehr 3 h danach', () => {
    expect(defaultTripTimes('2030-10-12T13:00:00.000Z')).toEqual({
      depart: '2030-10-12T11:30:00.000Z',
      back: '2030-10-12T16:00:00.000Z',
    })
  })
})

describe('busBusy', () => {
  const trips = [
    {
      id: 't1',
      bus_id: 'b1',
      depart_at: '2030-10-12T10:00:00Z',
      return_at: '2030-10-12T15:00:00Z',
    },
  ]
  it('erkennt Überschneidungen desselben Busses', () => {
    expect(busBusy('b1', '2030-10-12T14:00:00Z', '2030-10-12T18:00:00Z', trips)?.id).toBe('t1')
  })
  it('anschließende Fahrt und anderer Bus sind frei', () => {
    expect(busBusy('b1', '2030-10-12T15:00:00Z', '2030-10-12T18:00:00Z', trips)).toBeUndefined()
    expect(busBusy('b2', '2030-10-12T11:00:00Z', '2030-10-12T12:00:00Z', trips)).toBeUndefined()
  })
  it('die eigene Fahrt zählt beim Bearbeiten nicht', () => {
    expect(
      busBusy('b1', '2030-10-12T11:00:00Z', '2030-10-12T12:00:00Z', trips, 't1'),
    ).toBeUndefined()
  })
})

describe('busChoiceError', () => {
  const b = { busIds: ['b1'], depart: '08:00', back: '13:00', returnNextDay: false, note: '' }
  it('verlangt Bus und Rückkehr nach Abfahrt', () => {
    expect(busChoiceError(b)).toBe('')
    expect(busChoiceError({ ...b, busIds: [] })).toMatch(/Bus wählen/)
    expect(busChoiceError({ ...b, busIds: ['b1', 'b2'] })).toBe('')
    expect(busChoiceError({ ...b, back: '07:00' })).toMatch(/Rückkehr/)
    expect(busChoiceError({ ...b, back: '07:00', returnNextDay: true })).toBe('')
  })
})
