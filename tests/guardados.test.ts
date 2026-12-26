import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { scenario, type Run } from '../src/campaign'
import { city, story } from '../src/content'
import { createEngine, type Game, type Story } from '../src/core'
import { DEFICIT_GRACE } from '../src/core/model'
import { tucumanTeams } from '../src/core/tucumanTeams'
import { scripts } from '../src/family/scripts'

// Captura real obtenida con el motor de v4.1 antes de cambiar el esquema de guardado.
const file = new URL('./fixtures/guardado-v41.json', import.meta.url)
const sample = JSON.parse(readFileSync(file, 'utf8')) as { run: Run; game: unknown }
const raw = JSON.stringify(sample.game)
const advance = (e: ReturnType<typeof createEngine>, g: Game, minute: number) => {
  while (g.minute < minute) {
    if (g.decision) g = e.order(g, { type: 'choice', id: g.decision.options[0].id })
    g = e.step(g)
  }
  return g
}

test('v4.1 retoma un móvil en camino y un mensaje en cola tras corregir el guion', () => {
  const pack = scenario(sample.run)
  const fault = pack.story.events.find(e => e.type === 'fault' && e.zone === 'marcos')
  const chat = pack.story.events.find(e => e.type === 'message' && e.at === 72 && e.zone === 'marcos')
  assert.ok(fault?.type === 'fault' && chat?.type === 'message')
  fault.job += ' '
  chat.text = 'Nueva redacción en la vereda.'
  chat.from = 'Rocío'
  const e = pack.engine
  const g = e.load(raw)
  assert.ok(g)
  assert.equal(g.version, 2)
  assert.equal(g.minute, 72)
  assert.equal(g.stats.deficitMinutes, 0)
  assert.equal(g.stats.deficitExposure, 0)
  assert.equal(g.zones.marcos.fault?.job, fault.job)
  assert.equal(g.crews[0].end, 101)
  assert.equal(g.crisis!.queued.length, 1)
  const next = advance(e, g, 84)
  const arrived = next.messages.find(m => m.sentAt === 72)
  assert.equal(arrived?.from, chat.from)
  assert.equal(arrived?.text, chat.text)
  assert.equal(arrived?.minute, 84)
  assert.deepEqual(e.load(e.save(next)), next)
  assert.equal(advance(e, next, 101).zones.marcos.fault, null)
  fault.repair++
  assert.equal(e.load(raw), null)
})

test('El reclamo y los avisos de la cuadrilla usan la edición instalada y el plan original', () => {
  const claim = { at: 0, zone: 'oeste', real: true, text: 'Revisión de calle', from: 'Vecina' }
  const old = createEngine(city, story, { claim, teams: tucumanTeams })
  const inspecting = old.order(old.createGame(), { type: 'inspect' })
  assert.equal(inspecting.claim?.status, 'checking')
  const saved = old.save(inspecting)
  const teams = tucumanTeams.map(c => ({ ...c, departure: 'Salimos.', arrival: 'Llegamos.', complete: 'Listo.' }))
  const changed = { ...claim, from: 'Marta', text: '¿Pasan por la cuadra?' }
  const e = createEngine(city, story, { claim: changed, teams })
  const g = e.load(saved)
  assert.ok(g)
  assert.equal(g.claim?.text, changed.text)
  assert.equal(g.claim?.from, changed.from)
  assert.equal(g.crews[0].team?.arrival, 'Llegamos.')
  assert.deepEqual(g.crews[0].plan, inspecting.crews[0].plan)
  assert.deepEqual(g.messages, inspecting.messages)
  assert.equal(createEngine(city, story, { claim: { ...changed, zone: 'sur' }, teams }).load(saved), null)
  assert.equal(createEngine(city, story, { claim: { ...changed, at: 3 }, teams }).load(saved), null)
})

