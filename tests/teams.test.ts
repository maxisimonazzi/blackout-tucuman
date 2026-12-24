import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, crewAvailable, type City, type Crew, type DispatchOrder, type EngineOptions, type Game, type Story } from '../src/core'
import { createCrisis } from '../src/core/crisis'
import { tucumanTeams } from '../src/core/tucumanTeams'

const city: City = {
  id: 'villa', name: 'Villa', crewCount: 2,
  zones: ['puerto', 'bomba', 'villa', 'playa'].map((id, i) => ({
    id, name: id, description: 'Distrito', travel: 20, baseMW: 100, users: 500,
    profile: [[0, 1]], service: i === 1 ? 'water' : undefined,
  })),
}
const story: Story = {
  id: 'dia', title: 'Verano', date: 'Diciembre', intro: 'Una tarde', start: 0, duration: 400,
  supply: [[0, 900]], weather: [[0, 'clear']], temperature: [[0, 28]],
  events: city.zones.map(z => ({ type: 'fault', at: 0, zone: z.id, repair: 60, job: 'Revisión' })),
  endings: { excellent: 'A', good: 'B', poor: 'C', bad: 'D' },
}
const claim = { zone: 'playa', at: 0, real: true, repair: 16 }
const config: EngineOptions = { teams: tucumanTeams, claim }
const dispatch = (zone: string, crewId?: number, overtime?: boolean): DispatchOrder => ({ type: 'dispatch', zone, crewId, overtime })
const inspect = { type: 'inspect' } as const
const rest = { type: 'rest', crewId: 1 } as const
type Engine = ReturnType<typeof createEngine>
function until(e: Engine, minute: number, initial: Game) {
  let g = initial
  while (g.minute < minute && !g.finished && !g.decision) g = e.step(g)
  return g
}
function restored(e: Engine, g: Game) {
  const loaded = e.load(e.save(g))
  assert.deepEqual(loaded, g)
  return loaded
}

test('Dos titulares y un apoyo. Se puede elegir especialista o aceptar la propuesta rápida', () => {
  const e = createEngine(city, story, config)
  const start = e.createGame()
  const pristine = e.save(start)
  assert.equal(e.metrics(start).freeCrews, 3)
  assert.deepEqual(start.crews.map(c => c.team?.name), ['El Turco y Pablito', 'La Colo y Ramón', 'Don Cacho'])
  assert.equal(e.preview(start, dispatch('puerto')).plan?.crewId, 1)
  assert.equal(e.preview(start, dispatch('bomba')).plan?.crewId, 2)
  assert.equal(e.preview(start, inspect).plan?.crewId, 2)
  assert.equal(e.preview(start, dispatch('puerto', 1)).minutes, 62)
  assert.equal(e.preview(start, dispatch('puerto', 2)).minutes, 80)
  assert.equal(e.preview(start, dispatch('puerto', 3)).plan?.travel, 11)
  const custom = e.order(start, dispatch('puerto', 2))
  assert.equal(e.save(start), pristine)
  assert.match(custom.messages.at(-1)!.from, /La Colo y Ramón/)
  assert.ok(custom.crews[1].zone)
  assert.equal(e.order(custom, dispatch('bomba', 2)), custom)
  assert.equal(e.order(custom, dispatch('puerto', 1)), custom)
  assert.equal(e.order(custom, { ...inspect, crewId: 2 }), custom)
  const two = e.order(custom, dispatch('bomba'))
  assert.equal(e.metrics(two).freeCrews, 1)
  const three = e.order(two, dispatch('villa'))
  assert.equal(three.crews[2].zone, 'villa')
  assert.equal(e.metrics(three).freeCrews, 0)
  assert.equal(e.order(three, inspect), three)
  const done = restored(e, until(e, 82, restored(e, three)))
  assert.equal(e.metrics(done).freeCrews, 2)
  assert.equal(done.crews[2].team?.jobs, 1)
  assert.equal(crewAvailable(done.crews[2]), false)
  assert.equal(e.order(done, dispatch('playa', 3)), done)
  assert.equal(e.order(done, { ...inspect, crewId: 3 }), done)
  assert.equal(e.order(done, { type: 'rest', crewId: 3 }), done)
  assert.match(e.report(done).summary, /Don Cacho/)
})

