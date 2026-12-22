// Startseite: Termine unter „Heute“ und „Demnächst“ direkt bearbeiten (Trainer, Admin für
// Vereinstermine). Voraussetzung: frische lokale DB.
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
  // Training U11 morgen 17:00 (Europe/Rome), U13 morgen 18:00
  q(
    "insert into events (team_id, type, starts_at, ends_at, note) values ('30000000-0000-0000-0000-000000000011','training', ((current_date + 1)::text || ' 17:00')::timestamp at time zone 'Europe/Rome', ((current_date + 1)::text || ' 18:30')::timestamp at time zone 'Europe/Rome', 'E2E Start'), ('30000000-0000-0000-0000-000000000013','training', ((current_date + 1)::text || ' 18:00')::timestamp at time zone 'Europe/Rome', null, 'E2E Start U13')",
  )
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('trainer1@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)
  const t = new Date(Date.now() + 86400000)
  const tomorrow = [t.getDate(), t.getMonth() + 1]
    .map((x) => String(x).padStart(2, '0'))
    .concat(String(t.getFullYear()))
    .join('.')
  // „Demnächst“: der Termin von morgen
  const row = p
    .locator('li')
    .filter({ hasText: /Training U11/ })
    .filter({ hasText: tomorrow })
  await row.waitFor()
  await row.getByRole('button', { name: 'Termin bearbeiten oder löschen' }).click()
  const d = p.getByRole('dialog')
  ok(
    'Dialog „Termin bearbeiten“ auf Start',
    (await d.getByRole('heading').innerText()).includes('Termin bearbeiten'),
  )
  await d.getByLabel('Beginn').fill('17:30')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await p.waitForTimeout(1500)
  ok(
    'Termin geändert (17:30)',
    q(
      "select to_char(starts_at at time zone 'Europe/Rome','HH24:MI') from events where note='E2E Start'",
    ) === '17:30',
  )
  ok('Start zeigt neue Zeit', await row.getByText(/17:30/).isVisible())
  ok(
    'Fremde Mannschaft (U13) nicht auf Start des Trainers',
    (await p
      .locator('li')
      .filter({ hasText: /Training U13/ })
      .count()) === 0,
  )
  // Admin: Vereinstermin auf Start bearbeitbar
  const a = await (await b.newContext({ viewport: { width: 1100, height: 900 } })).newPage()
  await a.goto('http://localhost:5173/login')
  await a.getByLabel(/Benutzername oder E-Mail/).fill('admin@example.test')
  await a.getByLabel(/^Passwort/).fill('test1234')
  await a.getByRole('button', { name: /anmelden/i }).click()
  await a.waitForTimeout(2000)
  const club = a.getByRole('button', { name: /bearbeiten oder löschen$/ })
  ok('Admin: Vereinstermin auf Start bearbeitbar', (await club.count()) > 0)
  await b.close()
  console.log(fails ? `${fails} FEHLER` : 'alle OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('ABBRUCH', e.message)
  process.exit(1)
})
