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
  const ctxFor = async () => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
    p.setDefaultTimeout(8000)
    global.last = p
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
  const ad = await ctxFor()
  await login(ad, 'admin@example.test')

  // 1. Trainer 1: Auswärtsspiel mit zwei Bussen (Bus 1 vorgewählt, Bus 2 dazu) und Veo-Kamera
  await t1.goto('http://localhost:5173/kalender?monat=2026-12')
  await t1.waitForTimeout(1500)
  await t1.getByRole('button', { name: '+ Termin' }).click()
  let d = dlg(t1)
  await t1.waitForTimeout(500)
  await d.getByLabel('Terminart').selectOption('meisterschaft')
  await d.getByLabel('Datum').fill('2026-12-30')
  await d.getByLabel('Beginn').fill('14:00')
  await d.getByLabel('Ende (optional)').fill('16:00')
  await d.getByLabel('Gegner').fill('E2E Gegner')
  await d.getByLabel('Heim / Auswärts').selectOption('auswaerts')
  await d.getByLabel('Ort (optional)').fill('Latsch')
  await d.getByText('🚌 Bus buchen').click()
  const busBox = (n) => d.getByRole('group', { name: 'Busse' }).getByLabel(n, { exact: false })
  ok('Erster freier Bus vorgewählt', await busBox('Bus 1').isChecked())
  await busBox('Bus 2').check()
  await d.getByText('🎥 Veo-Kamera reservieren').click()
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Spiel mit zwei Bussen angelegt',
    q(
      "select string_agg(b.name, ',' order by b.name) from bus_trips t join buses b on b.id=t.bus_id join events e on e.id=t.event_id where e.opponent='E2E Gegner'",
    ) === 'Bus 1,Bus 2',
  )
  ok(
    'Veo-Kamera reserviert',
    q(
      "select count(*) from camera_reservations r join events e on e.id=r.event_id where e.opponent='E2E Gegner'",
    ) === '1',
  )

  // 2. Trainer 2: gleiches Zeitfenster → Bus 1 als unterwegs gesperrt
  await t2.goto('http://localhost:5173/kalender?monat=2026-12')
  await t2.waitForTimeout(1500)
  await t2.getByRole('button', { name: '+ Termin' }).click()
  d = dlg(t2)
  await t1.waitForTimeout(500)
  await d.getByLabel('Terminart').selectOption('meisterschaft')
  await d.getByLabel('Datum').fill('2026-12-30')
  await d.getByLabel('Beginn').fill('14:30')
  await d.getByLabel('Gegner').fill('E2E Gegner 2')
  await d.getByLabel('Heim / Auswärts').selectOption('auswaerts')
  await d.getByText('🚌 Bus buchen').click()
  await t2.waitForTimeout(800)
  const grp = d.getByRole('group', { name: 'Busse' })
  ok(
    'Bus 1 und 2 für Trainer 2 als „unterwegs“ gesperrt',
    (await grp.getByLabel(/Bus 1/).isDisabled()) &&
      (await grp.getByLabel(/Bus 2/).isDisabled()) &&
      (await grp.innerText()).includes('unterwegs'),
  )
  ok('Freier Bus 3 vorgewählt', await grp.getByLabel(/Bus 3/).isChecked())
  // Veo-Kamera ist zur gleichen Zeit schon vergeben → Termin ja, Kamera nein, mit Meldung
  await d.getByText('🎥 Veo-Kamera reservieren').click()
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t2.waitForTimeout(1500)
  ok(
    'Meldung: Veo-Kamera schon reserviert',
    (await d.innerText()).includes('Veo-Kamera nicht reserviert'),
  )
  await d.getByRole('button', { name: 'Schließen', exact: true }).last().click()
  ok(
    'Trainer 2 nimmt Bus 3',
    q(
      "select b.name from bus_trips t join buses b on b.id=t.bus_id join events e on e.id=t.event_id where e.opponent='E2E Gegner 2'",
    ) === 'Bus 3',
  )

  // 3. Trainer 1: Training mit Platz Moos Kunstrasen
  await t1.getByRole('button', { name: '+ Termin' }).click()
  d = dlg(t1)
  await d.getByLabel('Datum').fill('2026-12-29')
  await d.getByLabel('Beginn').fill('17:00')
  await d.getByLabel('Ende (optional)').fill('18:30')
  await d.getByLabel('Platz (optional)').selectOption({ label: 'Kunstrasen' })
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Training mit Platz gebucht',
    q(
      "select count(*) from field_bookings b join fields f on f.id=b.field_id join venues v on v.id=f.venue_id where v.name='Moos' and f.name='Kunstrasen' and b.date='2026-12-29' and b.start_time='17:00'",
    ) === '1',
  )

  // 4. Trainer 2: gleicher Platz zur gleichen Zeit → Hinweis „belegt von U11 … absprechen“,
  //    Buchung trotzdem möglich (Platz wird geteilt)
  await t2.getByRole('button', { name: '+ Termin' }).click()
  d = dlg(t2)
  await d.getByLabel('Datum').fill('2026-12-29')
  await d.getByLabel('Beginn').fill('17:30')
  await d.getByLabel('Ende (optional)').fill('19:00')
  const sel = d.getByLabel('Platz (optional)')
  const lbl = (await sel.locator('option').allInnerTexts()).find(
    (x) => x.startsWith('Kunstrasen') && !x.includes('Nord') && !x.includes('Süd'),
  )
  ok('Platzauswahl zeigt Belegung: ' + lbl, /belegt/.test(lbl))
  await sel.selectOption({ label: lbl })
  ok(
    'Trainer 2: Hinweis „schon von U11 belegt … absprechen“',
    /schon von U11 \(Trainer: .+\) belegt/.test(await d.innerText()),
  )
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t2.waitForTimeout(1500)
  ok(
    'Trainer 2: Platz trotzdem gebucht (geteilt)',
    q(
      "select count(*) from field_bookings b join fields f on f.id=b.field_id join venues v on v.id=f.venue_id where v.name='Moos' and f.name='Kunstrasen' and b.date='2026-12-29' and not b.is_request",
    ) === '2',
  )

  // 5. Trainer 1 verschiebt sein Training um 1 h → Platz zieht mit (geteilt mit T2, max. 3) → klappt
  await t1.reload()
  await t1.waitForTimeout(1500)
  const card = t1.locator('li').filter({ hasText: '17:00–18:30 · U11' })
  await card.getByRole('button', { name: /bearbeiten/i }).click()
  d = dlg(t1)
  await d.getByLabel('Beginn').fill('18:00')
  await d.getByLabel('Ende (optional)').fill('19:30')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Verschieben: Platzbuchung jetzt 18:00–19:30',
    q(
      "select start_time||'-'||end_time from field_bookings where date='2026-12-29' and team_id='30000000-0000-0000-0000-000000000011'",
    ) === '18:00:00-19:30:00',
  )

  // 6. Admin sperrt Moos Kunstrasen am 30.12. 17–20; Trainer 1 verschiebt Training dorthin → Ablehnung
  //    (belegte Plätze dürfen Trainer teilen, gesperrte nicht)
  q(
    "insert into field_bookings(field_id,date,start_time,end_time,team_id,kind,with_buffer) select f.id,'2026-12-30','17:00','20:00',null,'sperre',false from fields f join venues v on v.id=f.venue_id where v.name='Moos' and f.name='Kunstrasen'",
  )
  await t1.reload()
  await t1.waitForTimeout(1500)
  await t1
    .locator('li')
    .filter({ hasText: '18:00–19:30 · U11' })
    .getByRole('button', { name: /bearbeiten/i })
    .click()
  d = dlg(t1)
  await d.getByLabel('Datum').fill('2026-12-30')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Verschieben auf belegten Platz: klare Meldung',
    (await d.innerText()).includes('Termin nicht verschoben'),
  )
  ok(
    'Termin blieb am 29.12.',
    q(
      "select (starts_at at time zone 'Europe/Rome')::date from events where team_id='30000000-0000-0000-0000-000000000011' and type='training' and starts_at::date between '2026-12-29' and '2026-12-30'",
    ) === '2026-12-29',
  )
  await d.getByRole('button', { name: 'Abbrechen' }).click()

  // 7. Trainer 1 verschiebt das Auswärtsspiel um 1 h → Bus zieht mit
  await t1
    .locator('li')
    .filter({ hasText: 'gegen E2E Gegner ·' })
    .first()
    .getByRole('button', { name: /bearbeiten/i })
    .click()
  d = dlg(t1)
  await d.getByLabel('Beginn').fill('15:00')
  await d.getByLabel('Ende (optional)').fill('17:00')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Beide Busse ziehen mit (Abfahrt 13:00 → 14:00)',
    q(
      "select string_agg(to_char(t.depart_at at time zone 'Europe/Rome','HH24:MI'), ',') from bus_trips t join events e on e.id=t.event_id where e.opponent='E2E Gegner'",
    ) === '14:00,14:00',
  )

  // 8. Trainer 1 sieht bei U13-Terminen keinen Bearbeiten-Knopf
  await t1.locator('select:has(option[value=all])').selectOption('all')
  await t1.waitForTimeout(1200)
  const u13 = t1.locator('li').filter({ hasText: 'U13' }).filter({ hasText: '17:30' })
  ok(
    'Trainer 1: kein Bearbeiten bei U13',
    (await u13.count()) > 0 &&
      (await u13
        .first()
        .getByRole('button', { name: /bearbeiten/i })
        .count()) === 0,
  )

  // 9. Trainer 1 löscht das Training → Platzbuchung weg
  await t1
    .locator('li')
    .filter({ hasText: '18:00–19:30 · U11' })
    .getByRole('button', { name: /bearbeiten/i })
    .click()
  d = dlg(t1)
  await d.getByRole('button', { name: 'Termin löschen …' }).click()
  await d.getByRole('button', { name: 'Endgültig löschen' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Training gelöscht → Platz frei',
    q(
      "select count(*) from field_bookings where date='2026-12-29' and team_id='30000000-0000-0000-0000-000000000011'",
    ) === '0',
  )
  // 10. Spiel löschen → Bus frei
  await t1
    .locator('li')
    .filter({ hasText: 'gegen E2E Gegner ·' })
    .first()
    .getByRole('button', { name: /bearbeiten/i })
    .click()
  d = dlg(t1)
  await d.getByRole('button', { name: 'Termin löschen …' }).click()
  await d.getByRole('button', { name: 'Endgültig löschen' }).click()
  await t1.waitForTimeout(1500)
  ok(
    'Spiel gelöscht → Bus frei',
    q(
      "select count(*) from bus_trips t join events e on e.id=t.event_id where e.opponent='E2E Gegner'",
    ) === '0',
  )

  console.log(fails ? `${fails} FEHLER` : 'ALLES OK')
  await b.close()
})().catch(async (e) => {
  console.error('ABBRUCH', e.message.split('\n').slice(0, 4).join(' | '))
  process.exit(1)
})
