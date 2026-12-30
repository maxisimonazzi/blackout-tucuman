import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  bestStars,
  bestKey,
  starsKey,
  recordKey,
  newRun,
  initialRun,
  key,
  readSaved,
  scenario,
  variantOf,
  finishRecord,
  saveClosing,
} from '../src/campaign'
import { exportCampaign, previewImport } from '../src/saves/archive'
import { createSaveGuard } from '../src/saves/guard'
import { storageWrite, storageRead } from '../src/saves/storage'

function memory() {
  const data = new Map<string, string>()
  let fail = ''
  let unreadable = ''
  const storage = {
    getItem(k: string) {
      if (k === unreadable) throw Error('storage unavailable')
      return data.get(k) ?? null
    },
    removeItem: (k: string) => data.delete(k),
    setItem(k: string, v: string) {
      if (fail === k) {
        fail = ''
        throw Error('quota')
      }
      data.set(k, v)
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage })
  Object.defineProperty(globalThis, 'location', { configurable: true, value: { search: '' } })
  return {
    data,
    blockRead: (k: string) => {
      unreadable = 'blackout.' + k
    },
    failNext: (k: string) => {
      fail = 'blackout.' + k
    },
  }
}
function saved(chapter = 0, seed = 77) {
  const run = newRun(chapter, 'normal', true, seed)
  const { engine, fresh } = scenario(run)
  const g = engine.step(fresh())
  return { run, readId: 0, radioRead: 0, raw: engine.save(g) }
}

