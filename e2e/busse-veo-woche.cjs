// Termin-Ansicht: weiterer Bus übernimmt Zeiten, Veo-Kamera reservieren/freigeben;
// Feldplan zeigt immer die ganze Woche. Voraussetzung: frische lokale DB.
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
  const id = q(
    `insert into events (team_id, type, starts_at, ends_at, opponent, is_home) values ('${U11}','meisterschaft','2027-01-09 14:00'::timestamp at time zone 'Europe/Rome','2027-01-09 16:00'::timestamp at time zone 'Europe/Rome','E2E Veo', false) returning id`,
  ).split('\n')[0]
  q(
    `insert into bus_trips (bus_id, event_id, depart_at, return_at, note) values ('52000000-0000-0000-0000-000000000001','${id}','2027-01-09 12:15'::timestamp at time zone 'Europe/Rome','2027-01-09 18:00'::timestamp at time zone 'Europe/Rome','Parkplatz')`,
  )
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('trainer1@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)

  await p.goto(`http://localhost:5173/anwesenheit/termin/${id}`)
  await p.getByRole('button', { name: 'Weiteren Bus buchen' }).click()
  const d = p.getByRole('dialog')
  const times = await d.locator('input[type=time]').evaluateAll((els) => els.map((e) => e.value))
  ok('Weiterer Bus übernimmt Zeiten des ersten', times.join(',') === '12:15,18:00', times.join(','))
  await d.getByRole('button', { name: /Speichern|Zuordnen|Bus zuordnen/ }).click()
  await p.waitForTimeout(1500)
  ok('Zwei Busse am Spiel', q(`select count(*) from bus_trips where event_id='${id}'`) === '2')

  await p.getByRole('button', { name: 'Reservieren' }).click()
  await p.waitForTimeout(1200)
  ok(
    'Veo-Kamera reserviert',
    q(`select count(*) from camera_reservations where event_id='${id}'`) === '1',
  )
  ok('Anzeige „reserviert“', await p.getByText('für dieses Spiel reserviert').isVisible())
  if (process.env.SHOT_DIR) await p.screenshot({ path: process.env.SHOT_DIR + '/veo-busse.png' })
  await p.getByRole('button', { name: 'Freigeben' }).click()
  await p.waitForTimeout(1200)
  ok(
    'Veo-Kamera freigegeben',
    q(`select count(*) from camera_reservations where event_id='${id}'`) === '0',
  )

  await p.goto('http://localhost:5173/felder?datum=2026-12-30')
  await p.locator('#tag-2026-12-28').waitFor()
  ok('Feldplan: sieben Tage', (await p.locator('section[id^=tag-]').count()) === 7)
  ok('Kein Umschalter Tag/Woche', (await p.getByRole('tab', { name: 'Tag' }).count()) === 0)

  await b.close()
  console.log(fails ? `${fails} FEHLER` : 'alle OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('ABBRUCH', e.message.split('\n')[0])
  process.exit(1)
})
