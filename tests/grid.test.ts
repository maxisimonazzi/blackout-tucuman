import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, timeline, type City, type ClaimSpec, type Story } from '../src/core'
import { city } from '../src/content/tucuman/city'
import { story } from '../src/content/tucuman/guardia'

const network = createEngine(city, story, { advanced: true })
type Engine = ReturnType<typeof createEngine>
const move = { type: 'transfer', zone: 'centro', to: 'B' } as const
const generator = { type: 'generator', at: 'C' } as const
const reset = { type: 'resetGrid', station: 'B' } as const
const inspect = { type: 'inspect' } as const
const near = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-8)
const advance = (engine: Engine, end: number, initial = engine.createGame()) => {
  let g = initial
  while (g.minute < end && !g.finished) {
    if (g.decision) g = engine.order(g, { type: 'choice', id: g.decision.options[0].id })
    g = engine.step(g)
  }
  return g
}

const steady: Story = {
  ...story, id: 'prueba', events: [], duration: 180, start: 0, supply: [[0, 1500]],
  weather: [[0, 'clear']], temperature: [[0, 30]],
}

test('El modo simple conserva los guardados sin red y rechaza las órdenes avanzadas', () => {
  const simple = createEngine(city, story)
  const g = simple.createGame()
  assert.equal(g.grid, undefined)
  assert.equal(simple.grid(g), undefined)
  assert.deepEqual(simple.load(simple.save(g)), g)
  for (const cmd of [move, generator, reset, inspect]) {
    assert.equal(simple.preview(g, cmd).ok, false)
    assert.equal(simple.order(g, cmd), g)
  }
  assert.equal(network.load(simple.save(g)), null)
  assert.equal(simple.load(network.save(network.createGame())), null)
})

test('Una ciudad de un sector puede usar ramas libres y distinguir una falla de línea por tormenta', () => {
  const small: City = {
    id: 'villa', name: 'Villa', crewCount: 1,
    zones: [{ id: 'muelle', name: 'Muelle', description: 'Puerto', users: 500, baseMW: 100, profile: [[0, 1]], travel: 3 }],
  }
  const e = createEngine(small, {
    ...steady, temperature: [[0, 42]], weather: [[0, 'clear'], [1, 'storm']],
  }, { advanced: true })
  const start = e.createGame()
  assert.equal(e.grid(start)!.alert, '')
  const storm = e.step(start)
  const a = e.grid(storm)!.buses[0]
  assert.equal(a.line.rating, 106)
  assert.equal(a.transformer.rating, 126)
  assert.equal(a.transformer.tripIn, null)
  assert.ok(a.line.tripIn)
  const trip = advance(e, storm.minute + a.line.tripIn, storm)
  assert.equal(trip.grid!.branches.A.tripped, 'line')
  assert.equal(trip.grid!.routes.muelle, 'B')
  assert.equal(e.metrics(trip).coverage, 100)
  assert.deepEqual(e.load(e.save(trip)), trip)
})

test('La transferencia conserva el consumo y muestra el riesgo antes de tocar el estado', () => {
  const { createGame, preview, order, metrics, grid, save } = network
  const g = createGame()
  const before = save(g)
  const current = grid(g)!
  assert.equal(current.buses.length, 3)
  assert.equal(current.alert, '')
  assert.equal(g.grid!.routes.centro, 'A')
  assert.ok(preview(g, move).ok)
  const planned = grid(g, move)!
  assert.ok(planned.buses[1].peak > 1)
  assert.match(planned.alert, /Bruma/)
  const changed = order(g, move)
  assert.deepEqual(grid(changed), planned)
  assert.equal(save(g), before)
  assert.equal(changed.grid!.transfers, 1)
  assert.equal(changed.grid!.routes.centro, 'B')
  assert.equal(order(changed, move), changed)
  assert.equal(order(changed, { ...move, zone: 'inventado' }), changed)
  near(metrics(changed).load, metrics(g).load)
  near(planned.buses[1].flow - current.buses[1].flow, metrics(g).zones.centro.load)
  near(planned.buses.reduce((sum, b) => sum + b.load, 0), metrics(g).load)
})

test('Se puede contener el calor a tiempo. El pronóstico de una maniobra coincide con la lectura real', () => {
  const { order, createGame, grid } = network
  const imbalance = order(createGame(), move)
  const hot = advance(network, 8, imbalance)
  assert.ok(hot.messages.some(m => m.kind === 'alert' && m.text.includes('Bruma')))
  assert.ok(hot.grid!.branches.B.line >= 55)
  assert.ok(hot.grid!.branches.B.transformer >= 55)
  const undo = { ...move, to: 'A' } as const
  assert.equal(grid(hot, undo)!.alert, '')
  const balanced = order(hot, undo)
  assert.equal(balanced.grid!.branches.B.line, hot.grid!.branches.B.line)
  const stable = advance(network, 51, balanced)
  assert.ok(stable.grid!.branches.B.line < hot.grid!.branches.B.line)
  assert.equal(stable.grid!.trips, 0)
  assert.equal(stable.stats.trips, 0)
})

