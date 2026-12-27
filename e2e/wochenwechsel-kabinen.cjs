// Feldplan: Woche vor/zurück startet oben beim Montag; Wochenplanung verteilt keine Kabinen
// automatisch (Trainings und Spiele), Kabinen nur von Hand. Voraussetzung: frische lokale DB.
const { chromium } = require('playwright')
let fails = 0
const ok = (n, c, extra = '') => {
  if (!c) fails++
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + n + (c ? '' : ' ' + extra))
}
;(async () => {
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('admin@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)

  // Feldplan: zum Freitag gescrollt, dann Woche weiter → oben, Montag
  await p.goto('http://localhost:5173/felder?datum=2027-01-08')
  await p.locator('#tag-2027-01-04').waitFor()
  await p.waitForTimeout(800)
  ok('Ausgangslage: weit unten (Freitag)', (await p.evaluate(() => window.scrollY)) > 500)
  await p.getByRole('button', { name: 'Vor' }).click()
  await p.locator('#tag-2027-01-11').waitFor()
  await p.waitForTimeout(800)
  ok('Woche vor: Ansicht ganz oben', (await p.evaluate(() => window.scrollY)) < 5)
  ok('… URL zeigt den Montag', p.url().includes('datum=2027-01-11'), p.url())
  await p.evaluate(() => window.scrollTo(0, 3000))
  await p.getByRole('button', { name: 'Zurück' }).click()
  await p.locator('#tag-2027-01-04').waitFor()
  await p.waitForTimeout(800)
  ok('Woche zurück: Ansicht ganz oben', (await p.evaluate(() => window.scrollY)) < 5)

  // Wochenplanung Trainings: Vorschläge ohne Kabine
  await p.setViewportSize({ width: 1280, height: 900 })
  await p.goto('http://localhost:5173/planung?woche=2027-01-04&tab=trainings')
  await p.getByRole('button', { name: 'Woche planen' }).click()
  await p.locator('tbody tr').first().waitFor()
  const cabins = await p
    .locator('tbody input[aria-label$="Kabine"]')
    .evaluateAll((els) => els.map((e) => e.value))
  ok(
    'Trainings: Vorschläge ohne Kabine',
    cabins.length > 0 && cabins.every((v) => v === ''),
    cabins.join(','),
  )
  await p.locator('tbody input[aria-label$="Kabine"]').first().fill('4')
  await p.getByRole('button', { name: /übernehmen/ }).click()
  await p.getByRole('status').waitFor()
  const { execSync } = require('child_process')
  const n = execSync(
    `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -Atc "select count(*) filter (where cabin = '4') || '/' || count(*) filter (where cabin is not null) from field_bookings where date between '2027-01-04' and '2027-01-10' and kind = 'training'"`,
  )
    .toString()
    .trim()
  ok('Nur die von Hand eingetragene Kabine gespeichert', n === '1/1', n)

  // Spiele: Kabinenfelder leer
  await p.goto('http://localhost:5173/planung?woche=2027-01-04&tab=spiele')
  await p.getByRole('button', { name: 'Spiel eintragen' }).click()
  const d = p.getByRole('dialog')
  await d.getByLabel('Mannschaft').selectOption({ index: 1 })
  await p.waitForTimeout(500)
  ok('Spiel: Kabine Heim leer', (await d.getByLabel('Kabine Heim').inputValue()) === '')
  ok('Spiel: Kabine Gäste leer', (await d.getByLabel('Kabine Gäste').inputValue()) === '')
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'alle OK')
})().catch((e) => {
  console.log('ABBRUCH', e.message.split('\n')[0])
  process.exit(1)
})
