import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, type Game, type Story } from '../src/core'
import { city, story } from '../src/content'
import { scenario } from '../src/campaign'
import { ANTENNA, CELL_DELAY } from '../src/core/crisis'
import { canReply, familyFollowup, familyPrompt, familySummary, unreadFamily, updateFamily, validFamily } from '../src/family/engine'

function guard(events: Story['events'] = [], enabled = true) {
  const quiet: Story = { ...story, events, supply: [[0, 1200]], weather: [[0, 'clear']] }
  return createEngine(city, quiet, { family: enabled, urban: enabled })
}
type Engine = ReturnType<typeof guard>

function until(e: Engine, game: Game, minute: number) {
  let g = game
  while (g.minute < minute) {
    if (g.decision) g = e.order(g, { type: 'choice', id: g.decision.options[0].id })
    g = e.step(g)
  }
  return g
}

function answer(e: Engine, g: Game, option: 'plan' | 'hour') {
  const item = familyPrompt(g)?.options.find(o => o.option === option)
  assert.ok(item && canReply(g, item.id))
  const next = e.order(g, { type: 'family', id: item.id })
  assert.ok(!canReply(next, item.id))
  return next
}

const shout = '¡EDETA LA CONCHA DE LA LORA!'

test('Fede grita y Mamá lo reta una vez por guardia, con seis remates y el apagón inicial', () => {
  const jokes = new Set<string>()
  for (let chapter = 0; chapter < 6; chapter++) {
    const { engine: e, fresh } = scenario({ chapter, advanced: false, seed: 77, difficulty: 'normal' })
    let g = fresh()
    const question = familyPrompt(g)
    const trust = g.trust
    if (chapter !== 5) {
      g = e.order(g, { type: 'mode', zone: 'centro', mode: 'off' })
      g = e.order(g, { type: 'mode', zone: 'sur', mode: 'limited' })
      assert.ok(!g.family!.entries.some(m => m.text === shout))
      g = e.order(g, { type: 'mode', zone: 'sur', mode: 'off' })
    } else assert.equal(g.family!.entries[0].text, shout)
    const lines = g.family!.entries
    const at = lines.findIndex(m => m.text === shout)
    assert.ok(at >= 0)
    assert.deepEqual(lines.slice(at, at + 3).map(m => m.from), ['fede', 'mama', 'fede'])
    assert.match(lines[at + 1].text, /Federico/)
    jokes.add(lines[at + 2].text)
    assert.deepEqual(familyPrompt(g), question)
    assert.equal(g.family!.bond, 60)
    assert.equal(g.trust, trust)
    assert.ok(!g.messages.some(m => m.text === shout))
    g = until(e, e.load(e.save(g))!, 28)
    g = e.order(g, { type: 'mode', zone: 'sur', mode: 'full' })
    g = e.order(g, { type: 'mode', zone: 'sur', mode: 'off' })
    assert.equal(g.family!.entries.filter(m => m.text === shout).length, 1)
  }
  assert.equal(jokes.size, 6)
})