test('Una sobrecarga propaga la falla y las tres estaciones se pueden recuperar', () => {
  const { createGame, order, save, load, grid, metrics, preview } = network
  const g = order(createGame(), move)
  const single = advance(network, 13, g)
  assert.equal(single.grid!.trips, 1)
  assert.ok(single.grid!.branches.B.tripped)
  assert.equal(grid(single)!.buses[1].coolIn, 20)
  assert.ok(single.messages.some(msg => msg.from === 'Transferencia automática'))
  assert.equal(metrics(single).coverage, 100)
  assert.equal(preview(single, reset).ok, false)
  assert.equal(preview(single, move).ok, false)
  const saved = load(save(single))
  assert.deepEqual(saved, single)
  const cascade = advance(network, 26, saved!)
  assert.equal(cascade.grid!.trips, 2)
  const dark = advance(network, 39, cascade)
  assert.equal(dark.stats.trips, 3)
  assert.equal(metrics(dark).coverage, 0)
  assert.ok(timeline(dark, 'sur').some(p => p.mode === 'full' && p.to === 39))
  assert.ok(preview(dark, reset).ok)
  assert.equal(preview(dark, { type: 'mode', zone: 'sur', mode: 'full' }).ok, false)
  const recovered = order(dark, reset)
  assert.equal(preview(recovered, reset).ok, false)
  const partially = order(recovered, { type: 'transfer', zone: 'sur', to: 'B' })
  const supplied = order(partially, { type: 'mode', zone: 'sur', mode: 'full' })
  assert.ok(metrics(supplied).coverage > 0)
  let restored = advance(network, 59, supplied)
  restored = order(restored, { type: 'resetGrid', station: 'A' })
  restored = order(restored, { type: 'resetGrid', station: 'C' })
  for (const z of city.zones) {
    restored = order(restored, { type: 'transfer', zone: z.id, to: createGame().grid!.routes[z.id] })
    restored = order(restored, { type: 'mode', zone: z.id, mode: 'limited' })
  }
  assert.equal(metrics(restored).coverage, 50)
  assert.equal(grid(restored)!.alert, '')
  assert.ok(grid(restored)!.buses.every(b => !b.tripped))
  assert.deepEqual(load(save(restored)), restored)
})

test('El grupo reduce el flujo local, gasta combustible y puede apagarse o trasladarse', () => {
  const engine = createEngine(city, steady, { advanced: true })
  const { createGame, order, preview, metrics, grid } = engine
  const g = createGame()
  const start = order(g, generator)
  assert.equal(start.grid!.generator, 'C')
  near(preview(g, generator).margin, metrics(start).margin)
  near(metrics(start).available - metrics(g).available, grid(start)!.injection)
  near(grid(start)!.buses[2].flow, metrics(g).zones.norte.load + metrics(g).zones.oeste.load - grid(start)!.injection)
  const running = advance(engine, 8, start)
  assert.equal(running.grid!.fuel, g.grid!.fuel - 8)
  const stopped = order(running, { type: 'generator', at: null })
  assert.equal(stopped.grid!.generator, null)
  const after = advance(engine, 14, stopped)
  assert.equal(after.grid!.fuel, stopped.grid!.fuel)
  const another = order(after, { ...generator, at: 'B' })
  const drained = advance(engine, 14 + another.grid!.fuel, another)
  assert.equal(drained.grid!.generator, null)
  assert.equal(drained.grid!.fuel, 0)
  assert.equal(preview(drained, generator).ok, false)
  assert.equal(grid(drained)!.injection, 0)
  assert.equal(metrics(drained).available, 1500)
  assert.deepEqual(engine.load(engine.save(drained)), drained)
})

test('El apagón inicial conserva la cronología y la generación nunca entrega más de lo que pide la rama', () => {
  const e = createEngine(city, { ...steady, supply: [[0, 0]] }, { advanced: true, blackout: true })
  const dark = e.createGame()
  assert.equal(e.metrics(dark).coverage, 0)
  const on = e.order(dark, generator)
  assert.equal(e.metrics(on).available, 0)
  const cmd = { type: 'mode', zone: 'oeste', mode: 'limited' } as const
  const next = e.order(on, cmd)
  assert.ok(e.metrics(next).load > 0)
  near(e.metrics(next).margin, 0)
  near(e.preview(on, cmd).margin, e.metrics(next).margin)
  assert.ok(e.grid(next)!.injection < e.grid(next)!.capacity)
  assert.deepEqual(timeline(advance(e, 6, next), 'norte'), [{ from: 0, to: 6, mode: 'off' }])
  assert.deepEqual(timeline(advance(e, 6, next), 'oeste'), [{ from: 0, to: 6, mode: 'limited' }])
  assert.deepEqual(e.load(e.save(next)), next)
  assert.equal(createEngine(city, steady, { advanced: true }).load(e.save(next)), null)
})

