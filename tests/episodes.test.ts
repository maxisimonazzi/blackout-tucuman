import { test } from 'node:test'
import assert from 'node:assert/strict'
import { city, episodes, prepareEpisode, story, type Difficulty } from '../src/content'
import { createEngine, validate, type Story } from '../src/core'
import { claimFor, finishRecord, scenario, type HandOff } from '../src/campaign'

const difficulties = ['tranquila', 'normal', 'brava'] as const
const faults = (s: Story) => s.events.filter(e => e.type === 'fault')

test('Cada guardia tiene decisiones, efectos y cuatro cierres propios', () => {
  assert.deepEqual(episodes.map(e => e.story.id), ['guardia-diciembre', 'navidad', 'cerro', 'clasico', 'madrugada', 'blackout'])
  assert.equal(episodes[0].city, city)
  assert.equal(episodes[0].story, story)
  assert.equal(new Set(episodes.flatMap(e => Object.values(e.story.endings))).size, 24)
  for (const { story: s } of episodes) {
    const calls = s.events.filter(e => e.type === 'decision')
    assert.ok(calls.length >= 3)
    if (s !== story) assert.ok(calls.some(e => e.decision.from === 'Intendente'))
    for (const { decision } of calls) {
      const impacts = decision.options.map(c => [c.bonus, c.hospital, c.water, c.trust])
      assert.notDeepEqual(impacts[0], impacts[1])
    }
  }
})

test('La guardia clásica conserva el reclamo original y la campaña usa la inspección', () => {
  assert.ok(faults(story).some(e => e.at === 755 && e.zone === 'sur'))
  const { story: prepared } = prepareEpisode(0, 42, 'brava')
  assert.ok(!prepared.events.some(e => e.at === 755 || e.at === 834))
  for (const e of prepared.events) {
    if (e.type === 'fault') continue
    const text = e.type === 'message' ? e.text : e.decision.text
    const watts = text.match(/(\d+) MW/)
    if (watts) assert.equal(Number(watts[1]), prepared.supply.find(([at]) => at === e.at)?.[1])
  }
})

test('Las 43 respuestas de Simple dejan una consecuencia y sobreviven a la recarga', () => {
  let count = 0
  for (const chapter of episodes.keys()) {
    const { engine: e, fresh } = scenario({ chapter, seed: 42, difficulty: 'normal', advanced: false })
    let g = fresh()
    while (!g.finished) {
      if (g.decision) {
        const d = g.decision
        for (const c of d.options) {
          const result = e.order(g, { type: 'choice', id: c.id })
          assert.equal(result.choices[d.id], c.id)
          assert.equal(result.messages.at(-1)?.text, c.result)
          assert.deepEqual(e.load(e.save(result)), result)
          count++
        }
        g = e.order(g, { type: 'choice', id: d.options[1].id })
      }
      g = e.step(g)
    }
  }
  assert.equal(count, 43)
})

test('La semilla reproduce el turno y el pronóstico sin alterar el catálogo ni otra partida', () => {
  const originals = structuredClone(episodes)
  for (let i = 0; i < episodes.length; i++) {
    const a = prepareEpisode(i, 42, 'normal')
    const b = prepareEpisode(i, 42, 'normal')
    assert.deepEqual(a, b)
    a.city.zones[0].travel++
    a.story.supply[0][1]++
    a.forecast[0].text = ''
    assert.deepEqual(b, prepareEpisode(i, 42, 'normal'))
    const samples = [0, 1, -1, 92, 624, 999999].map(seed => prepareEpisode(i, seed, 'normal'))
    for (const seq of samples) {
      assert.equal(seq.forecast[0].at, 0)
      assert.ok(seq.forecast.every((p, j, ps) => p.text && p.at < seq.story.duration && (!j || p.at > ps[j - 1].at)))
    }
    assert.ok(samples.some(s => s.story.temperature[0][1] !== b.story.temperature[0][1]))
    assert.ok(samples.some(s => s.story.weather[1][0] !== b.story.weather[1][0]))
    assert.ok(samples.some(s => faults(s.story)[0].at !== faults(b.story)[0].at))
    assert.ok(samples.some(s => s.story.supply[1][1] !== b.story.supply[1][1]))
    assert.ok(samples.some(s => JSON.stringify(s.forecast) !== JSON.stringify(b.forecast)))
  }
  assert.deepEqual(episodes, originals)
  assert.throws(() => prepareEpisode(6, 1, 'normal'), RangeError)
  assert.throws(() => prepareEpisode(1, NaN, 'normal'), RangeError)
})