test('Mamá le devuelve el grito a Fede una sola vez, incluso con señal demorada y al retomar', () => {
  const e = guard()
  let g = e.order(e.createGame(), { type: 'mode', zone: 'sur', mode: 'off' })
  g = until(e, g, 28)
  g = e.order(g, { type: 'mode', zone: 'sur', mode: 'full' })
  const before = g.family!.entries.length
  const question = familyPrompt(g)
  const trust = g.trust
  g = e.order(g, { type: 'mode', zone: 'sur', mode: 'off' })
  const scene = g.family!.entries.slice(before)
  assert.deepEqual(scene.map(m => m.from), ['mama', 'fede', 'mama', 'fede', 'mama', 'fede'])
  assert.match(scene.map(m => m.text).join(' '), /EDETA.*TRANSNOHAY.*TRANSENERO.*ERSIESTA.*CONCHA.*no se grita/)
  assert.equal(g.family!.bond, 60)
  assert.equal(g.trust, trust)
  assert.deepEqual(familyPrompt(g), question)
  assert.doesNotMatch(JSON.stringify(g.messages), /ERSIESTA/)
  g = until(e, e.load(e.save(g))!, 57)
  g = e.order(g, { type: 'mode', zone: 'sur', mode: 'full' })
  g = e.order(g, { type: 'mode', zone: 'sur', mode: 'off' })
  assert.equal(g.family!.entries.filter(m => m.text.includes('ERSIESTA')).length, 1)

  const queued = e.createGame()
  queued.zones.sur.mode = 'off'
  updateFamily(queued, 0)
  queued.minute = 29
  queued.zones.sur.mode = 'full'
  updateFamily(queued, 0)
  queued.zones.sur.mode = 'off'
  updateFamily(queued, CELL_DELAY)
  assert.deepEqual(queued.family!.pending.map(m => m.text), scene.map(m => m.text))
  assert.ok(validFamily(queued))
})

test('La carga actualiza solo el grito antiguo, tanto leído como pendiente', () => {
  const e = guard()
  for (const delay of [0, CELL_DELAY]) {
    const g = e.createGame()
    g.zones.sur.mode = 'off'
    updateFamily(g, delay)
    const expected = structuredClone(g.family)
    const inbox = delay ? g.family!.pending : g.family!.entries
    inbox.find(m => m.text === shout)!.text = '¡EDET LA CONCHA DE LA LORA!'
    if (delay) {
      assert.ok(validFamily(g))
      assert.deepEqual(g.family, expected)
    } else assert.deepEqual(e.load(e.save(g))?.family, expected)
  }
})

test('Si falla la señal las tres burbujas del corte esperan juntas y llegan en orden', () => {
  const e = guard(), g = answer(e, e.createGame(), 'hour')
  g.zones.sur.mode = 'off'
  updateFamily(g, CELL_DELAY)
  const queued = g.family!.pending
  assert.deepEqual(queued.map(m => m.from), ['fede', 'mama', 'fede'])
  assert.ok(queued.every(m => m.received === CELL_DELAY))
  assert.equal(unreadFamily(g), 0)
  const after = structuredClone(g)
  for (let i = 1; i <= CELL_DELAY; i++) {
    after.minute = i
    updateFamily(after, 0)
    updateFamily(after, 0)
    if (i < CELL_DELAY) assert.equal(unreadFamily(after), 0)
  }
  assert.deepEqual(after.family!.entries.slice(-3), queued)
  assert.equal(unreadFamily(after), 3)
  assert.equal(familyFollowup(after)?.due, 60)
  assert.ok(validFamily(after))
})

test('La familia es opcional, independiente de los mensajes públicos y del despacho', () => {
  const e = guard(), start = e.createGame()
  assert.equal(unreadFamily(start), 2)
  assert.ok(!canReply(start, 'cena-hour'))
  const read = e.order(start, { type: 'family', id: 'read' })
  assert.equal(unreadFamily(read), 0)
  assert.equal(unreadFamily(start), 2)
  assert.deepEqual(read.messages, start.messages)
  const answered = answer(e, read, 'hour')
  assert.deepEqual({ ...answered, family: undefined }, { ...read, family: undefined })
  assert.equal(answered.pledge, undefined)
  assert.equal(answered.decision, null)
  assert.equal(familyPrompt(answered), undefined)
  assert.deepEqual(e.order(answered, { type: 'family', id: 'helado-plan' }), answered)
  const silent = until(e, read, 60)
  assert.equal(silent.family!.bond, 60)
  assert.equal(silent.decision, null)
  assert.ok(!canReply(silent, 'helado-hour'))
  assert.equal(unreadFamily(silent), 1)
})