test('Los avisos simultáneos conservan orden e identidad al editarse antes y después de la entrega', () => {
  const s: Story = { ...story, events: [0,1].map(i => ({
    type: 'message', kind: 'neighbor', at: 40, zone: 'sur', from: 'Vecina', text: 'Original ' + i,
  })) }
  const e = createEngine(city, s, { urban: true })
  const g = advance(e, e.order(e.createGame(), { type: 'mode', zone: 'sur', mode: 'off' }), 40)
  assert.equal(g.crisis?.queued.length, 2)
  const saved = e.save(g)
  for (const [i, event] of s.events.entries()) if (event.type === 'message') event.text = 'Actual ' + i
  const active = e.load(saved)!
  const sent = advance(e, active, 52)
  const lines = (state: Game) => state.messages.filter(m => m.sentAt === 40).map(m => m.text)
  assert.deepEqual(lines(sent), ['Actual 0', 'Actual 1'])
  s.events.unshift({ type: 'message', kind: 'radio', at: 40, zone: 'sur', from: 'FM', text: 'Aire' })
  const second = s.events[2]
  assert.ok(second.type === 'message')
  second.text = 'Corregido de nuevo'
  assert.deepEqual(lines(e.load(e.save(sent))!), ['Actual 0', 'Corregido de nuevo'])
  for (const index of [0, 2, 0.5]) {
    const bad = structuredClone(active)
    bad.crisis!.queued[1].neighborIndex = index
    assert.equal(e.load(e.save(bad)), null)
  }
  s.events.pop()
  assert.equal(e.load(saved), null)
})

test('La charla de v4.1 actualiza las citas sin alterar la apertura ni sumar puntos al cargar', () => {
  const { story, engine: e } = scenario(sample.run)
  const old = scripts[story.id]
  const current = structuredClone(old)
  const q = current.talks[0]
  q.text = '¿Alcanza para una hora?'
  q.hour = ['En una hora te aviso.', 'Espero.', 'Cumpliste.', 'Falta luz.']
  const before = e.load(raw)!
  const again = e.save(before)
  scripts[story.id] = current
  try {
    for (const save of [raw, again]) {
      const g = e.load(save)!
      const f = g.family!
      assert.equal(f.entries[0].text, old.opening[1])
      assert.equal(f.entries[1].text, q.text)
      assert.equal(f.entries[2].text, q.hour[0])
      assert.equal(f.entries[2].quote, q.text)
      assert.equal(f.entries[3].text, q.hour[1])
      assert.equal(f.entries.at(-1)!.quote, q.hour[0])
      assert.equal(f.entries.at(-1)!.text, q.hour[3])
      assert.equal(f.bond, before.family!.bond)
      assert.deepEqual(e.load(e.save(g)), g)
      f.talks[0].answer!.option = 'plan'
      assert.equal(e.load(e.save(g)), null)
    }
  } finally {
    scripts[story.id] = old
  }
})

test('El formato nuevo exige ambos contadores de déficit dentro de sus límites físicos', () => {
  const { engine: e } = scenario(sample.run)
  const g = e.load(raw)!
  for (const stats of [
    { deficitMinutes: undefined }, { deficitExposure: undefined },
    { deficitMinutes: g.minute+1 }, { deficitMinutes: 1.4 }, { deficitExposure: -1 },
    { deficitMinutes: DEFICIT_GRACE, deficitExposure: .1 },
    { deficitMinutes: DEFICIT_GRACE + 1, deficitExposure: 1.1 },
    { deficitMinutes: undefined, deficitExposure: undefined },
  ]) assert.equal(e.load(e.save({ ...g, stats: { ...g.stats, ...stats } } as Game)), null)
  const partial = JSON.parse(raw)
  partial.stats.deficitMinutes = 3
  assert.equal(e.load(JSON.stringify(partial)), null)
  const full = { ...g, stats: { ...g.stats, deficitMinutes: DEFICIT_GRACE + 1, deficitExposure: .84 } }
  assert.deepEqual(e.load(e.save(full)), full)
})