test('Tiempo pactado con lluvia y demoras urbanas, incluso durante una verificación', () => {
  const rain: Story = { ...story, weather: [[0, 'storm'], [2, 'clear']] }
  const e = createEngine(city, rain, config)
  const g = e.createGame()
  g.crisis = createCrisis(city)
  g.crisis.zones.playa = { strain: 80, signals: true, protest: true, signalLost: true }
  const cmd = { ...inspect, crewId: 2 }
  const expected = e.preview(g, cmd)
  assert.equal(expected.plan?.weather, 10)
  assert.equal(expected.plan?.delay, 18)
  assert.equal(expected.plan?.travel, 48)
  assert.equal(e.preview(g, dispatch('playa')).plan?.travel, 48)
  const sent = e.order(g, cmd)
  const relief: Game = { ...g, crisis: { ...g.crisis, corridor: { zone: 'playa', until: 45 } } }
  assert.equal(e.preview(relief, dispatch('playa')).plan?.travel, 30)
  assert.equal(e.preview(g, dispatch('playa', 3)).plan?.travel, 35)
  assert.equal(e.preview(relief, dispatch('playa', 3)).plan?.travel, 17)
  assert.equal(e.preview(g, { ...inspect, crewId: 3 }).minutes, e.preview(relief, { ...inspect, crewId: 3 }).minutes + 18)
  assert.equal(e.preview(relief, cmd).minutes, expected.minutes - 18)
  const revised = until(e, 15, { ...sent, crisis: relief.crisis })
  assert.equal(revised.crews[1].end, expected.minutes)
  assert.equal(revised.crews[1].arrive, 48)
  assert.equal(revised.claim?.crewId, 2)
  assert.equal(e.order(revised, { ...inspect, crewId: 1 }), revised)
  const checked = until(e, expected.minutes, revised)
  assert.equal(checked.claim?.status, 'repairing')
  assert.equal(checked.crews[1].end, expected.minutes + 16)
  const done = until(e, expected.minutes + 16, checked)
  assert.equal(done.claim?.status, 'fixed')
  assert.equal(done.crews[1].team?.jobs, 1)
  assert.equal(done.zones.playa.mode, 'off')
})

test('El corredor abierto durante una inspección alivia solo los viajes posteriores, también para el apoyo', () => {
  const e = createEngine(city, story, { ...config, urban: true })
  const g = until(e, 80, e.createGame())
  const prior = e.preview(g, dispatch('playa', 3))
  assert.equal(prior.plan?.delay, 18)
  const assigned = e.order(g, { ...inspect, crewId: 2 })
  const relief = restored(e, e.order(assigned, { type: 'corridor', zone: 'playa' }))
  assert.ok(relief.crisis?.corridor)
  assert.equal(relief.crews[1].end, assigned.crews[1].end)
  assert.equal(relief.crews[1].plan?.delay, 18)
  assert.equal(e.preview(relief, dispatch('playa', 1)).plan?.delay, 0)
  assert.equal(e.preview(relief, dispatch('playa', 3)).minutes, prior.minutes - 18)
  const both = restored(e, e.order(relief, dispatch('playa', 3)))
  assert.equal(both.crews[2].plan?.delay, 0)
  const after = restored(e, until(e, 126, both))
  assert.equal(after.crisis?.corridor, undefined)
  assert.equal(after.crews[2].end, both.crews[2].end)
})

test('Horas extra, cansancio, descanso y experiencia afectan próximas tareas sin mover una orden en curso', () => {
  const e = createEngine(city, story, config)
  const g = e.createGame()
  const regular = e.preview(g, dispatch('puerto', 1))
  const rush = e.preview(g, dispatch('puerto', 1, true))
  assert.ok(rush.minutes < regular.minutes)
  assert.equal(e.order(g, rest), g)
  assert.equal(e.order(g, dispatch('puerto', 3, true)), g)
  const sent = e.order(g, dispatch('puerto', 1, true))
  const fixed = e.save(sent)
  assert.equal(e.order(sent, rest), sent)
  const during = restored(e, until(e, rush.minutes - 1, sent))
  assert.equal(e.save(sent), fixed)
  assert.ok(during.crews[0].team!.fatigue > 0)
  assert.equal(during.crews[0].end, rush.minutes)
  const done = restored(e, e.step(during))
  assert.equal(done.crews[0].team?.fatigue, Math.ceil(rush.minutes / 2) + 25)
  assert.equal(done.crews[0].team?.experience, 20)
  assert.equal(done.crews[0].team?.extras, 1)
  const tired = e.preview(done, dispatch('villa', 1))
  assert.ok(tired.minutes > regular.minutes)
  const resting = e.order(done, rest)
  assert.equal(e.order(resting, rest), resting)
  assert.equal(e.metrics(resting).freeCrews, 2)
  const midway = restored(e, until(e, resting.minute + 9, resting))
  assert.equal(e.order(midway, dispatch('villa', 1)), midway)
  assert.equal(e.order(midway, { ...inspect, crewId: 1 }), midway)
  assert.equal(e.preview(midway, dispatch('villa')).plan?.crewId, 2)
  const ready = restored(e, until(e, done.minute + 20, midway))
  assert.equal(ready.crews[0].team?.fatigue, 0)
  assert.equal(ready.crews[0].team?.restUntil, 0)
  assert.ok(e.preview(ready, dispatch('villa', 1)).minutes < regular.minutes)
  assert.equal(ready.messages.filter(m => m.text.includes('Terminó el descanso')).length, 1)
})

