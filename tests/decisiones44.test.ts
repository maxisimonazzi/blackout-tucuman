import test from 'node:test'
import assert from 'node:assert/strict'
import { episodes, prepareEpisode } from '../src/content'
import { scenario } from '../src/campaign'
import { createEngine, reserveForecast, type Choice, type Story } from '../src/core'
import { gridPlan } from '../src/coach/gridPlan'

const options = (story: Story) =>
  story.events.flatMap((e) => (e.type === 'decision' ? e.decision.options : []))

test('Los pedidos se ven antes de elegir y mantienen la duración y potencia de las 40 opciones antiguas', () => {
  const changed = new Set<string>()
  for (const [chapter, episode] of episodes.entries()) {
    const original = options(episode.story)
    for (let seed = 1; seed <= 30; seed++) {
      const { story } = prepareEpisode(chapter, seed, 'normal')
      const next = options(story)
      assert.deepEqual(
        next.map((o) => [o.id, o.bonus]),
        original.map((o) => [o.id, o.bonus]),
      )
      for (const ev of story.events)
        if (ev.type === 'decision') {
          const src = episode.story.events.find(
            (e) => e.type === 'decision' && e.decision.id === ev.decision.id,
          )
          assert(src?.type === 'decision')
          if (ev.decision.options.some((c, i) => c.detail !== src.decision.options[i].detail)) {
            assert(ev.decision.text.length > src.decision.text.length)
            changed.add(episode.story.id + '/' + ev.decision.id)
          }
        }
    }
  }
  assert.equal(changed.size, 14)
})

test('La vista de reservas muestra el límite real y la alerta si el reparto cruza el umbral', () => {
  const state = { water: 93, hospital: 12 }
  const c: Choice = { id: 'abc', label: 'Posta', detail: 'Abrir', result: 'Llegó', water: 17, hospital: -11 }
  assert.equal(reserveForecast(state, c), 'Agua 100 % · Hospital 1 % · Reserva crítica')
  assert.equal(reserveForecast(state, { ...c, hospital: 27 }, true), '')
  assert.match(reserveForecast(state, { ...c, hospital: -12 }, true), /Hospital 0 % · Reserva agotada/)
  assert.equal(reserveForecast(state, { ...c, water: undefined, hospital: undefined }), '')
  assert.match(reserveForecast({ water: 93, hospital: 11.1 }, c), /Hospital <1 % · Reserva crítica/)
  assert.match(reserveForecast({ water: 93, hospital: 41.1 }, c), /Hospital >30 %$/)
})

test('El primer llamado de El Bracho distingue la mínima de 40 °C y aclara el efecto de los clubes', () => {
  const variants = new Set<boolean>()
  for (let seed = 1; seed <= 20; seed++) {
    const { story } = prepareEpisode(5, seed, 'normal')
    const hot = story.temperature[0][1] >= 40
    variants.add(hot)
    const choice = options(story).find((o) => o.id === 'pozos')!
    assert.equal(choice.trust, hot ? 6 : undefined)
    assert.equal(choice.detail.includes('confianza'), hot)
  }
  assert.equal(variants.size, 2)
})

test('Reabrir una llamada respeta la reserva y el efecto aplicado coincide con la previsión', () => {
  const s = scenario({ chapter: 1, advanced: false, seed: 42, difficulty: 'normal' })
  const e = s.engine
  let g = s.fresh()
  while (!g.decision || g.decision.id !== 'combustible') {
    if (g.finished) throw Error('No hubo llamado')
    g = g.decision ? e.order(g, { type: 'choice', id: g.decision.options[0].id }) : e.step(g)
  }
  g = e.load(e.save(g))!
  assert.ok(g.decision)
  for (const option of g.decision.options) {
    const adjusted = { ...g, hospital: 33 }
    const after = e.order(adjusted, { type: 'choice', id: option.id })
    assert.match(
      reserveForecast(adjusted, option),
      new RegExp('Hospital ' + Math.round(after.hospital) + ' %'),
    )
    assert.equal(after.messages.at(-1)?.text, option.result)
    if (after.hospital < 30)
      assert.ok(after.messages.slice(g.messages.length).some((m) => m.kind === 'alert'))
    assert.deepEqual(e.load(e.save(after)), after)
  }
})

for (const chapter of [4, 5]) {
  test(
    'G' + (chapter + 1) + ' · el límite temporal se anuncia sólo en Avanzado y Vero evita el disparo',
    () => {
      const { city, story } = prepareEpisode(chapter, 42, 'normal')
      const limit = story.stationLimit!
      // Aislar la capacidad de la red de las averías y los cupos regionales.
      const sample = { ...story, supply: [[0, 1000] as [number, number]], events: [] }
      const blackout = chapter === 5
      const e = createEngine(city, sample, { advanced: true, blackout })
      const simple = createEngine(city, sample, { blackout })
      let g = e.createGame()
      let other = simple.createGame()
      for (let i = 0; i < limit.from; i++) {
        if (blackout && i === limit.from - 40) {
          for (const zone of city.zones) {
            const cmd = { type: 'mode', zone: zone.id, mode: 'full' } as const
            g = e.order(g, cmd)
            other = simple.order(other, cmd)
          }
        }
        g = e.step(g)
        other = simple.step(other)
      }
      assert.equal(other.grid, undefined)
      assert.ok(!other.messages.some((m) => m.text.includes(limit.cause)))
      assert.equal(g.messages.filter((m) => m.text.includes(limit.cause)).length, 2)
      assert.equal(e.grid(g)!.limit, limit)
      const hot = e.grid(g)!.buses.find((b) => b.id === limit.bus)!
      assert.ok(hot.tripIn && hot.tripIn < limit.until - g.minute)
      assert.equal(hot.transformer.heat, 0)
      const plan = gridPlan({ city, engine: e, game: g })!
      assert.ok(plan.command)
      assert.equal(plan.command.type, 'transfer')
      let fixed = e.order(g, plan.command)
      if (plan.then) fixed = e.order(fixed, plan.then)
      assert.equal(e.metrics(fixed).coverage, 100)
      assert.ok(e.grid(fixed)!.buses.every((b) => b.peak <= 1))
      assert.deepEqual(e.load(e.save(fixed)), fixed)
      while (g.minute < limit.until) {
        g = e.step(g)
        fixed = e.step(fixed)
      }
      assert(g.grid!.trips >= 1)
      assert.equal(fixed.grid!.trips, 0)
      assert.equal(e.grid(fixed)!.limit, undefined)
      assert.ok(fixed.messages.some((m) => m.kind === 'success' && m.text.includes('capacidad normal')))
    },
  )
}

test('Los límites locales deben ser positivos, temporales y pertenecer a una estación', () => {
  const { city, story } = prepareEpisode(4, 7, 'normal')
  for (const bad of [{ fraction: 0 }, { fraction: 1 }, { until: 0 }, { from: 4.5 }, { cause: '' }]) {
    assert.throws(
      () => createEngine(city, { ...story, stationLimit: { ...story.stationLimit!, ...bad } }),
      /capacidad temporal/,
    )
  }
})
