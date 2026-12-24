import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, type City, type Game, type Story } from '../src/core'

const city: City = {
  id: 'villa', name: 'Villa', crewCount: 1,
  zones: [{ id: 'muelle', name: 'Muelle', description: 'Puerto', users: 500, baseMW: 100, profile: [[0, 1]], travel: 3 }],
}
const story: Story = {
  id: 'guardia', title: 'Medianoche', date: 'Verano', intro: 'En el puerto', duration: 140, start: 1410,
  supply: [[0, 300]], temperature: [[0, 28]], weather: [[0, 'clear']], events: [],
  endings: { excellent: 'A', good: 'B', poor: 'C', bad: 'D' },
}
const promise = { type: 'promise', zone: 'muelle' } as const
const full = { type: 'mode', zone: 'muelle', mode: 'full' } as const
const limited = { ...full, mode: 'limited' } as const
const off = { ...full, mode: 'off' } as const
type Engine = ReturnType<typeof createEngine>
function at(e: Engine, minute: number, from = e.createGame()) {
  let g = from
  while (g.minute < minute && !g.finished && !g.decision) g = e.step(g)
  return g
}

function restored(e: Engine, g: Game) {
  const loaded = e.load(e.save(g))
  assert.deepEqual(loaded, g)
  return loaded
}

test('La promesa es optativa y exige suministro parcial o interrumpido sin avería', () => {
  const e = createEngine(city, story)
  const start = e.createGame()
  assert.equal(e.order(start, promise), start)
  assert.equal(e.preview(start, { ...promise, zone: 'otro' }).ok, false)
  for (const mode of [limited, off]) {
    const curtailed = e.order(start, mode)
    const before = e.save(curtailed)
    const preview = e.preview(curtailed, promise)
    assert.ok(preview.ok)
    assert.equal(preview.minutes, 60)
    assert.equal(preview.deltaMW, 0)
    const g = e.order(curtailed, promise)
    assert.equal(e.save(curtailed), before)
    assert.deepEqual(g.pledge, { at: 0, due: 60, zone: 'muelle', status: 'pending' })
    assert.equal(g.messages.at(-1)?.kind, 'radio')
    assert.match(g.messages.at(-1)!.text, /00:30/)
    assert.equal(e.order(g, promise), g)
    assert.deepEqual(e.metrics(g), e.metrics(curtailed))
    assert.equal(g.trust, curtailed.trust)
    restored(e, g)
  }
  const fault = createEngine(city, { ...story, events: [{ at: 0, type: 'fault', zone: 'muelle', job: 'Falla', repair: 10 }] })
  assert.equal(fault.preview(fault.createGame(), promise).ok, false)
  const untouched = at(e, 140)
  assert.equal(untouched.pledge, undefined)
  assert.ok(untouched.messages.every(m => m.pledge === undefined))
  restored(e, untouched)
})

test('Una promesa cumplida se comunica, otorga ocho puntos una vez y sobrevive a otra orden en el mismo minuto', () => {
  const e = createEngine(city, story, { advanced: true, blackout: true })
  const waiting = e.order(e.createGame(), promise)
  const prior = at(e, 49, waiting)
  assert.equal(prior.messages.filter(m => m.pledge).length, 1)
  const alert = restored(e, e.step(prior))
  assert.equal(alert.messages.at(-1)?.kind, 'alert')
  assert.equal(alert.messages.at(-1)?.pledge, 'reminder')
  assert.match(alert.messages.at(-1)!.text, /10 minutos/)
  const last = e.order(at(e, 59, alert), full)
  const snapshot = e.save(last)
  const g = restored(e, e.step(last))
  assert.equal(e.save(last), snapshot)
  assert.equal(last.pledge?.status, 'pending')
  assert.equal(g.pledge?.status, 'kept')
  assert.equal(g.messages.at(-1)?.kind, 'neighbor')
  assert.equal(g.messages.at(-1)?.pledge, 'kept')
  assert.equal(g.trust, e.step(e.order(at(e, 59), full)).trust + 8)
  const changed = restored(e, e.order(g, off))
  assert.equal(e.order(changed, promise), changed)
  const end = at(e, 140, changed)
  assert.deepEqual(end.messages.filter(m => m.pledge).map(m => m.minute), [0, 50, 60])
  assert.equal(end.pledge?.status, 'kept')
})

test('Restablecer antes o después de la hora pactada no alcanza si el sector queda al 50 % al vencer', () => {
  const e = createEngine(city, story)
  function route(commit: boolean) {
    const g = e.order(e.createGame(), limited)
    const restoredEarly = e.order(commit ? e.order(g, promise) : g, full)
    return e.step(e.order(at(e, 59, restoredEarly), limited))
  }
  const missed = route(true)
  assert.equal(missed.pledge?.status, 'missed')
  assert.equal(missed.trust, route(false).trust - 8)
  assert.equal(missed.messages.at(-1)?.pledge, 'missed')
  assert.equal(restored(e, e.order(missed, full)).pledge?.status, 'missed')
})

test('La avería del guion y el corte automático del minuto pactado se aplican antes de responder', () => {
  const accident: Story = { ...story, events: [{ at: 60, type: 'fault', zone: 'muelle', job: 'Falla', repair: 10 }] }
  const protection: Story = { ...story, supply: [[0, 300], [40, 0]] }
  for (const scenario of [accident, protection]) {
    const e = createEngine(city, scenario, { blackout: true })
    const g = e.order(e.order(e.createGame(), promise), full)
    const before = at(e, 59, g)
    assert.equal(before.zones.muelle.mode, 'full')
    const due = restored(e, e.step(before))
    assert.equal(due.zones.muelle.mode, 'off')
    assert.equal(due.pledge?.status, 'missed')
    assert.deepEqual(due.messages.filter(m => m.minute === 60).map(m => m.mode ?? m.pledge), ['off', 'missed'])
  }
})

test('El último minuto disponible para comprometerse permite resolver justo al cierre', () => {
  const e = createEngine(city, story)
  const g = e.order(at(e, 80), limited)
  assert.equal(e.preview(e.step(g), promise).ok, false)
  const promised = e.order(g, promise)
  assert.equal(promised.pledge?.due, 140)
  const end = restored(e, at(e, 140, e.order(promised, full)))
  assert.equal(end.finished, true)
  assert.equal(end.pledge?.status, 'kept')
  assert.equal(e.step(end), end)
})

test('Al cargar se rechazan cambios de sector, plazo, resultado, estado y mensajes de la promesa', () => {
  const e = createEngine(city, story, { blackout: true })
  const g = e.order(e.createGame(), promise)
  const due = at(e, 60, g)
  for (const broken of [
    { ...g, pledge: undefined },
    { ...g, pledge: { ...g.pledge, zone: 'otro' } },
    { ...g, pledge: { ...g.pledge, at: -1, due: 59 } },
    { ...g, pledge: { ...g.pledge, at: 1, due: 61 } },
    { ...g, pledge: { ...g.pledge, due: 61 } },
    { ...g, pledge: { ...g.pledge, status: 'kept' } },
    { ...due, pledge: { ...due.pledge, status: 'pending' } },
    { ...due, pledge: { ...due.pledge, status: 'kept' }, messages: due.messages.map(m => m.pledge === 'missed' ? { ...m, pledge: 'kept' } : m) },
    { ...due, messages: due.messages.map(m => m.pledge === 'reminder' ? { ...m, pledge: undefined } : m) },
  ]) assert.equal(e.load(JSON.stringify(broken)), null)
})