test('La inspección con horas extra conserva el primer parte y la reparación después de cargar', () => {
  const e = createEngine(city, story, config)
  const g = e.createGame()
  const cmd = { ...inspect, crewId: 2, overtime: true }
  const eta = e.preview(g, cmd).minutes
  assert.ok(eta < e.preview(g, inspect).minutes)
  const sent = restored(e, e.order(g, cmd))
  const inPlace = restored(e, until(e, eta, sent))
  assert.equal(inPlace.claim?.status, 'repairing')
  assert.equal(inPlace.claim?.verifiedAt, eta)
  const done = restored(e, until(e, eta + 16, inPlace))
  assert.equal(done.claim?.status, 'fixed')
  assert.equal(done.crews[1].team?.extras, 1)
  assert.equal(done.crews[1].team?.jobs, 1)
  assert.equal(done.crews[1].plan, undefined)
})

test('El cansancio alto impide repetir horas extra hasta recuperar al equipo', () => {
  const e = createEngine(city, story, config)
  let g = e.createGame()
  for (const zone of ['puerto', 'villa']) {
    const sent = e.order(g, dispatch(zone, 1, true))
    assert.equal(sent.crews[0].zone, zone)
    g = restored(e, until(e, sent.crews[0].end, sent))
  }
  assert.ok(g.crews[0].team!.fatigue >= 80)
  assert.equal(e.preview(g, dispatch('playa', 1)).ok, true)
  assert.equal(e.preview(g, dispatch('playa', 1, true)).ok, false)
  const ready = restored(e, until(e, g.minute + 20, e.order(g, rest)))
  assert.equal(e.preview(ready, dispatch('playa', 1, true)).ok, true)
})

test('La migración incorpora el refuerzo sin acortar ni extender viajes y tareas previas', () => {
  const before = createEngine(city, story, { claim })
  const e = createEngine(city, story, { ...config, urban: true })
  const sent = before.order(before.order(before.createGame(), dispatch('puerto')), inspect)
  for (const minute of [0, 12, 23, 30, 50, 91]) {
    const old = until(before, minute, sent)
    const migrated = e.load(before.save(old))
    assert.ok(migrated)
    assert.equal(migrated.crews.length, 3)
    assert.deepEqual(migrated.messages, old.messages)
    assert.equal(migrated.minute, minute)
    for (let i = 0; i < 2; i++) {
      const existing: Crew = { ...migrated.crews[i] }
      assert.ok(existing.team)
      assert.equal(!!existing.plan, !!existing.zone)
      delete existing.team
      delete existing.plan
      assert.deepEqual(existing, old.crews[i])
    }
    const done = restored(e, until(e, 95, restored(e, migrated)))
    assert.equal(done.stats.repairs, 1)
    assert.equal(done.claim?.endedAt, sent.crews[1].end + 16)
    assert.equal(done.crews[0].zone, null)
  }
})

test('El lector comprueba perfiles, salidas ya gastadas, descansos y el plan activo', () => {
  const e = createEngine(city, story, config)
  const g = e.order(e.createGame(), dispatch('puerto'))
  for (const mutate of [
    (c: Game['crews'][number]) => c.team!.fatigue = 101,
    (c: Game['crews'][number]) => c.team!.name = 'Intruso',
    (c: Game['crews'][number]) => c.team!.restUntil = 19,
    (c: Game['crews'][number]) => c.team!.experience = 100,
    (c: Game['crews'][number]) => c.plan!.work = 3,
    (c: Game['crews'][number]) => c.plan!.travel++,
    (c: Game['crews'][number]) => c.plan!.crewId = 2,
    (c: Game['crews'][number]) => c.plan = undefined,
  ]) {
    const broken = structuredClone(g)
    mutate(broken.crews[0])
    assert.equal(e.load(e.save(broken)), null)
  }
  assert.equal(e.order(g, dispatch('villa', -3)), g)
  assert.equal(e.order(g, dispatch('villa', 9)), g)
  assert.equal(e.order(g, dispatch('villa', 2, 'sí' as unknown as boolean)), g)
  assert.throws(() => createEngine(city, story, { teams: [] }))
})
