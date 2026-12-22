// Feld ↔ Termin bleiben verknüpft: Buchen über Feldplan und über „+ Termin“, Ändern und
// Verschieben auf beiden Seiten, Wunsch bei Verschieben in geschlossene Woche, Löschen.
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
const local = (col) => `to_char(${col} at time zone 'Europe/Rome','YYYY-MM-DD HH24:MI')`
;(async () => {
  q("insert into field_open_weeks(week_start) values ('2026-12-28') on conflict do nothing")
  q("delete from field_open_weeks where week_start = '2027-01-04'")
  const b = await chromium.launch()
  const page = async (u, w = 1280) => {
    const p = await (await b.newContext({ viewport: { width: w, height: 900 } })).newPage()
    p.setDefaultTimeout(8000)
    p.on('dialog', (d) => d.accept())
    await p.goto('http://localhost:5173/login')
    await p.getByLabel(/Benutzername oder E-Mail/).fill(u)
    await p.getByLabel(/^Passwort/).fill('test1234')
    await p.getByRole('button', { name: /anmelden/i }).click()
    await p.waitForTimeout(2000)
    return p
  }
  const ad = await page('admin@example.test')
  const t1 = await page('trainer1@example.test', 390)
  const dlg = (p) => p.getByRole('dialog')

  // 1. Admin bucht im Feldplan U11 Di 29.12. 17:15 auf Kunstrasen Nord → neuer Termin, verknüpft
  await ad.goto('http://localhost:5173/felder?datum=2026-12-29')
  await ad.locator('#tag-2026-12-29').getByRole('button', { name: 'Kunstrasen Nord 17:15' }).click()
  let d = dlg(ad)
  await d.getByLabel('Mannschaft').selectOption({ label: 'U11' })
  await ad.waitForTimeout(800)
  await d.getByRole('button', { name: 'Buchen' }).click()
  await ad.waitForTimeout(1500)
  const b1 = q(
    `select b.id||'|'||coalesce(b.event_id::text,'')||'|'||${local('e.starts_at')}||'|'||${local('e.ends_at')} from field_bookings b left join events e on e.id=b.event_id where b.date='2026-12-29' and b.team_id='${U11}' and b.start_time='17:15'`,
  ).split('|')
  ok('Feldplan: Buchung legt verknüpften Termin an', b1[1] !== '', b1.join(' '))
  ok(
    'Termin hat dieselbe Zeit (17:15–18:45)',
    b1[2] === '2026-12-29 17:15' && b1[3] === '2026-12-29 18:45',
    b1.join(' '),
  )

  // 2. Admin ändert die Buchung im Feldplan (18:00–19:30) → Termin zieht mit
  await ad
    .locator('#tag-2026-12-29')
    .getByRole('button', { name: /^U11 17:15/ })
    .click()
  await dlg(ad).getByRole('button', { name: 'Bearbeiten' }).click()
  d = dlg(ad)
  await d.getByLabel('Beginn').selectOption(String(18 * 60))
  await d.getByLabel('Ende').selectOption(String(19 * 60 + 30))
  await d.getByRole('button', { name: 'Speichern' }).click()
  await ad.waitForTimeout(1500)
  ok(
    'Feldplan-Änderung verschiebt den Termin',
    q(`select ${local('starts_at')}||' '||${local('ends_at')} from events where id='${b1[1]}'`) ===
      '2026-12-29 18:00 2026-12-29 19:30',
  )

  // 3. Trainer sieht im Kalender die neue Zeit und verschiebt den Termin auf Mi 30.12. → Buchung zieht mit
  await t1.goto('http://localhost:5173/kalender')
  await t1.waitForTimeout(1500)
  const row = t1.locator('li').filter({ hasText: '18:00–19:30 · U11' })
  ok('Kalender zeigt geänderte Zeit', (await row.count()) === 1)
  await row.getByRole('button', { name: 'Termin bearbeiten oder löschen' }).click()
  d = dlg(t1)
  await d.getByLabel('Datum').fill('2026-12-30')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Termin verschoben → Buchung am 30.12., fest, verknüpft',
    q(
      `select date||' '||start_time||' '||is_request||' '||event_id from field_bookings where id='${b1[0]}'`,
    ) === `2026-12-30 18:00:00 false ${b1[1]}`,
  )

  // 4. Trainer verschiebt in die geschlossene Woche (Di 05.01.) → Buchung wird Wunsch, bleibt verknüpft
  await t1.reload()
  await t1.waitForTimeout(1500)
  await t1
    .getByRole('button', { name: 'Nächster Monat' })
    .click()
    .catch(() => {})
  await t1.goto('http://localhost:5173/kalender')
  await t1.waitForTimeout(1500)
  await t1
    .locator('li')
    .filter({ hasText: '18:00–19:30 · U11' })
    .getByRole('button', { name: 'Termin bearbeiten oder löschen' })
    .click()
  d = dlg(t1)
  await d.getByLabel('Datum').fill('2027-01-05')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'In geschlossene Woche verschoben → Wunsch, verknüpft',
    q(`select date||' '||is_request||' '||event_id from field_bookings where id='${b1[0]}'`) ===
      `2027-01-05 true ${b1[1]}`,
  )
  await ad.goto('http://localhost:5173/felder?datum=2027-01-05')
  await ad
    .locator('#tag-2027-01-05')
    .getByRole('button', { name: /^Wunsch: U11/ })
    .waitFor()
    .catch(() => {})
  ok(
    'Feldplan zeigt Wunsch',
    await ad
      .locator('#tag-2027-01-05')
      .getByRole('button', { name: /^Wunsch: U11/ })
      .isVisible(),
  )
  const reqCard = ad.getByLabel('Feldanfragen', { exact: true })
  ok('Admin sieht ihn in den Feldanfragen', await reqCard.isVisible())

  // 5. Admin bestätigt → fest; Termin bleibt
  await reqCard.getByRole('button', { name: 'Wunsch U11 bestätigen' }).click()
  await ad.waitForTimeout(1500)
  ok(
    'Bestätigt: fest, Termin unverändert',
    q(
      `select is_request||' '||(select ${local('starts_at')} from events where id='${b1[1]}') from field_bookings where id='${b1[0]}'`,
    ) === 'false 2027-01-05 18:00',
  )

  // 6. Trainer: „+ Termin“ mit Platz (offene Woche) → verknüpfte Buchung; Ende ändern → Buchung-Ende folgt
  await t1.goto('http://localhost:5173/kalender')
  await t1.waitForTimeout(1500)
  await t1.getByRole('button', { name: '+ Termin' }).click()
  d = dlg(t1)
  await d.getByLabel('Datum').fill('2026-12-31')
  await d.getByLabel('Beginn').fill('16:00')
  await d.getByLabel('Ende (optional)').fill('17:30')
  await d.getByLabel('Platz (optional)').selectOption({ label: 'Kunstrasen Süd' })
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  const e2 = q(
    `select e.id||'|'||b.id from events e join field_bookings b on b.event_id=e.id where e.team_id='${U11}' and ${local('e.starts_at')}='2026-12-31 16:00'`,
  ).split('|')
  ok('Termin mit Platz → verknüpfte Buchung', e2.length === 2 && !!e2[1], e2.join(' '))
  await t1.reload()
  await t1.waitForTimeout(1500)
  await t1
    .locator('li')
    .filter({ hasText: '16:00–17:30 · U11' })
    .getByRole('button', { name: 'Termin bearbeiten oder löschen' })
    .click()
  d = dlg(t1)
  await d.getByLabel('Ende (optional)').fill('18:00')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Termin-Ende geändert → Buchung endet 18:00',
    q(`select start_time||'-'||end_time from field_bookings where id='${e2[1]}'`) ===
      '16:00:00-18:00:00',
  )

  // 7. Trainer bucht im Feldplan zu einem vorhandenen Termin (ohne Platz) → kein zweiter Termin
  q(
    `insert into events (team_id, type, starts_at, ends_at, note) values ('${U11}','training','2026-12-28 17:00'::timestamp at time zone 'Europe/Rome','2026-12-28 18:30'::timestamp at time zone 'Europe/Rome','E2E ohne Platz')`,
  )
  await t1.goto('http://localhost:5173/felder?datum=2026-12-28')
  await t1.locator('#tag-2026-12-28').getByRole('button', { name: 'Naturrasen Süd 17:00' }).click()
  d = dlg(t1)
  await t1.waitForTimeout(800)
  const choice = await d.getByLabel('Termin im Kalender').locator('option:checked').innerText()
  ok('Vorhandener Termin wird vorgeschlagen', /Mit 17:00 Training verknüpfen/.test(choice), choice)
  await d.getByRole('button', { name: 'Buchen' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Buchung an vorhandenen Termin gehängt',
    q(
      `select count(*) from field_bookings b join events e on e.id=b.event_id where e.note='E2E ohne Platz'`,
    ) === '1' &&
      q(
        `select count(*) from events where team_id='${U11}' and ${local('starts_at')} like '2026-12-28 17%'`,
      ) === '1',
  )

  // 8. Löschen: Buchung im Feldplan → Termin weg; Termin im Kalender → Buchung weg
  await t1
    .locator('#tag-2026-12-28')
    .getByRole('button', { name: /^U11 17:00/ })
    .first()
    .click()
  await dlg(t1).getByRole('button', { name: 'Löschen' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Buchung gelöscht → Termin gelöscht',
    q(`select count(*) from events where note='E2E ohne Platz'`) === '0',
  )
  await t1.goto('http://localhost:5173/kalender')
  await t1.waitForTimeout(1500)
  await t1
    .locator('li')
    .filter({ hasText: '16:00–18:00 · U11' })
    .getByRole('button', { name: 'Termin bearbeiten oder löschen' })
    .click()
  await dlg(t1).getByRole('button', { name: 'Termin löschen …' }).click()
  await dlg(t1).getByRole('button', { name: 'Endgültig löschen' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Termin gelöscht → Buchung gelöscht',
    q(`select count(*) from field_bookings where id='${e2[1]}'`) === '0',
  )

  await b.close()
  console.log(fails ? `${fails} FEHLER` : 'alle OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('ABBRUCH', e.message.split('\n')[0])
  process.exit(1)
})
