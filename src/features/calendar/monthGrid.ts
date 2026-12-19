import { addDays, weekdayOf } from '../../lib/zonedTime'

/** Wochen (Mo–So) eines Monats 'YYYY-MM' als Datumslisten 'YYYY-MM-DD'. */
export function monthGrid(month: string): string[][] {
  const first = `${month}-01`
  const start = addDays(first, 1 - weekdayOf(first))
  const [y, m] = month.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
  const end = addDays(last, 7 - weekdayOf(last))
  const weeks: string[][] = []
  for (let d = start; d <= end; d = addDays(d, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)))
  }
  return weeks
}

export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return d.toISOString().slice(0, 7)
}

const monthFmt = new Intl.DateTimeFormat('de-DE', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
export const monthTitle = (month: string) => monthFmt.format(new Date(`${month}-01T12:00:00Z`))
