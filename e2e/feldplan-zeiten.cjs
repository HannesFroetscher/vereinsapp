// Feldplan: Raster täglich ab 9:00, beim Öffnen steht 16:00 ganz links (Handy und PC),
// nach links und rechts scrollbar. Voraussetzung: frische lokale DB.
const { chromium } = require('playwright')
let fails = 0
const ok = (n, c, extra = '') => {
  if (!c) fails++
  console.log((c ? 'OK  ' : 'FAIL') + ' ' + n + (c ? '' : ' ' + extra))
}
;(async () => {
  const b = await chromium.launch()
  for (const [name, viewport] of [
    ['Handy', { width: 390, height: 844 }],
    ['PC', { width: 1280, height: 900 }],
  ]) {
    const p = await (await b.newContext({ viewport })).newPage()
    p.setDefaultTimeout(8000)
    await p.goto('http://localhost:5173/login')
    await p.getByLabel(/Benutzername oder E-Mail/).fill('trainer1@example.test')
    await p.getByLabel(/^Passwort/).fill('test1234')
    await p.getByRole('button', { name: /anmelden/i }).click()
    await p.waitForTimeout(2000)
    await p.goto('http://localhost:5173/felder?datum=2026-12-29')
    const grid = p.locator('#tag-2026-12-29 [role=grid]').first()
    await grid.waitFor()
    await p.waitForTimeout(500)
    const head = grid.locator('> div').first()
    const labels = await head.locator('.grid > div').allInnerTexts()
    ok(`${name}: Di. beginnt um 9.00`, labels[0] === '09.00', labels[0])
    const sat = await p
      .locator('#tag-2027-01-02 [role=grid] > div')
      .first()
      .locator('.grid > div')
      .first()
      .innerText()
    ok(`${name}: Sa. beginnt um 9.00`, sat === '09.00', sat)
    const scroller = grid.locator('..')
    const sticky = await head.locator('> div').first().boundingBox()
    const at16 = await head.locator('.grid > div', { hasText: /^16\.00$/ }).boundingBox()
    const diff = Math.abs(at16.x - (sticky.x + sticky.width))
    ok(`${name}: 16.00 steht beim Öffnen ganz links`, diff < 4, `Abstand ${diff}px`)
    await scroller.evaluate((el) => (el.scrollLeft = 0))
    const nine = await head.locator('.grid > div', { hasText: /^09\.00$/ }).boundingBox()
    ok(`${name}: nach links bis 9.00 scrollbar`, Math.abs(nine.x - (sticky.x + sticky.width)) < 4)
    await scroller.evaluate((el) => (el.scrollLeft = el.scrollWidth))
    const late = await head.locator('.grid > div', { hasText: /^20\.30$/ }).boundingBox()
    ok(`${name}: nach rechts bis 21 Uhr scrollbar`, late.x + late.width <= viewport.width)
    if (process.env.SHOT_DIR && name === 'Handy') {
      await scroller.evaluate((el) => el.scrollIntoView())
      await p.goto('http://localhost:5173/felder?datum=2026-12-29')
      await grid.waitFor()
      await p.waitForTimeout(800)
      await p.screenshot({ path: process.env.SHOT_DIR + '/feldplan-16uhr.png' })
    }
  }
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'alle OK')
})().catch((e) => {
  console.log('ABBRUCH', e.message)
  process.exit(1)
})
