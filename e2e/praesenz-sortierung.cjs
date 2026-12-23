// Präsenzliste: standardmäßig nach Anwesenheit absteigend, Name weiter wählbar;
// Kennzahl „Ø Anwesenheit TOP 8“. Voraussetzung: frische lokale DB.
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
  // Alphabetisch letzter Spieler bekommt zusätzliche Anwesenheiten → steht oben
  const last = q(
    `select id || '|' || last_name from players where team_id='${U11}' and squad_role='spieler' and is_active order by last_name desc limit 1`,
  ).split('|')
  for (const d of [3, 4, 5]) {
    const ev = q(
      `insert into events (team_id, type, starts_at) values ('${U11}','training', now() - interval '${d} days') returning id`,
    ).split('\n')[0]
    q(
      `insert into attendance (event_id, player_id, status) values ('${ev}','${last[0]}','anwesend')`,
    )
  }
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('trainer1@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)
  await p.goto(`http://localhost:5173/anwesenheit/${U11}/auswertung`)
  const rows = p.locator('table').first().locator('tbody tr')
  await rows.first().waitFor()
  const first = await rows.first().locator('td').first().innerText()
  ok('Standard: meiste Anwesenheiten oben', first.startsWith(last[1]), first)
  const pcts = (await rows.locator('td:nth-child(2)').allInnerTexts()).map(Number)
  ok(
    'Anwesenheiten absteigend',
    pcts.every((x, i) => i === 0 || pcts[i - 1] >= x),
    pcts.join(','),
  )
  ok('Spalte % als sortiert markiert', /▾/.test(await p.locator('th').nth(2).innerText()))
  await p.getByRole('button', { name: 'Name' }).click()
  const names = await rows.locator('td:first-child').allInnerTexts()
  ok(
    'Sortierung nach Name weiter möglich',
    names.join() === [...names].sort((a, b) => a.localeCompare(b, 'de')).join(),
    names.join(' | '),
  )
  await p.getByRole('button', { name: '%' }).click()
  await p.getByRole('button', { name: 'Ansicht' }).count()
  await p.getByRole('group', { name: 'Ansicht' }).getByRole('button', { name: 'Matrix' }).click()
  const matrixFirst = await p.locator('table tbody tr').first().innerText()
  ok('Matrix: gleiche Reihenfolge', matrixFirst.includes(last[1]), matrixFirst.slice(0, 40))
  await p.getByRole('group', { name: 'Ansicht' }).getByRole('button', { name: 'Tabelle' }).click()
  await p.getByRole('button', { name: 'Kennzahlen anzeigen' }).click()
  const card = p
    .locator('section[aria-label=Kennzahlen] div', { hasText: 'Ø Anwesenheit TOP 8' })
    .first()
  ok('Kennzahl „Ø Anwesenheit TOP 8“ sichtbar', await card.isVisible())
  ok(
    'Kennzahl hat einen Prozentwert',
    /\d+,\d %/.test(await card.innerText()),
    await card.innerText(),
  )
  const labels = await p
    .locator('section[aria-label=Kennzahlen] > div > p:first-child')
    .allInnerTexts()
  ok(
    'Nur noch 4 Kennzahlen (ohne Fehlzeiten, 4 Wochen, bester/schwächster Termin)',
    labels.length === 4 && !labels.some((l) => /Fehlzeiten|Letzte|Bester|Schwächster/.test(l)),
    labels.join(' | '),
  )
  if (process.env.SHOT_DIR)
    await p.screenshot({ path: process.env.SHOT_DIR + '/praesenz-sortierung.png' })
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'alle OK')
})().catch((e) => {
  console.log('ABBRUCH', e.message.split('\n')[0])
  process.exit(1)
})
