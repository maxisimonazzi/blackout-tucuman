import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, type Game, type Story } from '../src/core'
import { city } from '../src/content/tucuman/city'
import { story as guardia } from '../src/content/tucuman/guardia'
import { tucumanTeams } from '../src/core/tucumanTeams'
import { closingEdition, type Outlet } from '../src/phone/closing'

const story: Story = {
  ...guardia, start: 1410, duration: 90, temperature: [[0, 30]], supply: [[0, 2000]],
  weather: [[0, 'clear']], events: [],
}
const outlets: Outlet[] = ['hora', 'vereda', 'arde']
const e = createEngine(city, story)
const mode = (zone: string, state: 'full' | 'limited' | 'off') => ({ type: 'mode', mode: state, zone }) as const
function advance(g: Game, end = story.duration, engine = e) {
  while (g.minute < end && !g.finished) g = engine.step(g)
  return g
}
function edition(g: Game, outlet: Outlet, episode = story) {
  return closingEdition(city, episode, g, e.report(g), outlet)
}

test('La edición de cierre original preserva titular y balance. Otra ciudad conserva su propia portada', () => {
  const g = advance(e.createGame())
  const report = e.report(g)
  const paper = edition(g, 'hora')
  assert.equal(paper.headline, report.headline)
  assert.equal(paper.summary, report.summary)
  const other = { ...city, id: 'bahia', name: 'Bahía' }
  for (const outlet of outlets) assert.deepEqual(closingEdition(other, story, g, report, outlet), paper)
  assert.match(edition(g, 'vereda').headline, /Luz plena/)
  assert.match(edition(g, 'arde').headline, /Ni un minuto/)
  assert.equal(new Set(outlets.map(o => edition(g, o).headline)).size, 3)
})

test('La zona con mayor espera puede estar reconectada y otra seguir sin luz al cierre', () => {
  let g = advance(e.order(e.createGame(), mode('sur', 'off')), 60)
  g = e.order(g, mode('sur', 'full'))
  g = e.order(g, mode('centro', 'off'))
  g = advance(e.order(g, mode('yerba', 'limited')))
  const editorial = edition(g, 'vereda')
  const cover = edition(g, 'arde')
  assert.match(editorial.headline, /Centro sigue sin luz/)
  assert.match(editorial.headline, /gobierno/)
  assert.match(editorial.summary, /Sur acumuló 60 min equivalentes/)
  assert.match(editorial.summary, /promedio por usuario/)
  assert.match(cover.headline, /42\.760 usuarios/)
  assert.match(cover.summary, /50 % en Yerba Buena Oeste/)
  assert.doesNotMatch(cover.headline, /Sur/)
  assert.doesNotMatch(cover.summary, /Sur sigue sin luz/)
})

test('El cierre del clásico distingue una limitación de un apagón total', () => {
  const match = { ...story, id: 'clasico' }
  const half = advance(e.order(e.createGame(), mode('norte', 'limited')))
  const matchCover = edition(half, 'arde', match)
  assert.match(matchCover.headline, /clásico.*Norte a media luz/)
  assert.match(matchCover.summary, /45 min equivalentes/)
  assert.doesNotMatch(matchCover.summary, /45 min seguidos|todos los sectores|a oscuras/i)
  let dark = e.createGame()
  for (const zone of city.zones) dark = e.order(dark, mode(zone.id, 'off'))
  const end = advance(dark)
  assert.match(edition(end, 'arde').headline, /Apagón total/)
  assert.match(edition(end, 'vereda').summary, /7 sectores quedaron sin luz/)
})

test('Las dos redacciones distinguen las seis guardias aunque todas terminen reconectadas', () => {
  const cut = advance(e.order(e.createGame(), mode('centro', 'off')), 25)
  const end = advance(e.order(cut, mode('centro', 'full')))
  const ids = ['guardia-diciembre', 'navidad', 'cerro', 'clasico', 'madrugada', 'blackout']
  for (const outlet of ['vereda', 'arde'] as const) {
    const covers = ids.map(id => edition(end, outlet, { ...story, id }))
    assert.equal(new Set(covers.map(c => c.headline)).size, 6)
    for (const cover of covers) assert.match(cover.summary, /25 min equivalentes/)
  }
})

test('Las portadas separan la hora prometida del servicio final aunque cambie el mismo minuto', () => {
  const announce = e.order(e.order(e.createGame(), mode('centro', 'limited')), { type: 'promise', zone: 'centro' })
  const missed = advance(e.order(advance(announce, 60), mode('centro', 'full')))
  const kept = advance(e.order(advance(e.order(announce, mode('centro', 'full')), 60), mode('centro', 'off')))
  for (const outlet of ['vereda', 'arde'] as const) {
    const negative = edition(missed, outlet)
    const positive = edition(kept, outlet)
    assert.match(negative.summary, /00:30.*Centro no tuvo el 100 % prometido/)
    assert.match(negative.summary, /Todos los sectores cerraron con luz plena/)
    assert.match(positive.summary, /00:30.*Centro tuvo luz plena tal como se anunció/)
    assert.match(positive.summary, /sin luz/)
    assert.doesNotMatch(positive.headline, /no cumplieron|faltó a su palabra/)
  }
})

test('El parte de equipos distingue las reparaciones de las salidas con horas extra', () => {
  const fault: Story = { ...story, events: [
    { at: 0, type: 'fault', zone: 'norte', repair: 15, job: 'Intervención de prueba' },
    { at: 0, type: 'fault', zone: 'sur', repair: 15, job: 'Intervención de prueba' },
  ] }
  const engine = createEngine(city, fault, { teams: tucumanTeams })
  const g = advance(engine.order(engine.createGame(), { type: 'dispatch', zone: 'norte', overtime: true }), 90, engine)
  const paper = closingEdition(city, fault, g, engine.report(g), 'vereda')
  assert.match(paper.summary, /resolvieron 1 de 2 averías/)
  assert.match(paper.summary, /una salida con horas extra/)
  assert.match(closingEdition(city, fault, g, engine.report(g), 'arde').summary, /Una avería quedó pendiente/)
})

test('Los medios no leen la conversación privada y cambiar de edición conserva la partida', () => {
  const g = advance(e.createGame())
  const before = e.save(g)
  const publicOnly = new Proxy(g, {
    get(target, key, receiver) {
      if (key === 'family' || key === 'messages') throw new Error('Dato privado')
      return Reflect.get(target, key, receiver)
    },
  })
  for (const outlet of outlets) {
    const paper = closingEdition(city, story, publicOnly, e.report(g), outlet)
    assert.deepEqual(paper, edition(g, outlet))
  }
  assert.equal(e.save(g), before)
})
