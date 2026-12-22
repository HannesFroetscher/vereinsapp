/** Vorschlag Abfahrt: 90 Minuten vor Anstoß; Rückkehr: 3 Stunden nach Anstoß. */
export const DEPART_BEFORE_MINUTES = 90
export const RETURN_AFTER_MINUTES = 180

const MIN = 60_000

export function defaultTripTimes(kickoffIso: string) {
  const k = new Date(kickoffIso).getTime()
  return {
    depart: new Date(k - DEPART_BEFORE_MINUTES * MIN).toISOString(),
    back: new Date(k + RETURN_AFTER_MINUTES * MIN).toISOString(),
  }
}

/** Ist der Bus im Zeitraum schon mit einer anderen Fahrt unterwegs? */
export function busBusy(
  busId: string,
  departIso: string,
  returnIso: string,
  trips: { id: string; bus_id: string; depart_at: string; return_at: string }[],
  ignoreId?: string,
) {
  const a = new Date(departIso).getTime()
  const b = new Date(returnIso).getTime()
  return trips.find(
    (t) =>
      t.bus_id === busId &&
      t.id !== ignoreId &&
      new Date(t.depart_at).getTime() < b &&
      new Date(t.return_at).getTime() > a,
  )
}

export interface BusChoice {
  /** ein oder mehrere Busse (gleiche Abfahrt/Rückkehr) */
  busIds: string[]
  depart: string
  back: string
  returnNextDay: boolean
  note: string
}

/** Prüft die Eingaben einer Busbuchung im Terminformular; leerer Text = in Ordnung. */
export function busChoiceError(b: BusChoice) {
  if (!b.busIds.length) return 'Bitte mindestens einen Bus wählen.'
  if (!b.returnNextDay && b.back <= b.depart) return 'Die Rückkehr muss nach der Abfahrt liegen.'
  return ''
}
