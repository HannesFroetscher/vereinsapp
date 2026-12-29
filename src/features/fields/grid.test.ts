import {
  bookingGroup,
  groupBookings,
  partnerField,
  bookingsForEvent,
  defaultFieldNeed,
  fieldAsRequest,
  fieldNeedWarning,
  fromMin,
  gridRange,
  layoutField,
  occupied,
  toMin,
  trainerMaxEnd,
  type Booking,
  type FieldInfo,
} from './grid'

const b = (p: Partial<Booking>): Booking => ({
  id: p.id ?? 'b',
  field_id: p.field_id ?? 'f1',
  date: p.date ?? '2026-12-21',
  start_time: p.start_time ?? '17:00:00',
  end_time: p.end_time ?? '18:30:00',
  team_id: p.team_id === undefined ? 't1' : p.team_id,
  kind: p.kind ?? 'training',
  cabin: p.cabin ?? null,
  cabin_guest: null,
  with_buffer: p.with_buffer ?? true,
  note: null,
  event_id: p.event_id ?? null,
  is_request: p.is_request ?? false,
})
describe('Zeit', () => {
  it('rechnet HH:MM(:SS) in Minuten und zurück', () => {
    expect(toMin('17:15:00')).toBe(1035)
    expect(fromMin(1035)).toBe('17:15')
  })
  it('Puffer belegt 15 Minuten vorher', () => {
    expect(occupied(b({}))).toEqual([1005, 1110])
    expect(occupied(b({ with_buffer: false }))).toEqual([1020, 1110])
  })
})

describe('gridRange', () => {
  it('täglich 9–21 Uhr', () => {
    expect(gridRange('2026-12-21', [])).toEqual([540, 1260])
    expect(gridRange('2026-12-19', [])).toEqual([540, 1260])
  })
  it('erweitert auf frühere und spätere Buchungen (volle Stunde)', () => {
    expect(
      gridRange('2026-12-21', [b({ start_time: '08:30', end_time: '21:30', with_buffer: true })]),
    ).toEqual([480, 1320])
  })
})

describe('layoutField', () => {
  it('nicht überlappend: eine Spur', () => {
    const l = layoutField([
      b({ id: 'a', start_time: '15:15', end_time: '16:45' }),
      b({ id: 'c', start_time: '17:00', end_time: '18:30' }),
    ])
    expect(l.map((x) => [x.booking.id, x.lane, x.lanes])).toEqual([
      ['a', 0, 1],
      ['c', 0, 1],
    ])
  })
  it('geteilt: zwei Spuren', () => {
    const l = layoutField([
      b({ id: 'a', start_time: '17:00', end_time: '18:30' }),
      b({ id: 'c', start_time: '18:00', end_time: '19:00' }),
      b({ id: 'd', start_time: '20:00', end_time: '21:00' }),
    ])
    expect(l.map((x) => [x.booking.id, x.lane, x.lanes])).toEqual([
      ['a', 0, 2],
      ['c', 1, 2],
      ['d', 0, 1],
    ])
  })
  it('drei Mannschaften: drei Spuren für die ganze Gruppe', () => {
    const l = layoutField([
      b({ id: 'a', start_time: '17:00', end_time: '19:00' }),
      b({ id: 'c', start_time: '17:00', end_time: '18:00' }),
      b({ id: 'd', start_time: '17:30', end_time: '19:00' }),
      b({ id: 'e', start_time: '18:30', end_time: '19:30' }),
      b({ id: 'f', start_time: '20:00', end_time: '21:00' }),
    ])
    expect(l.map((x) => [x.booking.id, x.lane, x.lanes])).toEqual([
      ['c', 0, 3],
      ['a', 1, 3],
      ['d', 2, 3],
      ['e', 0, 3],
      ['f', 0, 1],
    ])
  })
})

describe('trainerMaxEnd', () => {
  const [ds, de] = [toMin('15:00'), toMin('21:00')]
  it('bis zum Ende des Rasters, wenn frei', () => {
    expect(trainerMaxEnd('f1', toMin('16:15'), [], ds, de)).toBe(toMin('21:00'))
  })
  it('bis zur nächsten Buchung (inkl. deren Puffer)', () => {
    const bs = [b({ start_time: '18:30', end_time: '19:30' })]
    expect(trainerMaxEnd('f1', toMin('16:15'), bs, ds, de)).toBe(toMin('18:15'))
  })
  it('null, wenn das graue Kästchen vor Rasterbeginn läge oder belegt ist', () => {
    expect(trainerMaxEnd('f1', toMin('15:00'), [], ds, de)).toBeNull()
    const bs = [b({ start_time: '16:00', end_time: '17:00' })]
    expect(trainerMaxEnd('f1', toMin('16:30'), bs, ds, de)).toBeNull()
    expect(trainerMaxEnd('f2', toMin('16:30'), bs, ds, de)).toBe(toMin('21:00'))
  })
})