test('El seguimiento a la hora toma el servicio real y afecta solo al vínculo familiar', () => {
  const e = guard(), fresh = e.createGame()
  const promise = answer(e, fresh, 'hour')
  const good = until(e, promise, 60)
  const plan = until(e, answer(e, fresh, 'plan'), 60)
  assert.equal(good.family!.bond, 73)
  assert.equal(plan.family!.bond, 67)
  assert.notEqual(good.family!.entries.at(-1)?.text, plan.family!.entries.at(-1)?.text)
  assert.equal(good.trust, plan.trust)
  assert.match(familySummary(good), /Cumpliste/)
  const last = until(e, promise, 59)
  const reduced = e.order(last, { type: 'mode', zone: 'sur', mode: 'limited' })
  const missed = e.step(reduced)
  assert.equal(missed.family!.bond, 50)
  assert.equal(missed.family!.supply, 'limited')
  assert.match(familySummary(missed), /a medias.*sin cumplir/)
  const back = e.order(missed, { type: 'mode', zone: 'sur', mode: 'full' })
  assert.equal(back.family!.bond, 50)
  assert.match(back.family!.entries.at(-1)!.text, /Volvió/)
  assert.equal(back.family!.entries.filter(m => m.change).length, 1)
  assert.deepEqual(e.load(e.save(back)), back)
})

test('La casa distingue avería, fin del trabajo y orden de reconexión', () => {
  const e = guard([{ type: 'fault', at: 3, zone: 'sur', repair: 5, job: 'Una rama cortó el servicio.' }])
  const fault = until(e, e.createGame(), 3)
  assert.equal(fault.family!.supply, 'fault')
  assert.equal(fault.family!.entries.filter(m => m.text === shout).length, 1)
  assert.match(fault.family!.entries.at(-1)!.text, /avería/)
  const working = e.order(fault, { type: 'dispatch', zone: 'sur' })
  const done = until(e, working, working.crews[0].end)
  assert.equal(done.family!.supply, 'off')
  assert.match(done.family!.entries.at(-1)!.text, /todavía estamos sin luz/)
  const on = e.order(done, { type: 'mode', zone: 'sur', mode: 'full' })
  assert.equal(on.family!.supply, 'full')
  assert.match(on.family!.entries.at(-1)!.text, /Volvió/)
  const off = e.order(on, { type: 'mode', zone: 'sur', mode: 'off' })
  const again = e.order(off, { type: 'mode', zone: 'sur', mode: 'full' })
  assert.equal(again.family!.entries.length, on.family!.entries.length)
  assert.equal(again.family!.entries.filter(m => m.text === shout).length, 1)
})

test('Sin respaldo de antenas, envío y acuse se demoran, persisten y llegan una sola vez', () => {
  const e = guard()
  const down = until(e, e.order(e.createGame(), { type: 'mode', zone: 'sur', mode: 'off' }), ANTENNA)
  const sent = answer(e, down, 'hour')
  const due = ANTENNA + CELL_DELAY + 60
  assert.equal(familyFollowup(sent)?.due, due)
  assert.equal(sent.family!.entries.at(-1)?.from, 'vos')
  assert.equal(sent.family!.entries.at(-1)?.received, ANTENNA + CELL_DELAY)
  const heard = until(e, e.load(e.save(sent))!, ANTENNA + CELL_DELAY)
  assert.equal(heard.family!.pending.length, 1)
  assert.equal(unreadFamily(heard), 0)
  const received = until(e, e.load(e.save(heard))!, ANTENNA + 2 * CELL_DELAY)
  assert.equal(unreadFamily(received), 1)
  assert.equal(received.family!.entries.at(-1)?.from, 'mama')
  // El respaldo se recupera y vuelve a agotarse justo al vencer la promesa.
  const light = e.order(received, { type: 'mode', zone: 'sur', mode: 'full' })
  const recut = e.order(until(e, light, due - ANTENNA), { type: 'mode', zone: 'sur', mode: 'off' })
  const resultPending = until(e, recut, due)
  assert.equal(resultPending.family!.bond, 60)
  const recovered = e.order(resultPending, { type: 'mode', zone: 'sur', mode: 'full' })
  const wait = until(e, e.load(e.save(recovered))!, due + CELL_DELAY - 1)
  assert.equal(wait.family!.delay, 0)
  assert.equal(wait.family!.bond, 60)
  const late = e.step(wait)
  assert.equal(late.family!.bond, 50)
  assert.equal(late.family!.entries.filter(m => m.change).length, 1)
  assert.equal(late.family!.pending.length, 0)
  assert.deepEqual(e.load(e.save(late)), late)
})

