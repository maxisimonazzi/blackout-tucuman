import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { entidades } from '../src/content/tucuman/entidades.ts'

export async function checkPress(start, shot) {
  const p = await start(1366)
  p.setDefaultTimeout(15000)
  const directory = p.locator('[data-directory]')
  const checkDirectory = async () => {
    await directory.locator('summary').click()
    assert.equal(await directory.locator('svg[data-logo]').count(), 4)
    for (const [id, company] of Object.entries(entidades)) {
      const card = directory.locator('[data-entity="' + id + '"]')
      assert.equal(await card.locator('.meaning').textContent(), company.nombre.flat().join(''))
      assert.equal(await card.locator('strong').innerText(), id.toUpperCase())
      assert.ok((await card.innerText()).includes(company.lema))
    }
  }
  const fits = async () => {
    const clipped = await p.locator('.press-desk, .press-desk *').evaluateAll(nodes =>
      nodes.filter(n => n.clientWidth && n.scrollWidth > n.clientWidth + 2)
        .map(n => [n.className, n.clientWidth, n.scrollWidth])
    )
    assert.deepEqual(clipped, [])
  }

  await p.locator('.fiction-note').click()
  await checkDirectory()
  if (process.env.BLACKOUT_SHOTS) {
    await directory.screenshot({ path: resolve(process.env.BLACKOUT_SHOTS, 'v45-siglas.png') })
  }
  await p.keyboard.press('Escape')
  await p.locator('.begin:enabled').click()
  await p.locator('[data-coach-dismiss]').click()
  await p.locator('.phone-toggle:visible').first().click()
  await p.locator('.ps-nav [aria-label="Prensa"]').click()
  await p.locator('[data-desk="1"]').click()
  assert.equal(await p.locator('[data-interview]').count(), 7)
  await shot(p, 'v45-entrevistas')
  await p.setViewportSize({ width: 320, height: 620 })
  await checkDirectory()
  await fits()
  await directory.locator('summary').click()
  await p.locator('[data-interview="ersiesta"]').click()
  assert.equal(await p.locator('[data-ticket]').count(), 0)
  await p.locator('[data-entity="ersiesta"]').waitFor()
  await p.locator('.inside > .all').click()

  const companies = ['edeta', 'transnohay', 'transenero']
  for (const [i, paper] of ['hora', 'vereda', 'arde'].entries()) {
    const path = companies.slice(i).concat(companies.slice(0, i))
    await p.locator('[data-paper="' + paper + '"]').click()
    await p.locator('[data-interview="' + path[0] + '"]').click()
    for (const [j, id] of path.entries()) {
      await p.locator('[data-entity="' + id + '"]').waitFor()
      await fits()
      await p.locator('[data-follow="' + path[(j + 1) % 3] + '"]').click()
    }
    assert.equal(await p.locator('.record').count(), 3)
    await fits()
    if (paper === 'arde') await p.setViewportSize({ width: 390, height: 812 })
    await p.locator('[data-regulator]').click()
    const ticket = p.locator('[data-ticket]')
    await ticket.waitFor()
    const trail = await ticket.locator('li').allTextContents()
    assert.deepEqual(trail.map(line => line.split(' ')[1].replace('Derivado','').toLowerCase()), path)
    await fits()
    if (paper === 'arde') await shot(p, 'v45-ersiesta')
    await p.locator('[data-ask]').click()
    await p.locator('[data-all]').click()
    assert.equal(await p.locator('.exchange').count(), 4)
    await p.locator('.inside > .all').click()
  }
  await p.locator('[data-desk="2"]').click()
  assert.equal(await p.locator('.clip').count(), 9)
  assert.doesNotMatch(await p.locator('.clippings').innerText(), /\b(EDETA|TRANSNOHAY|TRANSENERO|ERSIESTA)\b/)
  await p.context().close()
}
