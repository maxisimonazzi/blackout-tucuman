import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { preview } from 'vite'
import { checkCover, watchPolicy } from './cover.mjs'

// Servir el dist ya compilado en una subcarpeta, igual que en Pages.
// Una sesión nueva impide que una caché anterior oculte archivos faltantes.
export async function checkPages(browser) {
  const base = '/blackout-tucuman/'
  const server = await preview({
    configFile: false,
    appType: 'mpa',
    base,
    preview: { host: '127.0.0.1', port: 0, open: false },
  })
  let context
  try {
    context = await browser.newContext({ viewport: { width: 1366, height: 840 } })
    const root = resolve('dist')
    const site = new URL(base, server.resolvedUrls.local[0]).href
    const assets = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
      .map((entry) => relative(root, resolve(entry.parentPath, entry.name)).replaceAll('\\', '/'))
      .sort()
    const page = await context.newPage()
    const errors = []
    watchPolicy(context, errors)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
    })
    assert.equal((await page.goto(site)).status(), 200)
    await page.locator('.begin:enabled').waitFor()
    if (process.env.BLACKOUT_PUBLIC_URL) {
      const target = new URL(process.env.BLACKOUT_PUBLIC_URL).href.replace(/\/?$/, '/')
      assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), target)
      assert.equal(
        await page.locator('meta[property="og:image"]').getAttribute('content'),
        target + 'compartir.png',
      )
    }

    // La caché puede existir vacía durante la instalación del service worker.
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 45000 })
    const cached = await page.evaluate(async () => {
      const { scope } = await navigator.serviceWorker.ready
      const [key] = (await caches.keys()).filter((id) => id.startsWith('blackout:' + scope + ':'))
      const cache = await caches.open(key)
      const files = (await cache.keys()).map(({ url }) => url.slice(scope.length)).sort()
      return { key, scope, files }
    })
    assert.equal(cached.scope, site)
    assert.deepEqual(cached.files, assets)
    const indicator = await checkCover(page)
    await page.locator('.begin:enabled').click()
    await page.locator('[data-coach-dismiss]').click()
    await page.locator('[data-vero-zone="sur"]').click()
    await page.locator('.mode-row').first().waitFor()
    await context.setOffline(true)
    await page.reload()
    await indicator.waitFor()
    await page.locator('.begin:enabled').filter({ hasText: 'Continuar guardia' }).click()
    await page.locator('[data-vero-zone="centro"]').waitFor()
    assert.equal(await page.locator('[data-vero-zone]').count(), 7)

    // El perfil es efímero. Aunque haya un worker activo, una copia incompleta no alcanza.
    await page.reload()
    await indicator.waitFor()
    // Simular una consulta sin respuesta del navegador y volver a consultar al recuperar el foco.
    await page.evaluate(() => {
      const worker = navigator.serviceWorker.controller
      worker.postMessage = () => {}
      try {
        window.dispatchEvent(new Event('focus'))
      } finally {
        delete worker.postMessage
      }
    })
    await indicator.waitFor({ state: 'hidden', timeout: 7500 })
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await indicator.waitFor()
    const removed = await page.evaluate(async (key) => {
      const deleted = await (await caches.open(key)).delete('./fm-1.mp3')
      window.dispatchEvent(new Event('focus'))
      return deleted
    }, cached.key)
    assert.equal(removed, true)
    await indicator.waitFor({ state: 'hidden' })
    assert.deepEqual(errors, [])
    console.log(
      'OK · Pages, ' + assets.length + ' recursos, reanudación sin conexión y aviso de disponibilidad',
    )
  } finally {
    try {
      await context?.close()
    } finally {
      await server.close()
    }
  }
}