describe('Feldbedarf', () => {
  const fields: FieldInfo[] = [
    {
      id: 'n',
      name: 'Kunstrasen Nord',
      short_name: 'KR Nord',
      full_field_key: 'kr',
      venue_id: 'v',
    },
    { id: 's', name: 'Kunstrasen Süd', short_name: 'KR Süd', full_field_key: 'kr', venue_id: 'v' },
    { id: 'm', name: 'Naturrasen', short_name: 'Naturrasen', full_field_key: null, venue_id: 'v2' },
  ]
  it('Standard nach Mannschaftsname', () => {
    expect(defaultFieldNeed('U10')).toBe('halb')
    expect(defaultFieldNeed('U11')).toBe('halb')
    expect(defaultFieldNeed('U8')).toBe('halb')
    expect(defaultFieldNeed('Bambini')).toBe('halb')
    expect(defaultFieldNeed('U9/U10')).toBe('halb')
    expect(defaultFieldNeed('Junioren')).toBe('ganz')
    expect(defaultFieldNeed('U12')).toBe('ganz')
    expect(defaultFieldNeed('B-Jugend')).toBe('ganz')
    expect(defaultFieldNeed('Erste M.')).toBe('ganz')
  })
  it('Spiel einer ganz-Mannschaft auf einer Hälfte → Partnerhälfte nennen', () => {
    expect(fieldNeedWarning('ganz', 's', fields, [], 't1', 600, 720)).toEqual({
      partner: fields[0],
    })
  })
  it('keine Warnung, wenn Partnerhälfte schon gebucht, halb-Mannschaft oder ganzes Feld', () => {
    const partner = b({ field_id: 'n', start_time: '10:00', end_time: '12:00', kind: 'spiel' })
    expect(fieldNeedWarning('ganz', 's', fields, [partner], 't1', 600, 720)).toBeNull()
    expect(fieldNeedWarning('halb', 's', fields, [], 't1', 600, 720)).toBeNull()
    expect(fieldNeedWarning('ganz', 'm', fields, [], 't1', 600, 720)).toBeNull()
  })
})

describe('bookingsForEvent', () => {
  const ev = {
    id: 'e1',
    team_id: 't1',
    starts_at: '2026-12-21T16:15:00Z',
    ends_at: '2026-12-21T17:45:00Z',
  }
  it('über event_id oder gleiche Mannschaft, gleicher Tag, überlappende Zeit (Rom)', () => {
    const bs = [
      b({ id: 'x', start_time: '17:15', end_time: '18:45' }),
      b({ id: 'y', team_id: 't2', start_time: '17:15', end_time: '18:45' }),
      b({ id: 'z', start_time: '20:00', end_time: '21:00' }),
      b({ id: 'q', event_id: 'e1', start_time: '08:00', end_time: '09:00' }),
    ]
    expect(bookingsForEvent(ev, bs).map((x) => x.id)).toEqual(['q'])
    expect(bookingsForEvent(ev, bs.slice(0, 3)).map((x) => x.id)).toEqual(['x'])
  })
  it('ohne Ende: 90 Minuten', () => {
    expect(
      bookingsForEvent({ ...ev, ends_at: null }, [
        b({ id: 'x', start_time: '18:30', end_time: '19:00' }),
      ]),
    ).toHaveLength(1)
  })
})

describe('ganzes Feld', () => {
  const fields = [
    { id: 'n', full_field_key: 'kr' },
    { id: 's', full_field_key: 'kr' },
    { id: 'm', full_field_key: null },
    { id: 'm2', full_field_key: null },
  ]
  it('partnerField: andere Hälfte, sonst null', () => {
    expect(partnerField('n', fields)?.id).toBe('s')
    expect(partnerField('m', fields)).toBeNull()
    expect(partnerField('unbekannt', fields)).toBeNull()
  })
  it('groupBookings: beide Hälften eines Termins sind eine Gruppe', () => {
    const north = b({ id: '1', field_id: 'n', event_id: 'e1', is_request: true })
    const south = b({ id: '2', field_id: 's', event_id: 'e1', is_request: true })
    const other = b({ id: '3', field_id: 's', event_id: 'e2', is_request: true })
    const noEvent = [b({ id: '4' }), b({ id: '5' })]
    const groups = groupBookings([north, other, south, ...noEvent])
    expect(groups.map((g) => g.map((x) => x.id))).toEqual([['1', '2'], ['3'], ['4'], ['5']])
  })
  it('bookingGroup: fest und Wunsch gehören nicht zusammen', () => {
    const wish = b({ id: '1', field_id: 'n', event_id: 'e1', is_request: true })
    const firm = b({ id: '2', field_id: 's', event_id: 'e1' })
    expect(bookingGroup(wish, [wish, firm])).toEqual([wish])
  })
})

describe('fieldAsRequest', () => {
  it('Trainer: Training und Spiel fest in freigegebener Woche, sonst Wunsch', () => {
    expect(fieldAsRequest(false, true, 'training')).toBe(false)
    expect(fieldAsRequest(false, true, 'spiel')).toBe(false)
    expect(fieldAsRequest(false, true, 'sonstiges')).toBe(true)
    expect(fieldAsRequest(false, false, 'spiel')).toBe(true)
    expect(fieldAsRequest(true, false, 'sonstiges')).toBe(false)
  })
})
