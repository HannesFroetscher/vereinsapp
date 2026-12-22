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
const U11 = '30000000-0000-0000-0000-000000000011',
  U13 = '30000000-0000-0000-0000-000000000013'
;(async () => {
  const b = await chromium.launch()
  const pageFor = async () => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
    p.setDefaultTimeout(8000)
    p.on('dialog', (d) => d.accept())
    return p
  }
  const login = async (p, u) => {
    await p.goto('http://localhost:5173/login')
    await p.getByLabel(/Benutzername oder E-Mail/).fill(u)
    await p.getByLabel(/^Passwort/).fill('test1234')
    await p.getByRole('button', { name: /anmelden/i }).click()
    await p.waitForTimeout(2000)
  }
  const t1 = await pageFor()
  await login(t1, 'trainer1@example.test')
  const ad = await pageFor()
  await login(ad, 'admin@example.test')

  // ---- Spieler ----
  await t1.goto(`http://localhost:5173/mannschaften/${U11}`)
  await t1.waitForTimeout(1500)
  await t1.getByRole('button', { name: 'Spieler hinzufügen' }).click()
  await t1.getByLabel('Vorname').fill('E2E')
  await t1.getByLabel('Nachname').fill('Neuling')
  await t1.getByLabel('Stammverein').fill('')
  await t1.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(800)
  ok(
    'Ohne Stammverein nicht gespeichert',
    q("select count(*) from players where last_name='Neuling'") === '0',
  )
  await t1.getByLabel('Stammverein').fill('SV Partschins')
  await t1.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1200)
  ok(
    'Spieler mit Stammverein angelegt',
    q("select home_club from players where last_name='Neuling'") === 'SV Partschins',
  )
  // Kapitän doppelt
  const capCount = q(`select count(*) from players where team_id='${U11}' and captain_role='C'`)
  if (capCount === '0')
    q(
      `update players set captain_role='C' where id=(select id from players where team_id='${U11}' and squad_role='spieler' and last_name<>'Neuling' limit 1)`,
    )
  await t1.reload()
  await t1.waitForTimeout(1200)
  await t1
    .locator('li')
    .filter({ hasText: 'Neuling E2E' })
    .getByRole('button', { name: 'Bearbeiten' })
    .click()
  const capSel = t1.getByLabel('Kapitän')
  await capSel.selectOption('C')
  await t1.waitForTimeout(300)
  ok(
    'Zweiter Kapitän wird verhindert',
    (await t1.getByText(/ist bereits Kapitän/).count()) === 1 &&
      (await t1.getByRole('button', { name: 'Speichern' }).isDisabled()),
  )
  await capSel.selectOption('')
  await t1.getByLabel('Nachname').fill('Neuling-Geändert')
  await t1.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1200)
  ok(
    'Spieler geändert',
    q("select count(*) from players where last_name='Neuling-Geändert'") === '1',
  )
  // Inaktiv setzen und Löschen stecken im Bearbeiten-Formular
  ok(
    'Übersicht: nur „Bearbeiten“ je Spieler',
    (await t1.locator('li').filter({ hasText: 'Neuling-Geändert' }).getByRole('button').count()) ===
      1,
  )
  const editRow = async () =>
    t1
      .locator('li')
      .filter({ hasText: 'Neuling-Geändert' })
      .getByRole('button', { name: 'Bearbeiten' })
      .click()
  await editRow()
  await t1.getByLabel(/^Inaktiv/).check()
  await t1.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1200)
  ok(
    'Spieler inaktiv',
    q("select is_active from players where last_name='Neuling-Geändert'") === 'f',
  )
  await editRow()
  await t1.getByRole('button', { name: 'Löschen' }).click()
  await t1.waitForTimeout(1200)
  ok(
    'Spieler gelöscht',
    q("select count(*) from players where last_name='Neuling-Geändert'") === '0',
  )
  await t1.goto(`http://localhost:5173/mannschaften/${U13}`)
  await t1.waitForTimeout(1200)
  ok(
    'Trainer 1: fremder Kader nur lesen',
    (await t1.getByRole('button', { name: 'Spieler hinzufügen' }).count()) === 0 &&
      (await t1.getByText(/Nur lesen/).count()) === 1,
  )

  // ---- Trainingsserie ----
  await t1.goto(`http://localhost:5173/anwesenheit/${U11}`)
  await t1.waitForTimeout(1500)
  await t1.getByRole('button', { name: '+ Trainingsserie' }).click()
  const dl = t1.getByRole('dialog')
  for (const w of ['Di', 'Do']) await dl.getByRole('button', { name: w, exact: true }).click()
  await dl.getByLabel('Beginn').fill('16:00')
  await dl.getByLabel('Ende').fill('17:30')
  await dl.getByLabel('Startdatum').fill('2027-01-04')
  await dl.getByLabel('Enddatum').fill('2027-01-17')
  await dl
    .getByRole('button', { name: /Speichern|Anlegen|erstellen/i })
    .last()
    .click()
  await t1.waitForTimeout(1800)
  const nSeries = q(
    `select count(*) from events where team_id='${U11}' and series_id is not null and starts_at >= '2027-01-04' and starts_at < '2027-01-18'`,
  )
  ok('Serie: 4 Termine (Di+Do, 2 Wochen) – ' + nSeries, nSeries === '4')
  const sid = q(
    `select series_id from events where team_id='${U11}' and series_id is not null and starts_at >= '2027-01-04' limit 1`,
  )
  // Serie: 2. Termin „diesen und folgende“ auf 17:00, dann ab 3. Termin löschen
  const ser = () =>
    q(
      `select string_agg(to_char(starts_at at time zone 'Europe/Rome','DD HH24:MI'), ',' order by starts_at) from events where series_id='${sid}'`,
    )
  ok('Serie vorher: ' + ser(), ser() === '05 16:00,07 16:00,12 16:00,14 16:00')
  await t1.reload()
  await t1.waitForTimeout(1500)
  const rows = t1
    .locator('li')
    .filter({ has: t1.getByRole('button', { name: 'Termin bearbeiten' }) })
    .filter({ hasText: '16:00' })
  const idx = await rows.evaluateAll((els) => els.findIndex((e) => /07\.01\./.test(e.textContent)))
  await rows.nth(idx).getByRole('button', { name: 'Termin bearbeiten' }).click()
  let dd = t1.getByRole('dialog')
  await dd.getByText('Diesen und alle folgenden ändern').click()
  await dd.getByLabel('Beginn').fill('17:00')
  await dd.getByLabel('Ende (optional)').fill('18:30')
  await dd.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok('Serie nach „diesen und folgende“: ' + ser(), ser() === '05 16:00,07 17:00,12 17:00,14 17:00')
  await t1.reload()
  await t1.waitForTimeout(1500)
  const rows2 = t1
    .locator('li')
    .filter({ has: t1.getByRole('button', { name: 'Termin bearbeiten' }) })
  const idx2 = await rows2.evaluateAll((els) =>
    els.findIndex((e) => /12\.01\./.test(e.textContent)),
  )
  await rows2.nth(idx2).getByRole('button', { name: 'Termin bearbeiten' }).click()
  dd = t1.getByRole('dialog')
  await dd.getByRole('button', { name: 'Termin löschen …' }).click()
  await dd.getByText('Diesen und alle folgenden der Serie löschen').click()
  await dd.getByRole('button', { name: 'Endgültig löschen' }).click()
  await t1.waitForTimeout(1500)
  ok('Serie nach „ab hier löschen“: ' + ser(), ser() === '05 16:00,07 17:00')

  // ---- Vereinstermin mit Bus (Admin) und Kollision ----
  q(
    "insert into events(team_id,type,starts_at,ends_at,is_home,opponent) values ('" +
      U13 +
      "','meisterschaft','2027-01-09 14:00+01','2027-01-09 16:00+01',false,'E2E Kollision')",
  )
  q(
    "insert into bus_trips(bus_id,event_id,depart_at,return_at) select '52000000-0000-0000-0000-000000000001', id, '2027-01-09 12:30+01','2027-01-09 18:00+01' from events where opponent='E2E Kollision'",
  )
  await ad.goto('http://localhost:5173/kalender')
  await ad.waitForTimeout(1500)
  await ad.getByRole('button', { name: '+ Vereinstermin' }).click()
  let d = ad.getByRole('dialog')
  await d.getByLabel('Titel').fill('E2E Vereinsausflug')
  await d.getByLabel('Datum').fill('2027-01-09')
  await d.getByLabel('Beginn').fill('09:00')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await ad.waitForTimeout(1500)
  ok(
    'Vereinstermin angelegt',
    q("select count(*) from club_events where title='E2E Vereinsausflug'") === '1',
  )
  await ad.goto('http://localhost:5173/kalender')
  await ad.waitForTimeout(1200)
  await ad.getByRole('button', { name: 'Nächster Monat' }).click()
  await ad.waitForTimeout(1500)
  const clubCard = ad.locator('li').filter({ hasText: 'E2E Vereinsausflug' }).first()
  await clubCard.getByRole('button', { name: 'Bus buchen' }).click()
  d = ad.getByRole('dialog')
  const opts = await d
    .getByLabel('Bus', { exact: true })
    .locator('option')
    .allInnerTexts()
    .catch(async () => d.locator('select').first().locator('option').allInnerTexts())
  console.log('  Busse im Dialog:', opts.join(' | '))
  await d.getByLabel('Abfahrt Uhrzeit').fill('08:00')
  await d.getByLabel('Rückkehr Uhrzeit').fill('13:00')
  await ad.waitForTimeout(500)
  const opts2 = await d.locator('select').first().locator('option').allInnerTexts()
  ok(
    'Bus 1 im Vereinstermin-Dialog als unterwegs markiert (8–13 Uhr vs. 12:30)',
    opts2.some((o) => o.startsWith('Bus 1') && o.includes('unterwegs')),
  )
  await d
    .locator('select')
    .first()
    .selectOption({ label: opts2.find((o) => o.startsWith('Bus 2')) })
  await d.getByRole('button', { name: 'Speichern' }).click()
  await ad.waitForTimeout(1500)
  ok(
    'Vereinstermin-Bus gebucht',
    q(
      "select count(*) from bus_trips t join club_events c on c.id=t.club_event_id where c.title='E2E Vereinsausflug'",
    ) === '1',
  )
  // Vereinstermin löschen → Bus frei
  q("delete from club_events where title='E2E Vereinsausflug'")
  ok(
    'Vereinstermin gelöscht → Bus frei',
    q('select count(*) from bus_trips where club_event_id is not null') === '0',
  )

  // ---- Feldplan Admin: dritte/vierte Mannschaft ----
  console.log(fails ? `${fails} FEHLER` : 'ALLES OK')
  await b.close()
})().catch((e) => {
  console.error('ABBRUCH', e.message.split('\n').slice(0, 4).join(' | '))
  process.exit(1)
})
