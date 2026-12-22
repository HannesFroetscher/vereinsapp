// Wochenplanung (Admin): Plätze dürfen geteilt werden – automatisch, wenn kein Platz frei ist,
// und bei der Platzwahl je Zeile (höchstens 3 Mannschaften). Voraussetzung: frische lokale DB.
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
const U13 = '30000000-0000-0000-0000-000000000013'
const MOOS_NR = '51000000-0000-0000-0000-000000000005'
const MOOS_KR = '51000000-0000-0000-0000-000000000006'
;(async () => {
  const erste = q(`select id from teams where name = 'Erste M.'`)
  // Do., 07.01.2027: beide Moos-Plätze schon mit einem Training belegt
  for (const f of [MOOS_NR, MOOS_KR])
    q(
      `insert into field_bookings (field_id, date, start_time, end_time, team_id, kind) values ('${f}','2027-01-07','17:30','19:00','${erste}','training')`,
    )
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('admin@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)
  await p.goto('http://localhost:5173/planung?woche=2027-01-04&tab=trainings')
  await p.getByRole('button', { name: 'Woche planen' }).click()
  await p.locator('tbody tr').first().waitFor()

  const thu = p.locator('tbody tr', { hasText: /U13/ }).filter({ hasText: /07\.01/ })
  ok('U13 Do. bekommt trotz belegter Plätze einen Vorschlag', (await thu.count()) === 1)
  ok(
    'Zeile zeigt „Platz geteilt mit Erste M.“',
    /Platz geteilt mit Erste M\./.test(await thu.innerText()),
  )
  const sel = thu.getByRole('combobox', { name: /Platz/ })
  const chosen = await sel.locator('option:checked').innerText()
  ok('Geteilter Platz liegt in Moos', /Moos/.test(chosen), chosen)
  ok('Auswahl zeigt, mit wem geteilt wird', /geteilt mit Erste M\./.test(chosen), chosen)

  // Di.: U11 und U13 gleichzeitig in Mortin – der Platz von U11 ist für U13 wählbar
  const tueU11 = p
    .locator('tbody tr')
    .filter({ has: p.locator('td:nth-child(3)', { hasText: /^U11$/ }) })
    .filter({ hasText: /05\.01/ })
  const tueU13 = p
    .locator('tbody tr')
    .filter({ has: p.locator('td:nth-child(3)', { hasText: /^U13$/ }) })
    .filter({ hasText: /05\.01/ })
  const u11Field = await tueU11.getByRole('combobox', { name: /Platz/ }).inputValue()
  const opt = tueU13.getByRole('combobox', { name: /Platz/ }).locator(`option[value="${u11Field}"]`)
  const label = await opt.innerText()
  ok('Platz von U11 für U13 wählbar', !(await opt.isDisabled()), label)
  ok('… mit Hinweis „geteilt mit U11“', /geteilt mit U11/.test(label), label)
  await tueU13.getByRole('combobox', { name: /Platz/ }).selectOption(u11Field)

  if (process.env.SHOT_DIR)
    await thu
      .scrollIntoViewIfNeeded()
      .then(() => p.screenshot({ path: process.env.SHOT_DIR + '/planung-teilen.png' }))
  await p.getByRole('button', { name: /übernehmen/ }).click()
  await p.getByRole('status').waitFor()
  const status = await p.getByRole('status').innerText()
  ok('Übernehmen ohne Fehler', !/nicht|Fehler/i.test(status), status)
  ok(
    'U13 Do. teilt einen Moos-Platz',
    q(
      `select count(*) from field_bookings where team_id='${U13}' and date='2027-01-07' and field_id in ('${MOOS_NR}','${MOOS_KR}')`,
    ) === '1',
  )
  ok(
    'U11 und U13 Di. auf demselben Platz',
    q(
      `select count(distinct team_id) from field_bookings where date='2027-01-05' and field_id='${u11Field}' and kind='training'`,
    ) === '2',
  )
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'alle OK')
})().catch((e) => {
  console.log('ABBRUCH', e.message)
  process.exit(1)
})
