import assert from 'node:assert/strict'

export function watchPolicy(context, errors) {
  context.on('console', (message) => {
    if (message.type() === 'error' && /content security policy/i.test(message.text()))
      errors.push(message.text().slice(0, 250))
  })
}

export async function checkCover(page) {
  const policy = await page.evaluate(
    () => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content,
  )
  assert.ok(policy, 'Falta la política de recursos en la edición compilada')
  const directives = policy.split(';').map((rule) => rule.trim())
  assert.ok(directives.includes("default-src 'none'"))
  if (page.url().startsWith('file:')) {
    assert.ok(directives.includes("connect-src 'none'"))
    assert.match(
      directives.find((rule) => rule.startsWith('script-src ')),
      /^script-src( 'sha256-[\w+/]+='){2}$/,
    )
  } else {
    assert.ok(directives.includes("connect-src 'self'"))
    assert.ok(directives.includes("script-src 'self'"))
  }
  const indicator = page.locator('.offline-ready')
  await indicator.waitFor()
  assert.equal(await indicator.innerText(), 'Disponible sin conexión')
  const signature = page.getByRole('link', { name: 'Desarrollado por Maxi Simonazzi' })
  assert.equal(await signature.getAttribute('href'), 'https://maxisimonazzi.com.ar/')
  assert.equal(await signature.getAttribute('target'), '_blank')
  assert.ok(
    await signature.evaluate(
      (link) => link.relList.contains('noopener') && link.relList.contains('noreferrer'),
    ),
  )
  await signature.click({ trial: true })
  return indicator
}
