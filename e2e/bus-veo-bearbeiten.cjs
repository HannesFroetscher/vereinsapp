// „Termin bearbeiten“ (Start): Bus und Veo-Kamera eines bestehenden Auswärtsspiels nachträglich
// ändern, hinzufügen, entfernen. Voraussetzung: frische lokale DB.
const { chromium } = require('playwright')
const { execSync } = require('child_process')
const D = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
const q = (s) =>
  execSync(`psql ${D} -Atc "${s.replace(/"/g, '\\"')}"`)
    .toString()
    .trim()
let fails = 0
const ok = (n, c, extra = '') => {
  if (!c) fails++
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + n + (c ? '' : ' ' + extra))
}
const U11 = '30000000-0000-0000-0000-000000000011'
;(async () => {
  // Auswärtsspiel U11 morgen 15:00 mit Bus 1 und reservierter Kamera
  const at = (t) => `((current_date + 1)::text || ' ${t}')::timestamp at time zone 'Europe/Rome'`
  const id = q(
    `insert into events (team_id, type, starts_at, ends_at, opponent, is_home, location) values ('${U11}','meisterschaft',${at('15:00')},${at('17:00')},'E2E Gegner', false, 'Meran') returning id`,
  ).split('\n')[0]
  q(
    `insert into bus_trips (bus_id, event_id, depart_at, return_at) values ('52000000-0000-0000-0000-000000000001','${id}',${at('13:30')},${at('18:30')})`,
  )
  q(`insert into camera_reservations (event_id) values ('${id}')`)
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('trainer1@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)
  const row = p.locator('li').filter({ hasText: /E2E Gegner/ })
  await row.first().waitFor()
  ok(
    'Start: 🚌-Symbol beim Termin',
    await row.first().getByRole('img', { name: 'mit Bus' }).isVisible(),
  )
  ok(
    'Start: 🎥-Symbol beim Termin',
    await row.first().getByRole('img', { name: 'mit Veo-Kamera' }).isVisible(),
  )
  if (process.env.SHOT_DIR)
    await p.screenshot({ path: process.env.SHOT_DIR + '/start-symbole.png' })
  await row.first().getByRole('button', { name: 'Termin bearbeiten oder löschen' }).click()
  const d = p.getByRole('dialog').first()
  const sec = d.getByRole('region', { name: 'Bus' })
  await sec.waitFor()
  ok('Bereich „Bus“ im Bearbeiten', await sec.isVisible())
  ok('Gebuchter Bus angezeigt', await sec.getByText(/Bus 1, Abfahrt 13:30/).isVisible())
  const veoBox = d.getByLabel('🎥 Veo-Kamera reservieren')
  ok('Kamera-Häkchen im Bearbeiten, gesetzt', await veoBox.isChecked())

  // Abfahrt ändern
  await sec.getByRole('button', { name: 'Ändern' }).click()
  const t = p.getByRole('dialog').last()
  await t.locator('input[type=time]').first().fill('13:00')
  await t.getByRole('button', { name: /Speichern|Zuordnen/ }).click()
  await p.waitForTimeout(1500)
  ok('Bearbeiten-Fenster bleibt offen', await sec.isVisible())
  ok(
    'Abfahrt auf 13:00 geändert',
    q(
      `select to_char(depart_at at time zone 'Europe/Rome','HH24:MI') from bus_trips where event_id='${id}'`,
    ) === '13:00',
  )
  // zweiten Bus dazu
  await sec.getByRole('button', { name: 'Weiteren Bus buchen' }).click()
  await p
    .getByRole('dialog')
    .last()
    .getByRole('button', { name: /Speichern|Zuordnen/ })
    .click()
  await p.waitForTimeout(1500)
  ok('Zweiter Bus gebucht', q(`select count(*) from bus_trips where event_id='${id}'`) === '2')
  // ersten entfernen
  await sec.getByRole('button', { name: 'Bus 1 entfernen' }).click()
  await p.waitForTimeout(1200)
  ok('Bus 1 entfernt', q(`select count(*) from bus_trips where event_id='${id}'`) === '1')
  if (process.env.SHOT_DIR) {
    await veoBox.scrollIntoViewIfNeeded()
    await p.screenshot({ path: process.env.SHOT_DIR + '/bus-veo-bearbeiten.png' })
  }
  // Kamera freigeben (Häkchen weg, Speichern) und wieder reservieren
  const camCount = () => q(`select count(*) from camera_reservations where event_id='${id}'`)
  await veoBox.uncheck()
  await d.getByRole('button', { name: 'Speichern' }).click()
  await d.waitFor({ state: 'detached' })
  ok('Kamera freigegeben', camCount() === '0')
  await row.first().getByRole('button', { name: 'Termin bearbeiten oder löschen' }).click()
  await d.getByLabel('🎥 Veo-Kamera reservieren').check()
  await d.getByRole('button', { name: 'Speichern' }).click()
  await d.waitFor({ state: 'detached' })
  ok('Kamera wieder reserviert', camCount() === '1')

  // „Sonstiges“ mit Bus wird zum Spiel: Kamera direkt im Bearbeiten reservieren
  const other = q(
    `insert into events (team_id, type, starts_at, ends_at, note) values ('${U11}','sonstiges',${at('09:00').replace('+ 1', '+ 2')},${at('11:00').replace('+ 1', '+ 2')},'E2E Ausflug') returning id`,
  ).split('\n')[0]
  q(
    `insert into bus_trips (bus_id, event_id, depart_at, return_at) values ('52000000-0000-0000-0000-000000000002','${other}',${at('08:00').replace('+ 1', '+ 2')},${at('12:00').replace('+ 1', '+ 2')})`,
  )
  await p.reload()
  const row2 = p
    .locator('li')
    .filter({ hasText: /Sonstiges U11/ })
    .first()
  await row2.waitFor()
  await row2.getByRole('button', { name: 'Termin bearbeiten oder löschen' }).click()
  ok(
    'Sonstiges: noch kein Kamera-Häkchen',
    (await d.getByLabel('🎥 Veo-Kamera reservieren').count()) === 0,
  )
  await d.getByLabel('Terminart').selectOption('freundschaftsspiel')
  await d.getByLabel('Gegner').fill('E2E Freund')
  await d.getByLabel('Heim / Auswärts').selectOption({ label: 'Auswärts' })
  ok(
    'Nach Wechsel zu Spiel: Kamera-Häkchen da',
    await d.getByLabel('🎥 Veo-Kamera reservieren').isVisible(),
  )
  await d.getByLabel('🎥 Veo-Kamera reservieren').check()
  await d.getByRole('button', { name: 'Speichern' }).click()
  await d.waitFor({ state: 'detached' })
  ok(
    'Spiel (vorher Sonstiges) hat Kamera',
    q(`select count(*) from camera_reservations where event_id='${other}'`) === '1',
  )
  await p.goto('http://localhost:5173/anwesenheit/' + U11)
  await p.waitForTimeout(1500)
  const li = p
    .locator('li')
    .filter({ hasText: /bei E2E Gegner/ })
    .first()
  ok('Präsenzen-Liste: 🚌 und 🎥', (await li.getByRole('img').count()) === 2)
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'alle OK')
})().catch((e) => {
  console.log('ABBRUCH', e.message.split('\n')[0])
  process.exit(1)
})
