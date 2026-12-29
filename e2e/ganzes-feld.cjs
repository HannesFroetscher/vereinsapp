// Spiele auf ganzem Feld durch Trainer: Feldplan und „+ Termin“, fest (offene Woche) und Wunsch,
// Termin bearbeiten, eine Feldanfrage je Spiel, eine Mitteilung.
// Voraussetzung: frische lokale DB. Woche 2026-12-28 offen, 2027-01-11 geschlossen.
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
const shot = (p, name) =>
  process.env.SHOT_DIR && p.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` })
const on = (date) =>
  q(
    `select string_agg(f.name||' '||b.kind||' '||b.is_request, ', ' order by f.sort_order) from field_bookings b join fields f on f.id=b.field_id where b.team_id='${U13}' and b.date='${date}'`,
  )
const events = (date) =>
  q(
    `select count(*) from events where team_id='${U13}' and type='meisterschaft' and (starts_at at time zone 'Europe/Rome')::date='${date}'`,
  )
;(async () => {
  q("insert into field_open_weeks(week_start) values ('2026-12-28') on conflict do nothing")
  q("delete from field_open_weeks where week_start = '2027-01-11'")
  // Reste eines früheren Laufs entfernen
  q(
    `delete from events where team_id='${U13}' and type='meisterschaft' and starts_at > '2027-01-01'`,
  )
  q('delete from notifications')
  const b = await chromium.launch()
  const login = async (u) => {
    const p = await (
      await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
    ).newPage()
    p.setDefaultTimeout(8000)
    p.on('dialog', (d) => d.accept())
    await p.goto('http://localhost:5173/login')
    await p.getByLabel(/Benutzername oder E-Mail/).fill(u)
    await p.getByLabel(/^Passwort/).fill('test1234')
    await p.getByRole('button', { name: /anmelden/i }).click()
    await p.waitForURL((u) => !u.pathname.startsWith('/login'))
    return p
  }
  const [t, ad] = await Promise.all([login('trainer2@example.test'), login('admin@example.test')])
  const dlg = (p) => p.getByRole('dialog')
  const gone = (p) => dlg(p).waitFor({ state: 'detached' })
  const book = async (date, cell) => {
    await t.goto(`http://localhost:5173/felder?datum=${date}`)
    await t.locator(`#tag-${date}`).getByRole('button', { name: cell }).click()
    await dlg(t).getByLabel(/^Art/).selectOption('spiel')
    return dlg(t)
  }

  // 1. Feldplan, offene Woche: ganzes Feld vorausgewählt → beide Hälften fest, ein Termin
  let d = await book('2027-01-02', 'Kunstrasen Nord 15:00')
  const whole = d.getByRole('checkbox', { name: /Ganzes Feld/ })
  ok('Ganzes Feld vorausgewählt (U13 braucht ganzes Feld)', await whole.isChecked())
  await shot(t, 'ganzes-feld-buchen')
  await d.getByRole('button', { name: 'Buchen' }).click()
  await gone(t)
  ok(
    'Feldplan offen: beide Hälften fest',
    on('2027-01-02') === 'Kunstrasen Nord spiel false, Kunstrasen Süd spiel false',
    on('2027-01-02'),
  )
  ok('… mit einem Termin', events('2027-01-02') === '1')

  // 2. Trainer löscht das selbst gebuchte Spiel: beide Hälften und der Termin weg
  await t
    .locator('#tag-2027-01-02')
    .getByRole('button', { name: /^U13 · Spiel 15:00/ })
    .first()
    .click()
  ok(
    'Details nennen beide Hälften',
    await dlg(t).getByText('Mortin · Kunstrasen Nord + Mortin · Kunstrasen Süd').isVisible(),
  )
  await dlg(t).getByRole('button', { name: 'Löschen' }).click()
  await gone(t)
  ok('Löschen: beide Hälften und Termin weg', !on('2027-01-02') && events('2027-01-02') === '0')

  // 3. Feldplan, gesperrte Woche: ganzes Feld als Wunsch
  d = await book('2027-01-16', 'Naturrasen Süd 15:00')
  await d.getByRole('button', { name: 'Als Wunsch eintragen' }).click()
  await gone(t)
  ok(
    'Feldplan gesperrt: beide Hälften als Wunsch',
    on('2027-01-16') === 'Naturrasen Nord spiel true, Naturrasen Süd spiel true',
    on('2027-01-16'),
  )

  // 4. „+ Termin“: offene Woche fest, gesperrte Woche Wunsch
  const newGame = async (date) => {
    await t.goto('http://localhost:5173/kalender')
    await t.getByRole('button', { name: '+ Termin' }).click()
    const f = dlg(t)
    await f.getByLabel('Terminart').selectOption('meisterschaft')
    await f.getByLabel('Datum').fill(date)
    await f.getByLabel('Beginn').fill('10:00')
    await f.getByLabel('Ende (optional)').fill('12:00')
    await f.getByLabel('Heim / Auswärts').selectOption('heim')
    await f.getByLabel('Platz (optional)').selectOption({ label: 'Kunstrasen Süd' })
    await f.getByRole('checkbox', { name: /Ganzes Feld/ }).waitFor()
    return f
  }
  d = await newGame('2027-01-03')
  ok(
    'Termin: ganzes Feld vorausgewählt',
    await d.getByRole('checkbox', { name: /Ganzes Feld/ }).isChecked(),
  )
  await d.getByRole('button', { name: 'Speichern' }).click()
  await gone(t)
  ok(
    'Termin offen: beide Hälften fest',
    on('2027-01-03') === 'Kunstrasen Nord spiel false, Kunstrasen Süd spiel false',
    on('2027-01-03'),
  )
  d = await newGame('2027-01-17')
  await d.getByText(/noch nicht freigegeben/).waitFor()
  await d.getByRole('checkbox', { name: /Ganzes Feld/ }).scrollIntoViewIfNeeded()
  await shot(t, 'ganzes-feld-termin-wunsch')
  await d.getByRole('button', { name: 'Speichern' }).click()
  await d.getByText('Der Termin wurde gespeichert.').waitFor()
  ok(
    'Termin gesperrt: beide Hälften als Wunsch',
    on('2027-01-17') === 'Kunstrasen Nord spiel true, Kunstrasen Süd spiel true',
    on('2027-01-17'),
  )

  // 5. Admin: je Spiel eine Anfrage; ein Klick bestätigt bzw. lehnt beide Hälften ab
  await ad.goto('http://localhost:5173/felder?datum=2027-01-16')
  const card = ad.getByLabel('Feldanfragen', { exact: true })
  await card.waitFor()
  ok('Zwei Anfragen (nicht vier)', (await card.getByRole('listitem').count()) === 2)
  ok('Zähler am Feldplan: 2', (await ad.getByLabel('2 offene Feldanfragen').count()) > 0)
  await shot(ad, 'ganzes-feld-anfragen')
  await card.getByRole('button', { name: 'Wunsch U13 bestätigen' }).first().click()
  await ad.waitForFunction(
    () => document.querySelectorAll('[aria-label="Feldanfragen"] li').length === 1,
  )
  ok(
    'Ein Klick bestätigt beide Hälften',
    on('2027-01-16') === 'Naturrasen Nord spiel false, Naturrasen Süd spiel false',
    on('2027-01-16'),
  )
  await card.getByRole('button', { name: 'Ablehnen' }).click()
  await card.waitFor({ state: 'detached' })
  ok('Ablehnen entfernt beide, Termin bleibt', !on('2027-01-17') && events('2027-01-17') === '1')
  await t.goto('http://localhost:5173/')
  const notes = t.getByLabel('Mitteilungen', { exact: true })
  await notes.waitFor()
  ok(
    'Je eine Mitteilung',
    (await notes.getByText('Feldwunsch bestätigt').count()) === 1 &&
      (await notes.getByText('Feldwunsch abgelehnt').count()) === 1,
  )

  // 6. Termin bearbeiten: ganz → halb → anderer Platz ganz
  const edit = async () => {
    await t.goto('http://localhost:5173/kalender')
    await t.getByRole('button', { name: 'Nächster Monat' }).click()
    await t
      .locator('li')
      .filter({ hasText: '10:00–12:00 · U13' })
      .first()
      .getByRole('button', { name: 'Termin bearbeiten oder löschen' })
      .click()
    await dlg(t).getByLabel('Platz (optional)').waitFor()
    return dlg(t)
  }
  const save = async () => {
    await dlg(t).getByRole('button', { name: 'Speichern' }).click()
    await gone(t)
  }
  d = await edit()
  const box = d.getByRole('checkbox', { name: /Ganzes Feld/ })
  ok('Bearbeiten: Häkchen gesetzt', await box.isChecked())
  await box.uncheck()
  ok('Hinweis „braucht ganzes Feld“', await d.getByText(/braucht für Spiele/).isVisible())
  await save()
  ok('Nur noch eine Hälfte', /^Kunstrasen (Nord|Süd) spiel false$/.test(on('2027-01-03')))
  d = await edit()
  ok(
    'Bearbeiten: halbes Feld bleibt halb',
    !(await d.getByRole('checkbox', { name: /Ganzes Feld/ }).isChecked()),
  )
  await d.getByLabel('Platz (optional)').selectOption({ label: 'Naturrasen Nord' })
  await d.getByRole('checkbox', { name: /Ganzes Feld/ }).check()
  await save()
  ok(
    'Neuer Platz, ganzes Feld, fest',
    on('2027-01-03') === 'Naturrasen Nord spiel false, Naturrasen Süd spiel false',
    on('2027-01-03'),
  )

  await b.close()
  console.log(fails ? `${fails} FEHLER` : 'alle OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('ABBRUCH', e.message)
  process.exit(1)
})