test('Una pregunta en cola queda oculta y ofrece su plazo completo al llegar', () => {
  const e = guard()
  const down = e.order(e.createGame(), { type: 'mode', zone: 'sur', mode: 'off' })
  const queued = until(e, down, 430)
  assert.equal(familyPrompt(queued), undefined)
  assert.ok(!canReply(queued, 'cena-hour'))
  const delivered = until(e, queued, 430 + CELL_DELAY)
  assert.equal(familyPrompt(delivered)?.until, delivered.minute + 60)
  assert.ok(canReply(delivered, 'cena-plan'))
})

test('Migrar una guardia sin grupo conserva el minuto y las órdenes, sin inventar diálogos pasados', () => {
  const old = guard([], false)
  const off = old.order(old.createGame(), { type: 'mode', zone: 'sur', mode: 'off' })
  const saved = until(old, off, 131)
  assert.equal(saved.family, undefined)
  assert.equal(unreadFamily(saved), 0)
  assert.equal(familySummary(saved), '')
  const e = guard(), restored = e.load(old.save(saved))
  assert.ok(restored && validFamily(restored))
  assert.equal(restored.minute, saved.minute)
  assert.deepEqual(restored.zones, saved.zones)
  assert.equal(restored.family!.entries.length, 1)
  assert.equal(restored.family!.entries[0].at, saved.minute)
  assert.equal(familyPrompt(restored), undefined)
  assert.ok(familyPrompt(until(e, restored, 430 + CELL_DELAY)))
})

test('La carga rechaza el vínculo, el recibo y las respuestas cuando son inconsistentes', () => {
  const e = guard(), game = until(e, answer(e, e.createGame(), 'plan'), 60)
  const f = game.family!
  for (const family of [
    { ...f, bond: 100 }, { ...f, read: f.entries.length + 1 },
    { ...f, zone: 'norte' }, { ...f, talks: [] }, { ...f, supply: 'off' },
    { ...f, talks: [{ ...f.talks[0], answer: { option: 'hour', sent: 0, received: 0 } }] },
    { ...f, pending: [f.entries[0]] },
  ]) assert.equal(e.load(JSON.stringify({ ...game, family })), null)
})

test('Cada guardia tiene dos charlas completas en ambos modos y recuerda las respuestas', () => {
  const prompts = new Set<string>()
  for (const advanced of [false, true]) for (let chapter = 0; chapter < 6; chapter++) {
    const { engine: e, fresh, story } = scenario({ chapter, advanced, seed: 24, difficulty: 'normal' })
    let g = fresh()
    assert.equal(g.family?.zone, 'sur')
    for (let t = 0; t < story.duration; t++) {
      if (g.decision) g = e.order(g, { type: 'choice', id: g.decision.options[0].id })
      const prompt = familyPrompt(g)
      if (prompt) {
        prompts.add(prompt.text)
        g = answer(e, g, advanced ? 'hour' : 'plan')
        assert.deepEqual(e.load(e.save(g)), g)
      }
      g = e.step(g)
    }
    assert.ok(g.finished)
    assert.equal(g.family!.entries.filter(m => m.from === 'vos').length, 2)
    assert.equal(g.family!.entries.filter(m => m.change).length, 2)
    assert.match(familySummary(g), /Vínculo familiar/)
    assert.deepEqual(e.load(e.save(g)), g)
  }
  assert.equal(prompts.size, 12)
})