const claim: ClaimSpec = { zone: 'sur', at: 8, real: true, repair: 19 }
test('El reclamo ocupa una cuadrilla. Se guarda en viaje y durante la reparación sin anticipar el resultado', () => {
  const a = createEngine(city, steady, { advanced: true, claim })
  const b = createEngine(city, steady, { advanced: true, claim: { ...claim, real: false } })
  assert.equal(a.createGame().claim, undefined)
  const start = advance(a, 8)
  assert.equal(start.claim?.status, 'pending')
  assert.equal(a.preview(start, inspect).minutes, b.preview(advance(b, 8), inspect).minutes)
  const g = a.order(start, inspect)
  assert.deepEqual(g, b.order(advance(b, 8), inspect))
  assert.equal(g.claim?.status, 'checking')
  assert.equal(a.metrics(g).freeCrews, 1)
  assert.equal(a.metrics(g).zones.sur.crew, null)
  assert.equal(a.order(g, inspect), g)
  const travel = a.load(a.save(g))
  assert.deepEqual(travel, g)
  const checkingEnd = g.crews[0].end
  const repairing = advance(a, checkingEnd, travel!)
  const clear = advance(b, checkingEnd, b.load(b.save(g))!)
  assert.equal(repairing.claim?.status, 'repairing')
  assert.equal(clear.claim?.status, 'clear')
  assert.equal(repairing.crews[0].end, checkingEnd + claim.repair!)
  assert.equal(a.metrics(repairing).freeCrews, 1)
  assert.equal(b.metrics(clear).freeCrews, 2)
  assert.equal(b.load(a.save(repairing)), null)
  const done = advance(a, repairing.crews[0].end, a.load(a.save(repairing))!)
  assert.equal(done.claim?.status, 'fixed')
  assert.equal(a.metrics(done).freeCrews, 2)
  assert.deepEqual(a.load(a.save(done)), done)
  assert.equal(done.stats.repairs, 0)
  assert.ok(done.trust > advance(a, done.minute).trust)
  assert.equal(done.zones.sur.outage, 0)
  assert.match(a.report(done).summary, /reparar una falla puntual/)
  assert.match(b.report(clear).summary, /transitoria/)
})

test('Una cuadra reparada no reconecta el sector ni cuenta dos veces los mismos usuarios', () => {
  const both: Story = { ...steady, events: [{ type: 'fault', at: 8, zone: 'sur', job: 'Prueba', repair: 70 }] }
  const e = createEngine(city, both, { claim })
  const waiting = advance(e, 8)
  const job = e.order(e.order(waiting, inspect), { type: 'dispatch', zone: 'sur' })
  assert.equal(e.metrics(job).freeCrews, 0)
  assert.equal(e.metrics(job).zones.sur.crew?.id, 2)
  assert.deepEqual(e.load(e.save(job)), job)
  const solved = advance(e, 60, job)
  assert.equal(solved.claim?.status, 'fixed')
  assert.ok(solved.zones.sur.fault)
  assert.equal(solved.zones.sur.mode, 'off')
  assert.equal(solved.zones.sur.outage, 52)
  assert.equal(e.metrics(solved).offline, city.zones.find(z => z.id === 'sur')!.users)
  assert.equal(e.metrics(solved).freeCrews, 1)
  const complete = advance(e, both.duration, solved)
  const absent = advance(e, both.duration, e.order(waiting, { type: 'dispatch', zone: 'sur' }))
  assert.equal(absent.claim?.status, 'pending')
  assert.match(e.report(absent).summary, /sin atender/)
  assert.ok(complete.trust > absent.trust)
  assert.equal(complete.zones.sur.outage, absent.zones.sur.outage)
})

test('Se rechazan guardados con rutas, temperatura, combustible o asignaciones inconsistentes', () => {
  const e = createEngine(city, steady, { advanced: true, claim })
  const g = e.order(advance(e, 8), inspect)
  const invalid = [
    { ...g, grid: undefined },
    { ...g, grid: { ...g.grid, routes: { ...g.grid!.routes, sur: 'X' } } },
    { ...g, grid: { ...g.grid, fuel: -1 } },
    { ...g, grid: { ...g.grid, branches: { ...g.grid!.branches, A: { ...g.grid!.branches.A, tripped: 'line' } } } },
    { ...g, grid: { ...g.grid, branches: { ...g.grid!.branches, A: { ...g.grid!.branches.A, line: 103 } } } },
    { ...g, claim: { ...g.claim, status: 'fixed' } },
    { ...g, claim: { ...g.claim, crewId: 2 } },
    { ...g, claim: undefined },
    { ...g, crews: [{ ...g.crews[0], end: 0 }, g.crews[1]] },
  ]
  for (const broken of invalid) assert.equal(e.load(JSON.stringify(broken)), null)
  assert.throws(() => createEngine(city, steady, { claim: { ...claim, zone: 'inexistente' } }))
})
