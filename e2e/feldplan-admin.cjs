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
;(async () => {
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('admin@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)
  const MK = q(
    "select f.id from fields f join venues v on v.id=f.venue_id where v.name='Moos' and f.name='Kunstrasen'",
  )
  q(
    `insert into field_bookings(field_id,date,start_time,end_time,team_id,kind) values ('${MK}','2027-01-05','17:00','18:30','30000000-0000-0000-0000-000000000011','training'),('${MK}','2027-01-05','17:00','18:30','30000000-0000-0000-0000-000000000013','training')`,
  )
  q(
    `insert into field_bookings(field_id,date,start_time,end_time,team_id,kind,with_buffer,note) values ('${MK}','2027-01-05','17:00','18:00',null,'sonstiges',false,'Camp')`,
  )
  await p.goto('http://localhost:5173/felder?datum=2027-01-05')
  await p.waitForTimeout(2000)
  ok(
    'Feldplan zeigt 3 Belegungen auf Moos Kunstrasen',
    (
      await p
        .locator('#tag-2027-01-05')
        .getByRole('row', { name: /Moos Kunstrasen/ })
        .innerText()
    ).match(/U11|U13|Camp/g)?.length === 3,
  )
  await p
    .locator('#tag-2027-01-05')
    .getByRole('button', { name: 'Kunstrasen 20:00', exact: true })
    .click()
  let d = p.getByRole('dialog')
  await d.getByLabel('Beginn').selectOption('1050')
  await d.getByLabel('Ende').selectOption('1110')
  await d.getByLabel('Mannschaft').selectOption({ label: 'Erste M.' })
  const ev = d.getByLabel('Termin im Kalender')
  if (await ev.count()) await ev.selectOption('neu').catch(() => {})
  await d.getByRole('button', { name: 'Buchen' }).click()
  await p.waitForTimeout(1500)
  const txt = await d.innerText()
  ok('Vierte Belegung: Meldung „drei Mannschaften“', txt.includes('drei Mannschaften'))
  ok(
    'Kein verwaister Termin für Erste M. angelegt',
    q(
      "select count(*) from events e join teams t on t.id=e.team_id where t.name='Erste M.' and (e.starts_at at time zone 'Europe/Rome')::date='2027-01-05'",
    ) === '0',
  )
  await d.getByLabel('Art').selectOption('sperre')
  await p.waitForTimeout(300)
  await d.getByRole('button', { name: 'Buchen' }).click()
  await p.waitForTimeout(1500)
  ok('Sperre auf belegtem Platz: Meldung', (await d.innerText()).includes('gesperrt oder belegt'))
  await p.keyboard.press('Escape')
  // nicht bespielbar
  q(`insert into field_unavailable(field_id,date) values ('${MK}','2027-01-06')`)
  await p.goto('http://localhost:5173/felder?datum=2027-01-06')
  await p.waitForTimeout(1800)
  ok(
    'Nicht bespielbarer Platz markiert',
    (await p
      .locator('#tag-2027-01-06')
      .getByRole('row', { name: /Moos Kunstrasen, nicht bespielbar/ })
      .count()) === 1,
  )
  // Ausdruck zeigt geteilte Belegung
  await p.goto('http://localhost:5173/felder/druck?woche=2027-01-04')
  await p.waitForTimeout(2500)
  ok(
    'Ausdruck zeigt Camp + U11 + U13 am Dienstag',
    (await p.locator('.wp-bar').allInnerTexts()).filter((x) => ['Camp', 'U11', 'U13'].includes(x))
      .length === 3,
  )
  console.log(fails ? `${fails} FEHLER` : 'ALLES OK')
  await b.close()
})().catch((e) => {
  console.error('ABBRUCH', e.message.split('\n').slice(0, 4).join(' | '))
  process.exit(1)
})