test('las estrellas de la v4.3 se conservan en el histórico sin asignarles una categoría inventada', () => {
  memory()
  const normal = newRun(0, 'normal', true)
  storageWrite(starsKey(0), '3')
  assert.equal(bestStars(0), 3)
  assert.equal(bestStars(0, normal), 0)
  storageWrite(starsKey(0, normal), '2')
  assert.equal(bestStars(0, newRun(0, 'brava', true)), 0)
  assert.equal(bestStars(0, newRun(0, 'normal', false)), 0)
  assert.equal(bestStars(0, normal), 2)
  assert.equal(bestStars(0), 3)
})
test('portada respeta el guardado, el siguiente episodio y una petición explícita', () => {
  memory()
  const { run } = saved()
  const end = finishRecord(scenario(run).fresh(), 85)
  storageWrite('recent', JSON.stringify(run))
  storageWrite(recordKey(0), JSON.stringify(end))
  assert.equal(initialRun().chapter, 1)
  assert.deepEqual(initialRun().handoff, end)
  storageWrite(key(1), JSON.stringify(saved(1, 88)))
  assert.equal(initialRun().seed, 88)
  location.search = '?episodio=' + end.episode
  assert.equal(initialRun().chapter, 0)
  location.search = ''
  storageWrite(key(0), JSON.stringify(saved(0, 100)))
  assert.equal(initialRun().seed, 100)
})
test('la portada ignora preferencias dañadas y mantiene la categoría de la última guardia', () => {
  memory()
  const recent = newRun(1, 'brava', true, 91)
  storageWrite('recent', JSON.stringify(recent))
  storageWrite('campaign.settings', JSON.stringify({ difficulty: ['normal'], advanced: 'false' }))
  const run = initialRun()
  assert.equal(run.difficulty, 'brava')
  assert.equal(run.advanced, true)
})
test('otra variante conserva la categoría y el relevo aunque el sorteo repita la semilla', () => {
  memory()
  const original = {
    ...newRun(1, 'brava', true, 999999),
    handoff: finishRecord(scenario(saved().run).fresh(), 55),
  }
  const random = Math.random
  try {
    Math.random = () => 0.9999999
    const next = variantOf(original)
    assert.notEqual(next.seed, original.seed)
    assert.deepEqual({ ...next, seed: original.seed }, original)
  } finally {
    Math.random = random
  }
})
test('dos pestañas con la misma guardia no se pisan, incluso cuando la primera guarda al salir', () => {
  memory()
  let failures = 0
  const a = createSaveGuard(key(0), () => {
    failures++
  })
  const b = createSaveGuard(key(0), () => {
    failures++
  })
  assert.ok(a.write(saved(0, 1)))
  assert.equal(b.write(saved(0, 2)), false)
  assert.equal(b.write(saved(0, 3)), false)
  assert.equal(failures, 1)
  assert.equal(readSaved(0)?.run.seed, 1)
  const c = createSaveGuard(key(0), () => {
    failures++
  })
  assert.ok(c.write(saved(0, 42)))
  assert.equal(a.write(saved(0, 99)), false)
  assert.equal(readSaved(0)?.run.seed, 42)
})
test('una importación frena la escritura anterior aunque todavía no haya llegado el aviso de otra pestaña', () => {
  memory()
  const turn = saved()
  storageWrite(key(0), JSON.stringify(turn))
  let conflicts = 0
  const guard = createSaveGuard(key(0), () => {
    conflicts++
  })
  const copy = exportCampaign()
  previewImport(copy).restore()
  assert.equal(guard.write(saved(0, 42)), false)
  assert.equal(guard.check(), false)
  assert.equal(conflicts, 1)
  assert.deepEqual(readSaved(0), turn)
})
test('la copia transporta el turno sin el identificador local, incluso al importar archivos anteriores', () => {
  memory()
  const turn = saved()
  const guard = createSaveGuard(key(0), () => assert.fail('No hay otra pestaña'))
  assert.ok(guard.write(turn))
  const archive = JSON.parse(exportCampaign())
  assert.deepEqual(JSON.parse(archive.entries[key(0)]), turn)
  archive.entries[key(0)] = JSON.stringify({ ...turn, tab: 'anterior' })
  storageWrite(key(0), null)
  previewImport(JSON.stringify(archive)).restore()
  assert.deepEqual(readSaved(0), turn)
})
test('copia completa de seis guardias, reemplazo confirmado y ajustes privados fuera del archivo', () => {
  const { data } = memory()
  for (let i = 0; i < 6; i++) storageWrite(key(i), JSON.stringify(saved(i)))
  storageWrite('vero.voice', 'off')
  storageWrite(starsKey(2), '3')
  const raw = exportCampaign()
  assert.ok(!raw.includes('vero.voice'))
  data.clear()
  storageWrite('vero.voice', 'on')
  const info = previewImport(raw)
  assert.equal(info.active, 6)
  assert.equal(readSaved(3), undefined)
  info.restore()
  assert.equal(storageRead('vero.voice'), 'on')
  assert.equal(bestStars(2), 3)
  for (let i = 0; i < 6; i++) assert.deepEqual(readSaved(i), saved(i))
})
test('no se importan claves arbitrarias, partidas manipuladas, formatos desconocidos ni copias vacías', () => {
  memory()
  const sample = saved()
  storageWrite(key(0), JSON.stringify(sample))
  const archive = JSON.parse(exportCampaign())
  for (const entries of [
    {},
    { 'vero.voice': 'off' },
    { [key(1)]: JSON.stringify(sample) },
    { [key(0)]: JSON.stringify({ ...sample, raw: '{}' }) },
    { [key(0)]: JSON.stringify({ ...sample, radioRead: 123456 }) },
    { [starsKey(0)]: '4' },
    JSON.parse('{"__proto__":"x"}'),
  ])
    assert.throws(() => previewImport(JSON.stringify({ ...archive, entries })))
  assert.throws(() => previewImport(JSON.stringify({ ...archive, version: 2 })))
  assert.throws(() => previewImport('no es JSON'))
  assert.deepEqual(readSaved(0), sample)
})
test('una lectura fallida impide exportar una copia parcial o reemplazar progreso que no se pudo leer', () => {
  const { blockRead, data } = memory()
  storageWrite(key(0), JSON.stringify(saved()))
  const copy = exportCampaign()
  storageWrite(key(1), JSON.stringify(saved(1)))
  const before = new Map(data)
  const preview = previewImport(copy)
  blockRead(key(1))
  assert.throws(exportCampaign, /leer/)
  assert.throws(() => previewImport(copy), /leer/)
  assert.throws(() => preview.restore(), /leer/)
  assert.deepEqual(data, before)
})
test('rechaza la confirmación tardía y revierte un fallo de escritura', () => {
  const { failNext } = memory()
  storageWrite(key(2), JSON.stringify(saved(2)))
  const raw = exportCampaign()
  storageWrite(key(2), null)
  const preview = previewImport(raw)
  storageWrite(key(0), JSON.stringify(saved()))
  assert.throws(() => preview.restore(), /cambió/)
  const again = previewImport(raw)
  failNext(key(2))
  assert.throws(() => again.restore(), /conservó/)
  assert.equal(readSaved(2), undefined)
  assert.deepEqual(readSaved(0), saved())
})

test('un fallo al guardar las estrellas revierte el informe y la marca sin retirar el turno', () => {
  const { data, failNext } = memory()
  const turn = saved()
  const { run } = turn
  storageWrite(key(0), JSON.stringify(turn))
  storageWrite(bestKey(run), '41')
  storageWrite(starsKey(0), '3')
  const before = new Map(data)
  const record = finishRecord(scenario(run).fresh(), 73)
  failNext(starsKey(0, run))
  assert.throws(() => saveClosing(run, record, 73, 2), /conservó/)
  assert.deepEqual(data, before)
  saveClosing(run, record, 73, 2)
  assert.equal(readSaved(0), undefined)
  assert.equal(storageRead(bestKey(run)), '73')
  assert.equal(bestStars(0, run), 2)
  assert.equal(bestStars(0), 3)
})
