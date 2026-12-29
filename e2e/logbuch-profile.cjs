// Logbuch, Profil löschen, Rollen Co-Trainer/Betreuer. Voraussetzung: frische lokale DB mit
// laufender Edge Function manage-user. Optional SHOTS=<Ordner> für Bildschirmfotos.
const { chromium } = require('playwright')
const { execFileSync } = require('child_process')
const D = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
const q = (s) => execFileSync('psql', [D, '-Atc', s]).toString().trim()
let fails = 0
const ok = (n, c) => {
  if (!c) fails++
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + n)
}
async function login(b, viewport, user, password) {
  const p = await (await b.newContext({ viewport, deviceScaleFactor: 2 })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill(user)
  await p.getByLabel(/^Passwort/).fill(password)
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForURL((u) => !u.pathname.includes('login'))
  return p
}
const shot = (p, name) =>
  process.env.SHOTS && p.screenshot({ path: `${process.env.SHOTS}/${name}.png` })
;(async () => {
  const b = await chromium.launch()
  const desktop = { width: 1100, height: 900 }
  const phone = { width: 390, height: 844 }
  const a = await login(b, desktop, 'admin@example.test', 'test1234')
  await a.goto('http://localhost:5173/admin/trainer')

  // Betreuer anlegen
  await a.getByRole('button', { name: '+ Neues Profil' }).click()
  await a.getByLabel('Name', { exact: true }).fill('Bea Betreuerin')
  await a.getByLabel('Benutzername').fill('bea.test')
  await a.getByLabel(/^Passwort/).fill('geheim12345')
  await a
    .locator('form')
    .getByLabel(/^Rolle/)
    .selectOption({ label: 'Betreuer' })
  await a.getByLabel('U11').check()
  await a.getByRole('button', { name: 'Profil anlegen' }).click()
  await a.getByText('wurde angelegt').waitFor()
  const row = a.locator('li').filter({ hasText: 'Bea Betreuerin' })
  ok('Liste zeigt Rolle Betreuer', await row.getByText('Betreuer · U11').isVisible())

  // Betreuerin arbeitet mit ihrer Mannschaft (gleiche Rechte wie Trainer)
  q(
    "insert into events (id, team_id, type, starts_at) values ('e2e00000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000011', 'training', now() - interval '1 hour')",
  )
  const p = await login(b, phone, 'bea.test', 'geheim12345')
  await p.goto('http://localhost:5173/anwesenheit/termin/e2e00000-0000-0000-0000-000000000001')
  await p.getByRole('button', { name: 'Alle anwesend' }).click()
  await p.getByRole('button', { name: 'Alle abwesend' }).waitFor()
  await p.waitForTimeout(800)
  ok(
    'Betreuerin trägt Präsenzen ein',
    q("select count(*) from attendance where event_id = 'e2e00000-0000-0000-0000-000000000001'") !==
      '0',
  )
  await p.goto('http://localhost:5173/admin/logbuch')
  await p.waitForTimeout(1000)
  ok(
    'Betreuerin sieht kein Logbuch',
    !(await p.getByRole('heading', { name: 'Logbuch' }).isVisible()),
  )

  // Rolle ändern
  await row.getByRole('button', { name: /Bea/ }).click()
  await row.getByLabel(/^Rolle von/).selectOption({ label: 'Co-Trainer' })
  await a.getByText('Co-Trainer · U11').waitFor()
  await shot(a, 'benutzer-loeschen')

  // Löschen: abbrechen, dann bestätigen
  ok(
    'eigenes Profil ohne Löschen',
    await (async () => {
      const me = a.locator('li').filter({ hasText: 'Anton Admin' })
      await me.getByRole('button', { name: /Anton/ }).click()
      const n = await me.getByRole('button', { name: /löschen/ }).count()
      await me.getByRole('button', { name: /Anton/ }).click()
      return n === 0
    })(),
  )
  a.once('dialog', (d) => d.dismiss())
  await row.getByRole('button', { name: /Profil löschen/ }).click()
  ok(
    'Abbrechen löscht nicht',
    q("select count(*) from profiles where username = 'bea.test'") === '1',
  )
  a.once('dialog', (d) => d.accept())
  await row.getByRole('button', { name: /Profil löschen/ }).click()
  await a.getByText('Profil „Bea Betreuerin“ wurde gelöscht.').waitFor()
  ok('Profil ist weg', q("select count(*) from profiles where username = 'bea.test'") === '0')
  await row.waitFor({ state: 'detached' })
  ok(
    'Präsenzen bleiben',
    q("select count(*) from attendance where event_id = 'e2e00000-0000-0000-0000-000000000001'") !==
      '0',
  )

  // Logbuch
  await a.goto('http://localhost:5173/admin')
  await a.getByRole('link', { name: /^Logbuch/ }).click()
  for (const text of [
    'Profil angelegt: Bea Betreuerin (Betreuer)',
    'Profil geändert: Bea Betreuerin',
    'Profil gelöscht: Bea Betreuerin',
    /^Präsenz eingetragen: Training U11/,
  ])
    ok(
      `Logbuch: ${text}`,
      await a
        .getByText(text)
        .waitFor()
        .then(
          () => true,
          () => false,
        ),
    )
  ok('Logbuch: Anmeldungen', (await a.getByText('Angemeldet', { exact: true }).count()) >= 2)
  await a.locator('li').filter({ hasText: 'Präsenz eingetragen' }).getByText('Einzelheiten').click()
  await shot(a, 'logbuch')
  await a.getByLabel('Bereich').selectOption({ label: 'Präsenzen' })
  await a.getByText('Profil gelöscht: Bea Betreuerin').waitFor({ state: 'detached' })
  ok('Filter Bereich', await a.getByText(/^Präsenz eingetragen/).isVisible())
  await a.getByLabel('Bereich').selectOption({ label: 'Alle' })
  await a.getByLabel('Person').selectOption({ label: 'Toni Testtrainer' })
  ok(
    'Filter Person',
    await a
      .getByText('Keine Aktivitäten für diese Auswahl.')
      .waitFor()
      .then(
        () => true,
        () => false,
      ),
  )
  await a.getByLabel('Person').selectOption({ label: 'Alle' })
  await a.getByLabel('Suche').fill('gelöscht')
  await a.getByText(/^Präsenz eingetragen/).waitFor({ state: 'detached' })
  ok('Suche', await a.getByText('Profil gelöscht: Bea Betreuerin').isVisible())

  // Nachladen
  q(
    "insert into activity_log (user_name, area, action, summary, at) select 'Test', 'termine', 'insert', 'Seite ' || g, now() - interval '2 days' - g * interval '1 minute' from generate_series(1, 70) g",
  )
  await a.getByLabel('Suche').fill('Seite')
  await a.getByText('Seite 50', { exact: true }).waitFor()
  await a.getByRole('button', { name: 'Ältere anzeigen' }).click()
  ok(
    'Ältere anzeigen',
    await a
      .getByText('Seite 70', { exact: true })
      .waitFor()
      .then(
        () => true,
        () => false,
      ),
  )
  q("delete from activity_log where user_name = 'Test'")

  // Handy-Ansicht
  const m = await login(b, phone, 'admin@example.test', 'test1234')
  await m.goto('http://localhost:5173/admin/logbuch')
  await m.getByText(/^Präsenz eingetragen/).waitFor()
  ok(
    'Handy: kein seitliches Scrollen',
    await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  )
  await shot(m, 'logbuch-handy')
  await b.close()
  console.log(fails ? `${fails} FEHLER` : 'alle OK')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('ABBRUCH', e.message)
  process.exit(1)
})
