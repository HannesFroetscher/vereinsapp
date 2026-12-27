// Feldplan: Knopf „Heute“ springt in die aktuelle Woche und scrollt zum heutigen Tag.
// Voraussetzung: frische lokale DB.
const { chromium } = require('playwright')
let fails = 0
const ok = (n, c, extra = '') => {
  if (!c) fails++
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + n + (c ? '' : ' ' + extra))
}
;(async () => {
  const b = await chromium.launch()
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage()
  p.setDefaultTimeout(8000)
  await p.goto('http://localhost:5173/login')
  await p.getByLabel(/Benutzername oder E-Mail/).fill('trainer1@example.test')
  await p.getByLabel(/^Passwort/).fill('test1234')
  await p.getByRole('button', { name: /anmelden/i }).click()
  await p.waitForTimeout(2000)
  // oben im Bild, oder Seite ganz nach unten gescrollt (Sonntag ist der letzte Tag)
  const inView = async (box) =>
    !!box &&
    box.y >= -5 &&
    (box.y < 200 ||
      (await p.evaluate(
        () => window.scrollY + window.innerHeight >= document.body.scrollHeight - 2,
      )))
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Rome' }).format(new Date())
  await p.goto('http://localhost:5173/felder?datum=2027-03-10')
  await p.locator('#tag-2027-03-08').waitFor()
  await p.getByRole('button', { name: 'Heute' }).click()
  const sec = p.locator(`#tag-${today}`)
  await sec.waitFor()
  await p.waitForTimeout(800)
  ok('Heute: aktuelle Woche geladen', p.url().includes(`datum=${today}`), p.url())
  const box = await sec.boundingBox()
  ok('Heute: heutiger Tag oben im Bild', await inView(box), JSON.stringify(box))
  ok('Heutiger Tag markiert', await sec.locator('h2', { hasText: 'Heute' }).isVisible())
  // zweites Tippen (Datum schon heute) scrollt erneut hin
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.getByRole('button', { name: 'Heute' }).click()
  await p.waitForTimeout(600)
  const box2 = await sec.boundingBox()
  ok('Erneut „Heute“ scrollt wieder hin', await inView(box2), JSON.stringify(box2))
  if (process.env.SHOT_DIR)
    await p.screenshot({ path: process.env.SHOT_DIR + '/feldplan-heute.png' })
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'alle OK')
})().catch((e) => {
  console.log('ABBRUCH', e.message.split('\n')[0])
  process.exit(1)
})
