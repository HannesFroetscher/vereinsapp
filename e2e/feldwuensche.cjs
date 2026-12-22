// Feldwünsche: Wunsch in nicht freigegebener Woche (Feldplan und Termin), Hinweis auf vorhandenen
// Wunsch, Buchung belegter Felder mit Hinweis, Feldanfragen des Admins mit Bestätigen/Ablehnen.
// Voraussetzung: frische lokale DB (npx supabase db reset), Woche 2026-12-28 freigegeben.
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const D = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
const q = (s) =>
  execSync(`psql ${D} -Atc "${s.replace(/"/g, '\\"')}"`)
    .toString()
    .trim()
let fails = 0
const ok = (n, c) => {
  if (!c) fails++
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + n)
}
const SHOT = process.env.SHOT_DIR
;(async () => {
  q("insert into field_open_weeks(week_start) values ('2026-12-28') on conflict do nothing")
  q("delete from field_open_weeks where week_start = '2027-01-04'")
  // feste Buchung U13 im offenen Zeitraum (Naturrasen Nord, Di 29.12. 17:00–18:30)
  q(
    "insert into field_bookings (field_id, date, start_time, end_time, team_id, kind) values ('51000000-0000-0000-0000-000000000001', '2026-12-29', '17:00', '18:30', '30000000-0000-0000-0000-000000000013', 'training')",
  )
  const b = await chromium.launch()
  const ctxFor = async (w = 390) => {
    const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage()
    p.setDefaultTimeout(8000)
    return p
  }
  const login = async (p, u) => {
    await p.goto('http://localhost:5173/login')
    await p.getByLabel(/Benutzername oder E-Mail/).fill(u)
    await p.getByLabel(/^Passwort/).fill('test1234')
    await p.getByRole('button', { name: /anmelden/i }).click()
    await p.waitForTimeout(2000)
  }
  const dlg = (p) => p.getByRole('dialog')
  const t1 = await ctxFor()
  await login(t1, 'trainer1@example.test')
  const t2 = await ctxFor()
  await login(t2, 'trainer2@example.test')
  const ad = await ctxFor(1280)
  await login(ad, 'admin@example.test')

  // 1. Trainer 1, Woche nicht freigegeben: Kästchen antippen → Wunsch
  await t1.goto('http://localhost:5173/felder?datum=2027-01-05')
  await t1.getByText('noch nicht freigegeben').first().waitFor()
  ok('Hinweis „noch nicht freigegeben“ im Feldplan', true)
  await t1.locator('#tag-2027-01-05').getByRole('button', { name: 'Naturrasen Nord 17:15' }).click()
  let d = dlg(t1)
  ok(
    'Dialog „Feldwunsch eintragen“',
    (await d.getByRole('heading').innerText()).includes('Feldwunsch'),
  )
  ok(
    'Meldung: Feldbuchung für diesen Zeitraum noch nicht freigegeben',
    await d.getByText('Die Feldbuchung für diesen Zeitraum ist noch nicht freigegeben').isVisible(),
  )
  await d.getByRole('button', { name: 'Als Wunsch eintragen' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Wunsch in der DB (is_request)',
    q(
      "select count(*) from field_bookings where date='2027-01-05' and is_request and team_id='30000000-0000-0000-0000-000000000011'",
    ) === '1',
  )
  ok(
    'Wunsch im Raster gestrichelt sichtbar',
    await t1
      .locator('#tag-2027-01-05')
      .getByRole('button', { name: /^Wunsch: U11/ })
      .isVisible(),
  )

  // 2. Trainer 2, gleicher Platz/Zeit → Hinweis auf vorhandenen Wunsch, trotzdem möglich
  await t2.goto('http://localhost:5173/felder?datum=2027-01-05')
  if (SHOT) {
    await t2
      .locator('#tag-2027-01-05')
      .getByRole('button', { name: /^Wunsch: U11/ })
      .scrollIntoViewIfNeeded()
    await t2.screenshot({ path: SHOT + '/feldwunsch-raster.png' })
  }
  await t2
    .locator('#tag-2027-01-05')
    .getByRole('button', { name: /^Wunsch: U11/ })
    .click()
  d = dlg(t2)
  ok(
    'Details zeigen „nur ein Wunsch“',
    await d.getByText('noch nicht vom Admin bestätigt').isVisible(),
  )
  await d.getByRole('button', { name: 'Hier auch Wunsch eintragen' }).click()
  d = dlg(t2)
  ok(
    'Hinweis „bereits ein Wunsch hinterlegt“',
    await d.getByText(/bereits ein Wunsch hinterlegt \(U11/).isVisible(),
  )
  await d.getByRole('button', { name: 'Als Wunsch eintragen' }).click()
  await t2.waitForTimeout(1500)
  ok(
    'Zweiter Wunsch gespeichert',
    q("select count(*) from field_bookings where date='2027-01-05' and is_request") === '2',
  )

  // 3. Trainer 1, offene Woche, belegtes Feld → Hinweis „belegt von U13 … absprechen“, Buchung möglich
  await t1.goto('http://localhost:5173/felder?datum=2026-12-29')
  await t1
    .locator('#tag-2026-12-29')
    .getByRole('button', { name: /^U13 17:00/ })
    .click()
  d = dlg(t1)
  await d.getByRole('button', { name: 'Hier trotzdem buchen' }).click()
  d = dlg(t1)
  const warn = await d.getByText(/schon von U13/).innerText()
  ok(
    'Hinweis nennt Mannschaft und Trainer, „absprechen“',
    /Trainer: .+/.test(warn) && /sprich dich mit diesem Trainer ab/.test(warn),
  )
  if (SHOT) await t1.screenshot({ path: SHOT + '/feldwunsch-belegt.png' })
  await d.getByRole('button', { name: 'Buchen' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Trainer bucht belegtes Feld (fest)',
    q(
      "select count(*) from field_bookings where date='2026-12-29' and field_id='51000000-0000-0000-0000-000000000001' and not is_request",
    ) === '2',
  )

  // 4. Trainer 1: neuer Termin mit Platz in nicht freigegebener Woche → Wunsch
  await t1.goto('http://localhost:5173/kalender')
  await t1.waitForTimeout(1200)
  await t1.getByRole('button', { name: '+ Termin' }).click()
  d = dlg(t1)
  await d.getByLabel('Datum').fill('2027-01-07')
  await d.getByLabel('Beginn').fill('17:00')
  await d.getByLabel('Ende (optional)').fill('18:30')
  await d.getByLabel('Platz (optional)').selectOption({ label: 'Kunstrasen' })
  ok(
    'Termin: Meldung „noch nicht freigegeben … Wunsch“',
    await d.getByText(/noch nicht freigegeben\. Der Platz wird als/).isVisible(),
  )
  await d.getByRole('button', { name: 'Speichern' }).click()
  await d.getByText('Der Termin wurde gespeichert.').waitFor()
  ok(
    'Termin gespeichert, Platz als Wunsch',
    q(
      "select count(*) from field_bookings where date='2027-01-07' and is_request and event_id is not null",
    ) === '1',
  )
  await d.getByRole('button', { name: 'Schließen', exact: true }).last().click()

  // 5. Admin: Feldanfragen auf Start (3), Zähler im Menü, Bestätigen mit einem Klick
  await ad.goto('http://localhost:5173/')
  const card = ad.getByLabel('Feldanfragen', { exact: true })
  await card.waitFor()
  ok('Start: Feldanfragen-Karte mit 3', (await card.locator('h2').innerText()).startsWith('3'))
  ok('Menü: Zähler am Feldplan', await ad.getByLabel('3 offene Feldanfragen').first().isVisible())
  ok(
    'Überschneidung der zwei Wünsche markiert',
    (await card.getByText('Überschneidung mit anderem Wunsch').count()) === 2,
  )
  if (SHOT) await ad.screenshot({ path: SHOT + '/feldanfragen-admin.png' })
  await card.getByRole('button', { name: 'Wunsch U11 bestätigen' }).first().click()
  await ad.waitForTimeout(1500)
  ok('Ein Wunsch bestätigt', q('select count(*) from field_bookings where is_request') === '2')
  ad.once('dialog', (x) => x.accept())
  await card.getByRole('button', { name: 'Ablehnen' }).first().click()
  await ad.waitForTimeout(1500)
  ok('Ein Wunsch abgelehnt', q('select count(*) from field_bookings where is_request') === '1')

  // 5b. Trainer bekommen eine Mitteilung auf Start (bestätigt bzw. abgelehnt)
  await t1.goto('http://localhost:5173/')
  const n1 = t1.getByLabel('Mitteilungen', { exact: true })
  await n1.waitFor()
  ok(
    'Trainer 1: Mitteilung „Feldwunsch bestätigt“',
    await n1.getByText('Feldwunsch bestätigt').isVisible(),
  )
  ok(
    'Menü: Zähler am Start',
    await t1
      .getByLabel(/neue Mitteilungen/)
      .last()
      .isVisible(),
  )
  if (SHOT) await t1.screenshot({ path: SHOT + '/mitteilung-trainer.png' })
  await t2.goto('http://localhost:5173/')
  const n2 = t2.getByLabel('Mitteilungen', { exact: true })
  await n2.waitFor()
  ok(
    'Trainer 2: Mitteilung „Feldwunsch abgelehnt“',
    await n2.getByText('Feldwunsch abgelehnt').isVisible(),
  )
  await n2.getByRole('button', { name: 'Feldwunsch abgelehnt gelesen' }).click()
  await t2.waitForTimeout(1200)
  ok(
    '„OK“ blendet die Mitteilung aus',
    (await t2.getByLabel('Mitteilungen', { exact: true }).count()) === 0,
  )

  // 6. Admin im Feldplan: Wunsch antippen → bestätigen
  await ad.goto('http://localhost:5173/felder?datum=2027-01-07')
  await ad
    .locator('#tag-2027-01-07')
    .getByRole('button', { name: /^Wunsch: U11/ })
    .click()
  await dlg(ad).getByRole('button', { name: '✓ Wunsch bestätigen' }).click()
  await ad.waitForTimeout(1500)
  ok('Bestätigt im Feldplan', q('select count(*) from field_bookings where is_request') === '0')
  ok(
    'Karte verschwindet ohne Wünsche',
    (await ad.getByLabel('Feldanfragen', { exact: true }).count()) === 0,
  )

  await b.close()
  console.log(fails ? `${fails} FEHLER` : 'alle OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('ABBRUCH', e.message)
  process.exit(1)
})
