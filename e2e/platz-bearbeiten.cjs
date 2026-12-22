// „Termin bearbeiten“: Platz ändern (fest und Wunsch), Ort ohne Feldplan, Verknüpfung bleibt.
// Voraussetzung: frische lokale DB, Woche 2026-12-28 freigegeben, 2027-01-04 nicht.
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
const F = (n) => `51000000-0000-0000-0000-00000000000${n}`
;(async () => {
  q("insert into field_open_weeks(week_start) values ('2026-12-28') on conflict do nothing")
  q("delete from field_open_weeks where week_start = '2027-01-04'")
  const ev = (day, note) =>
    q(
      `insert into events (team_id, type, starts_at, ends_at, note) values ('${U11}','training','${day} 16:00'::timestamp at time zone 'Europe/Rome','${day} 17:30'::timestamp at time zone 'Europe/Rome','${note}') returning id`,
    ).split('\n')[0]
  const e1 = ev('2026-12-29', 'E2E Platz fest')
  q(
    `insert into field_bookings (field_id,date,start_time,end_time,team_id,kind,event_id) values ('${F(3)}','2026-12-29','16:00','17:30','${U11}','training','${e1}')`,
  )
  const e2 = ev('2027-01-05', 'E2E Platz Wunsch')
  q(
    `insert into field_bookings (field_id,date,start_time,end_time,team_id,kind,event_id,is_request) values ('${F(3)}','2027-01-05','16:00','17:30','${U11}','training','${e2}',true)`,
  )

  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('trainer1@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)
  const open = async (id) => {
    await p.goto('http://localhost:5173/kalender')
    await p.waitForTimeout(1500)
    if (id === e2) {
      await p.getByRole('button', { name: 'Nächster Monat' }).click()
      await p.waitForTimeout(1200)
    }
    await p
      .locator('li')
      .filter({ hasText: '16:00–17:30 · U11' })
      .first()
      .getByRole('button', { name: 'Termin bearbeiten oder löschen' })
      .click()
    const d = p.getByRole('dialog')
    await d.getByLabel('Platz (optional)').waitFor()
    return d
  }

  // 1. fester Platz: vorausgewählt, Wechsel auf Naturrasen Süd → fest, verknüpft
  let d = await open(e1)
  const sel = d.getByLabel('Platz (optional)')
  ok('Bisheriger Platz vorausgewählt', (await sel.inputValue()) === F(3))
  await sel.selectOption(F(2))
  await d.getByRole('button', { name: 'Speichern' }).click()
  await p.waitForTimeout(1500)
  ok(
    'Platz geändert, fest, verknüpft',
    q(`select field_id||' '||is_request from field_bookings where event_id='${e1}'`) ===
      `${F(2)} false`,
  )
  await p.screenshot({ path: (process.env.SHOT_DIR || '/tmp') + '/platz-geaendert.png' })

  // 2. Wunsch: Hinweis „nur als Wunsch“, Wechsel → Wunsch auf neuem Platz
  d = await open(e2)
  ok('Hinweis: bisher nur Wunsch', await d.getByText(/bisher nur als/).isVisible())
  if (process.env.SHOT_DIR)
    await p.screenshot({ path: process.env.SHOT_DIR + '/platz-wunsch-bearbeiten.png' })
  await d.getByLabel('Platz (optional)').selectOption(F(6))
  ok('Hinweis: neuer Platz wird Wunsch', await d.getByText(/noch nicht freigegeben/).isVisible())
  await d.getByRole('button', { name: 'Speichern' }).click()
  await p.waitForTimeout(1500)
  ok(
    'Wunsch auf neuem Platz',
    q(`select field_id||' '||is_request from field_bookings where event_id='${e2}'`) ===
      `${F(6)} true`,
  )

  // 3. Ort ohne Feldplan (St. Leonhard) → Buchung entfernt, Ort gesetzt
  d = await open(e1)
  await d.getByLabel('Platz (optional)').selectOption('ort:St. Leonhard')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await p.waitForTimeout(1500)
  ok(
    'St. Leonhard: keine Buchung, Ort gesetzt',
    q(`select count(*) from field_bookings where event_id='${e1}'`) === '0' &&
      q(`select location from events where id='${e1}'`) === 'St. Leonhard',
  )
  // 4. wieder ein Platz → Buchung, Ort St. Leonhard bleibt nicht stehen? (Ort wird vom Platz bestimmt)
  d = await open(e1)
  ok(
    'St. Leonhard vorausgewählt',
    (await d.getByLabel('Platz (optional)').inputValue()) === 'ort:St. Leonhard',
  )
  await d.getByLabel('Platz (optional)').selectOption(F(1))
  await d.getByRole('button', { name: 'Speichern' }).click()
  await p.waitForTimeout(1500)
  ok(
    'Wieder Platz gebucht',
    q(`select field_id||' '||is_request from field_bookings where event_id='${e1}'`) ===
      `${F(1)} false`,
  )
  // 5. Platz entfernen („– kein Platz –“)
  d = await open(e1)
  await d.getByLabel('Platz (optional)').selectOption('')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await p.waitForTimeout(1500)
  ok(
    'Platz entfernt, Termin bleibt',
    q(`select count(*) from field_bookings where event_id='${e1}'`) === '0' &&
      q(`select count(*) from events where id='${e1}'`) === '1',
  )

  await b.close()
  console.log(fails ? `${fails} FEHLER` : 'alle OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('ABBRUCH', e.message.split('\n')[0])
  process.exit(1)
})