test('Subir la dificultad quita margen y agrega trabajo sin duplicar la avería ni la cuadra', () => {
  for (let i = 0; i < episodes.length; i++) for (let seed = 1; seed <= 24; seed++) {
    const [easy, normal, hard] = difficulties.map(d => {
      const pack = prepareEpisode(i, seed, d)
      const claim = claimFor(pack.story.id, seed)
      assert.ok(claim)
      validate(pack.city, pack.story, { claim })
      const zones = faults(pack.story).map(e => e.zone)
      assert.equal(new Set([...zones, claim.zone]).size, zones.length + 1)
      return pack.story
    })
    for (const [j, [, mw]] of normal.supply.entries()) {
      assert.ok(easy.supply[j][1] >= mw && mw >= hard.supply[j][1])
    }
    assert.deepEqual(easy.weather, hard.weather)
    assert.deepEqual(easy.temperature, hard.temperature)
    assert.equal(faults(hard).length, faults(easy).length + 1)
    for (const f of faults(easy)) {
      const next = faults(hard).find(e => e.zone === f.zone)
      assert.ok(next && next.at === f.at && next.repair >= f.repair)
    }
  }
})

test('Las casas reciben la carga de las galerías en Navidad y de las canchas tras el clásico', () => {
  const at = (chapter: number, minute: number) => {
    const { city, story } = episodes[chapter]
    const e = createEngine(city, story)
    return e.metrics({ ...e.createGame(), minute }).zones
  }
  const afternoon = at(1, 30), dinner = at(1, 290)
  assert.ok(afternoon.centro.demand > dinner.centro.demand && afternoon.sur.demand < dinner.sur.demand)
  const game = at(3, 140), home = at(3, 275)
  assert.ok(game.norte.demand > home.norte.demand && game.oeste.demand > home.oeste.demand)
  assert.ok(game.sur.demand < home.sur.demand && game.marcos.demand < home.marcos.demand)
  for (const n of [2, 4]) assert.ok(episodes[n].city.zones.every((z, i) => z.travel > city.zones[i].travel))
})

test('BLACKOUT arranca en negro, recibe el primer cupo y espera la orden de reconexión', () => {
  const { engine, fresh } = scenario({ chapter: 5, seed: 42, difficulty: 'normal', advanced: false })
  let g = fresh()
  assert.equal(g.decision?.id,'movil')
  g=engine.order(g,{type:'choice',id:'hospital'})
  for (let i = 0; i < 12; i++) {
    assert.equal(engine.metrics(g).coverage, 0)
    assert.equal(engine.metrics(g).available, 0)
    g = engine.step(g)
  }
  assert.ok(engine.metrics(g).available > 0)
  assert.equal(engine.metrics(g).coverage, 0)
  const next = engine.order(g, { type: 'mode', zone: 'norte', mode: 'limited' })
  assert.ok(engine.metrics(next).coverage > 0 && engine.metrics(next).margin > 0)
})

// Política simple sin leer el futuro. Despacha equipos y cada seis minutos
// intenta sostener los servicios y rotar según el tiempo sin suministro.
function campaign(difficulty: Difficulty, active: boolean) {
  let handoff: HandOff | undefined
  return episodes.map((_, chapter) => {
    const { city, story, engine: e, fresh, claim } = scenario({ chapter, seed: 42, difficulty, advanced: false, handoff })
    let g = fresh()
    for (let t = 0; t < story.duration; t++) {
      if (g.decision) {
        assert.deepEqual(e.load(e.save(g)), g)
        g = e.order(g, { type: 'choice', id: g.decision.options[0].id })
      }
      if (active) {
        const other = city.zones.filter(z => !z.service).map(z => z.id)
        const priority = ['norte', 'oeste', ...other.sort((a, b) => g.zones[b].outage - g.zones[a].outage)]
        for (const zone of priority) {
          if (g.zones[zone].fault && !g.crews.some(c => c.zone === zone)) g = e.order(g, { type: 'dispatch', zone })
        }
        if (g.claim?.status === 'pending') g = e.order(g, { type: 'inspect' })
        if (t % 6 === 0) {
          for (const mode of ['limited', 'off'] as const) for (const zone of priority.slice().reverse()) {
            if (e.metrics(g).margin < 0 && g.zones[zone].mode !== 'off') g = e.order(g, { type: 'mode', zone, mode })
          }
          for (const zone of priority) for (const mode of ['full', 'limited'] as const) {
            if (g.zones[zone].mode === 'full' || g.zones[zone].mode === mode) continue
            const cmd = { type: 'mode', zone, mode } as const
            const preview = e.preview(g, cmd)
            if (preview.ok && preview.margin >= 0) g = e.order(g, cmd)
          }
        }
      }
      g = e.step(g)
    }
    assert.ok(g.finished)
    assert.deepEqual(e.load(e.save(g)), g)
    if (active) {
      assert.equal(g.stats.repairs, g.stats.faults)
      assert.equal(g.claim?.status, claim?.real ? 'fixed' : 'clear')
      assert.equal(e.metrics(g).coverage, 100)
    } else assert.equal(g.claim?.status, 'pending')
    const score = e.report(g).score
    handoff = finishRecord(g, score)
    return score
  })
}

for (const d of difficulties) test('Las seis guardias terminan y permiten recuperar el servicio en dificultad ' + d, () => {
  const active = campaign(d, true)
  const passive = campaign(d, false)
  assert.ok(active.every((score, i) => score > passive[i] && score >= 65))
})
