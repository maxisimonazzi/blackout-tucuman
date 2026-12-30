import { chromium } from 'playwright'
import { check45 } from './ui45.mjs'
import { checkPress } from './press.mjs'
import { checkPages } from './pages.mjs'
import { checkCover, watchPolicy } from './cover.mjs'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { scenario, newRun, key, starsKey, bestKey, recordKey } from '../src/campaign.ts'

const chrome =
  process.env.BLACKOUT_CHROME ||
  (!process.env.GITHUB_ACTIONS &&
    ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) =>
      existsSync(p),
    ))
const browser = await chromium.launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}) })
const url = pathToFileURL(resolve(process.argv[2] || 'Jugar.html')).href
const errors = []
const start = async (width) => {
  const context = await browser.newContext({
    viewport: { width, height: width < 700 ? 812 : 850 },
    isMobile: width < 700,
    hasTouch: width < 700,
    offline: true,
  })
  context.setDefaultTimeout(45000)
  watchPolicy(context, errors)
  context.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  const page = await context.newPage()
  await page.goto(url)
  await page.locator('.begin:enabled').waitFor()
  return page
}
const progress = async (page) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem('blackout.' + k)), key(0))
const menu = async (p) => {
  await p.locator('[aria-label="Ajustes"]').click()
  await p.locator('[data-backup]').click()
}
const active = async (p) => p.locator('[aria-label="Menú de guardia"]').waitFor()
const shot = async (p, name) => {
  if (process.env.BLACKOUT_SHOTS) {
    await p.mouse.move(1, 1)
    await p.waitForTimeout(400)
    await p.screenshot({ path: resolve(process.env.BLACKOUT_SHOTS, name + '.png') })
  }
}
async function playAndExport() {
  const p = await start(390)
  await checkCover(p)
  await p.locator('.fiction-note').click()
  await p.getByText(/sus respectivos titulares/).waitFor()
  await p.keyboard.press('Escape')
  await p.locator('.begin').click()
  await p.locator('[data-coach-dismiss]').click()
  await active(p)
  await p.locator('[data-advance]').click()
  await p.locator('[data-stop]').waitFor()
  await shot(p, 'v44-avance')
  await p.keyboard.press('r')
  await p.locator('.bo-log[open]').waitFor()
  const filters = p.locator('.radio-filter .bo-tab')
  await filters.last().click()
  assert.equal(await filters.last().getAttribute('aria-pressed'), 'true')
  await shot(p, 'v44-radio')
  await filters.first().click()
  assert.equal(await filters.first().getAttribute('aria-pressed'), 'true')
  await p.keyboard.press('Escape')
  await p.locator('[aria-label="Menú de guardia"]').click()
  await p.locator('[data-backup]').click()
  const file = p.waitForEvent('download')
  await p.locator('[data-export]').click()
  const json = await readFile(await (await file).path(), 'utf8')
  const save = await progress(p)
  assert.equal(JSON.parse(JSON.parse(json).entries[key(0)]).raw, save.raw)
  await p.keyboard.press('Escape')
  await p.keyboard.press('Escape')
  const other = await p.context().newPage()
  await other.goto(url)
  await other.locator('.begin:enabled').click()
  await active(other)
  await p.locator('.conflict-cover').waitFor()
  const winner = await progress(other)
  assert.notEqual(winner.tab, save.tab)
  await p.close()
  assert.deepEqual(await progress(other), winner)
  await other.context().close()
  return { json, save }
}
async function importProgress({ json, save }) {
  const p = await start(1366)
  await p.locator('.choose-story').click()
  await p.getByRole('button', { name: 'Brava', exact: true }).click()
  await p.locator('.cp-options button').filter({ hasText: 'Avanzado' }).click()
  const stamp = await p.locator('[data-division]').textContent()
  assert.match(stamp, /Brava · Avanzado/)
  await shot(p, 'v44-campana')
  await p.keyboard.press('Escape')
  await menu(p)
  const upload = (raw) =>
    p
      .locator('input[type=file]')
      .setInputFiles({ name: 'guardia.json', mimeType: 'application/json', buffer: Buffer.from(raw) })
  await upload('{"roto":true}')
  await p.getByText(/Copia inválida/).waitFor()
  assert.equal(await progress(p), null)
  await upload(json)
  await p.locator('[data-import-confirm]').waitFor()
  assert.equal(await progress(p), null)
  await shot(p, 'v44-importar')
  await Promise.all([p.waitForEvent('load'), p.locator('[data-apply-import]').click()])
  await p.locator('.begin:enabled').waitFor()
  assert.equal((await progress(p)).raw, save.raw)
  await p.locator('.begin').click()
  await active(p)
  assert.equal(JSON.parse((await progress(p)).raw).minute, JSON.parse(save.raw).minute)
  await p.context().close()
}
async function closing() {
  const p = await start(1366)
  const run = newRun(0, 'normal', false, 91)
  const { engine, fresh, story } = scenario(run)
  let g = fresh()
  while (g.minute < story.duration - 1) {
    if (g.decision) g = engine.order(g, { type: 'choice', id: g.decision.options[0].id })
    else g = engine.step(g)
  }
  const saved = JSON.stringify({ run, raw: engine.save(g), readId: 0 })
  const finishTurn = async (page) => {
    await page.evaluate(
      ([slot, save, run]) => {
        localStorage.setItem('blackout.recent', JSON.stringify(run))
        localStorage.setItem('blackout.' + slot, save)
        localStorage.setItem('blackout.vero.pause', 'off')
      },
      [key(0), saved, run],
    )
    await page.reload()
    await page.locator('.begin:enabled').click()
    await page.locator('[aria-label="Reanudar"]').click()
    await page.locator('dialog.bo-report[open]').waitFor()
  }
  await finishTurn(p)
  await p.locator('[data-assignment]').waitFor()
  await shot(p, 'v44-cierre')
  assert.equal(await p.evaluate((k) => localStorage.getItem('blackout.' + k), starsKey(0, run)), '1')
  await p.locator('[data-same]').click()
  await active(p)
  assert.equal((await progress(p)).run.seed, run.seed)
  await p.context().close()
  const q = await start(1366)
  await finishTurn(q)
  await q.locator('[data-variant]').click()
  await active(q)
  assert.notEqual((await progress(q)).run.seed, run.seed)
  await q.context().close()

  const limited = await start(1366)
  await limited.addInitScript(
    (scoreKey) => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (name, value) {
        if (name === scoreKey) throw new DOMException('Sin espacio', 'QuotaExceededError')
        write.call(this, name, value)
      }
    },
    'blackout.' + bestKey(run),
  )
  await finishTurn(limited)
  assert.equal((await progress(limited))?.raw, engine.save(g), 'Se perdió el guardado al fallar el cierre')
  assert.equal(await limited.evaluate((k) => localStorage.getItem('blackout.' + k), recordKey(0)), null)
  await limited.locator('dialog.bo-report [role="alert"]').waitFor()
  await limited.context().close()
}
try {
  const copy = await playAndExport()
  console.log('OK · radio, avance, exportación y dos pestañas')
  await importProgress(copy)
  console.log('OK · rechazo de archivo inválido, importación y reanudación sin conexión')
  await closing()
  console.log('OK · cierre, estrellas, repetición y variante')
  await check45(start, shot)
  console.log('OK · acciones visibles, controles táctiles, grupo móvil, Brava y ensayo de Vero')
  await checkPress(start, shot)
  console.log('OK · siglas, tres rondas de entrevistas, comprobante y archivo real')
  if (!process.argv[2]) await checkPages(browser)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
