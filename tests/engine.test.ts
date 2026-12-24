import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, formatTime, validate, type City, type Command, type Game, type Mode, type Story } from '../src/core'
import { city, episodes, story } from '../src/content'

const engine = createEngine(city, story)
const { createGame, metrics, step, preview, order, report, save, load } = engine
const mode = (zone: string, mode: Mode): Command => ({ type: 'mode', zone, mode })
const dispatch = (zone: string): Command => ({ type: 'dispatch', zone })

function answer(g: Game, choice = 0) {
  return g.decision ? order(g, { type: 'choice', id: g.decision.options[choice].id }) : g
}

function until(t: number, initial = createGame()): Game {
  let g = initial
  while (!g.finished && g.minute < t) g = step(answer(g))
  return g
}

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} no coincide con ${b}`)

test('Los escenarios registrados pasan validación y el reloj cruza la medianoche', () => {
  for (const entry of episodes) validate(entry.city, entry.story)
  const g = createGame()
  const m = metrics(g)
  assert.equal(m.time, '13:30')
  assert.equal(m.day, 0)
  assert.equal(m.users, city.zones.reduce((sum, z) => sum + z.users, 0))
  assert.equal(m.freeCrews, 2)
  assert.equal(m.coverage, 100)
  assert.ok(m.margin > 0)
  near(m.load, m.demand)
  near(m.margin, m.available - m.load)
  assert.equal(formatTime(story, 629), '23:59')
  assert.equal(formatTime(story, 630), '00:00')
  assert.equal(metrics(until(630)).day, 1)
})

test('Se preservan los estados previos y se ignoran las órdenes sin destino válido o repetidas', () => {
  const original = createGame()
  const before = save(original)
  for (const cmd of [mode('centro', 'full'), mode('missing', 'off'), dispatch('sur'), dispatch('toString')]) {
    assert.equal(order(original, cmd), original)
    assert.ok(preview(original, cmd).reason)
  }
  const after = order(original, mode('centro', 'off'))
  assert.notEqual(after, original)
  assert.equal(after.zones.centro.mode, 'off')
  assert.equal(save(original), before)
  const saved = save(after)
  const next = step(after)
  assert.equal(next.zones.centro.outage, 1)
  assert.equal(save(after), saved)
})

test('Limitar atiende la mitad. El arranque coincide con la vista previa y se disipa a los 15 minutos', () => {
  const reduced = order(createGame(), mode('sur', 'limited'))
  const m = metrics(reduced)
  near(m.zones.sur.load, m.zones.sur.demand / 2)
  assert.equal(m.zones.sur.fraction, 0.5)
  assert.equal(step(reduced).zones.sur.outage, 0.5)
  const off = order(reduced, mode('sur', 'off'))
  const estimate = preview(off, mode('sur', 'full'))
  const restored = order(off, mode('sur', 'full'))
  const current = metrics(restored)
  near(estimate.deltaMW, current.zones.sur.demand * 1.25)
  near(estimate.margin, current.margin)
  assert.ok(metrics(until(14, restored)).zones.sur.surgeMW > 0)
  assert.equal(metrics(until(15, restored)).zones.sur.surgeMW, 0)
  const relimited = order(restored, mode('sur', 'limited'))
  const again = order(relimited, mode('sur', 'full'))
  near(metrics(again).load, current.load)
  const outage = report(step(reduced))
  assert.equal(outage.worstZone, 'sur')
  near(outage.averageOutage, 0.5 * city.zones.find(z => z.id === 'sur')!.users / m.users)
})

test('Una decisión detiene reloj y órdenes. Se resuelve una vez y sus efectos expiran según lo anunciado', () => {
  const g = until(55)
  assert.ok(g.decision)
  assert.equal(metrics(g).time, '14:25')
  assert.equal(metrics(g).available, 404)
  assert.equal(step(g), g)
  assert.equal(order(g, mode('centro', 'off')), g)
  assert.equal(order(g, { type: 'choice', id: 'x' }), g)
  const c = g.decision.options[0]
  const restored = load(save(g))!
  assert.deepEqual(restored, g)
  const resolved = answer(restored)
  assert.equal(resolved.decision, null)
  assert.equal(order(resolved, { type: 'choice', id: c.id }), resolved)
  assert.equal(metrics(resolved).available, 404 + c.bonus!.mw)
  near(resolved.trust, restored.trust + c.trust!)
  assert.equal(resolved.messages.length, g.messages.length + 1)
  assert.equal(until(144, resolved).bonuses.length, 1)
  assert.equal(until(145, resolved).bonuses.length, 0)
  const other = answer(restored, 1)
  assert.ok(metrics(other).available > metrics(resolved).available)
  assert.ok(other.hospital < resolved.hospital)
  assert.deepEqual(load(save(other)), other)
})

test('La protección da tiempo para actuar y deja el sistema recuperable', () => {
  const start = answer(until(55))
  assert.equal(metrics(start).tripIn, 20)
  const oneLeft = until(74, start)
  assert.equal(metrics(oneLeft).tripIn, 1)
  const tripped = step(oneLeft)
  assert.equal(tripped.stats.trips, 1)
  const id = city.zones.find(z => tripped.zones[z.id].mode === 'off')!.id
  assert.equal(tripped.zones[id].fault, null)
  assert.ok(preview(tripped, mode(id, 'limited')).ok)
  assert.equal(tripped.overload, 0)
  const relieved = order(order(oneLeft, mode('centro', 'off')), mode('sur', 'limited'))
  assert.equal(metrics(relieved).tripIn, null)
  assert.equal(step(relieved).overload, 17)
  assert.equal(step(relieved).stats.trips, 0)
  const cooling = step(step(relieved))
  assert.equal(cooling.overload, 15)
  assert.equal(cooling.messages.length, relieved.messages.length)
})

test('Las dieciséis combinaciones de decisiones se pueden guardar y completar', () => {
  for (let path = 0; path < 16; path++) {
    let g = createGame()
    let bit = 0
    while (!g.finished) {
      if (g.decision) {
        const choice = g.decision.options[(path >> bit) & 1]
        const cmd: Command = { type: 'choice', id: choice.id }
        const projected = preview(g, cmd)
        assert.ok(projected.ok)
        g = order(g, cmd)
        assert.equal(metrics(g).margin, projected.margin)
        assert.deepEqual(load(save(g)), g)
        bit++
      }
      g = step(g)
    }
    assert.equal(bit, 4)
    assert.ok(report(g).score >= 0 && report(g).score <= 100)
  }
})

test('Las reservas de agua y hospital disminuyen con los cortes y se reponen cuando vuelve el suministro', () => {
  const start = order(order(createGame(), mode('oeste', 'off')), mode('norte', 'off'))
  const dry = until(130, start)
  assert.equal(dry.water, 0)
  assert.equal(dry.hospital, 0)
  assert.ok(dry.stats.dryMinutes > 0)
  assert.ok(dry.stats.emergencyMinutes > 0)
  assert.ok(dry.trust < start.trust)
  const restored = step(order(order(dry, mode('oeste', 'full')), mode('norte', 'full')))
  assert.ok(restored.water > 0)
  assert.ok(restored.hospital > 0)
})

test('Una avería requiere despacho, viaje y reparación. La reconexión es manual', () => {
  const g = until(357)
  const z = 'marcos'
  assert.ok(g.zones[z].fault)
  assert.equal(metrics(g).zones[z].load, 0)
  assert.equal(order(g, mode(z, 'full')), g)
  const eta = preview(g, dispatch(z)).minutes
  const assigned = order(g, dispatch(z))
  const crew = metrics(assigned).zones[z].crew!
  assert.equal(crew.end, g.minute + eta)
  assert.equal(crew.arrive + g.zones[z].fault!.repair, crew.end)
  assert.equal(order(assigned, dispatch(z)), assigned)
  assert.equal(metrics(assigned).freeCrews, 1)
  const arriving = until(crew.arrive, assigned)
  assert.deepEqual(load(save(arriving)), arriving)
  assert.ok(until(crew.end - 1, assigned).zones[z].fault)
  const done = until(crew.end, assigned)
  assert.equal(done.zones[z].fault, null)
  assert.equal(done.zones[z].mode, 'off')
  assert.equal(metrics(done).freeCrews, 2)
  assert.equal(done.stats.repairs, 1)
  assert.ok(preview(done, mode(z, 'full')).ok)
})

test('La tormenta demora el viaje y deja más trabajos que cuadrillas', () => {
  const storm = until(577)
  const eta = preview(storm, dispatch('yerba')).minutes
  const route = city.zones.find(z => z.id === 'yerba')!.travel
  assert.ok(eta > route + storm.zones.yerba.fault!.repair)
  const busy = order(order(storm, dispatch('yerba')), dispatch('norte'))
  assert.equal(metrics(busy).freeCrews, 0)
  assert.equal(preview(busy, dispatch('oeste')).ok, false)
  assert.equal(order(busy, dispatch('oeste')), busy)
  const second = load(save(busy))!
  assert.deepEqual(until(677, second), until(677, busy))
})

test('Los mensajes vecinales cambian según el servicio de la zona', () => {
  const waiting = until(175)
  const ready = until(175, order(until(174), mode('centro', 'full')))
  assert.notEqual(waiting.messages.at(-1)?.text, ready.messages.at(-1)?.text)
  assert.equal(ready.messages.filter(m => m.minute === 175 && m.zone === 'centro').length, 1)
})

test('El lector de guardados rechaza estados incompatibles o inconsistentes', () => {
  for (const raw of ['null', '[]', '{}', 'partida rota']) assert.equal(load(raw), null)
  const pending = until(55)
  const g = order(until(357), dispatch('marcos'))
  const invalid = [
    { ...g, version: 8 }, { ...g, cityId: 'otra' }, { ...g, storyId: 'otro' },
    { ...g, minute: -1 }, { ...g, finished: true }, { ...g, crews: [] }, { ...g, zones: {} },
    { ...g, overload: 99 }, { ...g, water: 105 }, { ...g, trust: null },
    { ...g, crews: [g.crews[0], { ...g.crews[0], id: 2 }] },
    { ...g, messages: [null] }, { ...pending, decision: null }, { ...g, choices: {} },
    { ...g, bonuses: [{ mw: 12345, until: 820 }] },
  ]
  for (const state of invalid) assert.equal(load(JSON.stringify(state)), null)
})

test('Una ciudad nueva funciona sin el episodio tucumano y puede iniciar durante un aviso', () => {
  const island: City = {
    id: 'isla', name: 'Isla', crewCount: 1,
    zones: [{ id: 'muelle', name: 'Muelle', description: 'Puerto', users: 1250, baseMW: 33, profile: [[0, 1]], travel: 1 }],
  }
  const chapter: Story = {
    id: 'salida', title: 'Salida del ferry', date: '1 de junio', intro: 'Prueba', start: 1438, duration: 5,
    temperature: [[0, 28]], supply: [[0, 45]], weather: [[0, 'clear']],
    events: [{ at: 0, type: 'fault', zone: 'muelle', job: 'Viento', repair: 1 }],
    endings: { excellent: 'Excelente', good: 'Bien', poor: 'Regular', bad: 'Mal' },
  }
  const alt = createEngine(island, chapter)
  const start = alt.createGame()
  assert.equal(alt.metrics(start).demand, 33)
  assert.equal(alt.metrics(start).load, 0)
  let g = alt.step(alt.step(alt.order(start, dispatch('muelle'))))
  assert.equal(alt.metrics(g).time, '00:00')
  g = alt.order(g, mode('muelle', 'full'))
  while (!g.finished) g = alt.step(g)
  assert.equal(g.minute, 5)
  assert.equal(alt.metrics(g).coverage, 100)
  assert.equal(alt.report(g).worstZone, 'muelle')
  assert.deepEqual(alt.load(alt.save(g)), g)
  assert.equal(alt.load(save(createGame())), null)
  assert.throws(() => validate(island, story), /inexistente/)
  assert.throws(() => validate({ ...island, zones: [...island.zones, ...island.zones] }, chapter), /únicos/)
  assert.throws(() => validate(island, { ...chapter, supply: [[1, 90]] }), /aporte/)
})

test('La guardia completa tiene una estrategia excelente, mejor que la inacción, y admite guardado durante todo el recorrido', () => {
  const program: Record<number, [string, Mode][]> = {
    55: [['centro', 'limited'], ['yerba', 'limited'], ['marcos', 'limited'], ['este', 'limited'], ['oeste', 'limited']],
    138: [['este', 'full']],
    202: [['oeste', 'full'], ['marcos', 'full'], ['yerba', 'full']],
    253: [['centro', 'full']],
    331: [['norte', 'limited'], ['centro', 'limited'], ['este', 'limited']],
    357: [['norte', 'full']],
    419: [['marcos', 'full'], ['este', 'full']],
    486: [['centro', 'full']],
    571: [['sur', 'limited']],
    596: [['sur', 'full']],
    640: [['sur', 'limited']],
    661: [['sur', 'full']],
    702: [['sur', 'limited']],
    726: [['sur', 'full']],
  }
  let g = createGame()
  while (!g.finished) {
    assert.ok(g.minute < story.duration)
    g = answer(g)
    for (const [zone, level] of program[g.minute] ?? []) g = order(g, mode(zone, level))
    for (const zone of ['norte', 'oeste', 'marcos', 'yerba', 'este', 'sur']) {
      if (g.zones[zone].fault && !metrics(g).zones[zone].crew) g = order(g, dispatch(zone))
      else if (g.minute > 500 && g.zones[zone].mode === 'off') g = order(g, mode(zone, 'full'))
    }
    const restored = load(save(g))
    assert.ok(restored)
    g = step(restored)
  }
  const r = report(g)
  assert.equal(g.minute, 840)
  assert.equal(metrics(g).time, '03:30')
  assert.equal(g.stats.trips, 0)
  assert.equal(g.stats.faults, 6)
  assert.equal(g.stats.repairs, 6)
  assert.equal(Object.keys(g.choices).length, 4)
  assert.equal(metrics(g).coverage, 100)
  assert.ok(r.score >= 85)
  assert.equal(r.headline, story.endings.excellent)
  assert.equal(r.parts.reduce((sum, p) => sum + p.max, 0), 100)
  assert.equal(r.parts.reduce((sum, p) => sum + p.points, 0), r.score)
  assert.equal(step(g), g)
  assert.equal(order(g, mode('sur', 'off')), g)
  assert.deepEqual(load(save(g)), g)
  const passive = until(story.duration)
  assert.ok(passive.stats.trips > 0)
  assert.ok(report(passive).score < r.score - 40)
  assert.ok(report(passive).score >= 0)
  assert.equal(report(passive).headline, story.endings.bad)
})
