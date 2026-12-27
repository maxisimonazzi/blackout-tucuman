import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, type Game, type Mode, type Story } from '../src/core'
import { city } from '../src/content/tucuman/city'
import { story as guardia } from '../src/content/tucuman/guardia'
import { interviews, type Interview } from '../src/phone/interviews'
import { regulatorReply, roundHeadline, type Company } from '../src/phone/utilities'
import { papers, type Outlet } from '../src/phone/newsroom'
import { count, decimal } from '../src/ui'
import { entidades } from '../src/content/tucuman/entidades'

const outlets = Object.keys(papers) as Outlet[]
const story: Story = {
  ...guardia, duration: 240, supply: [[0, 1500]], temperature: [[0, 39]],
  weather: [[0, 'sun']], events: [],
}
const engine = createEngine(city, story, { urban: true })
const switchTo = (g: Game, zone: string, mode: Mode) => engine.order(g, { type: 'mode', zone, mode })
function run(g: Game, minutes: number) {
  for (let i = 0; i < minutes; i++) g = engine.step(g)
  return g
}
function article(g: Game, id: Interview['id'], outlet: Outlet = 'hora') {
  return interviews(city, g, engine.metrics(g), outlet).find(note => note.id === id)!
}
function text(note: Interview) {
  return [note.headline, note.lead, ...note.dialogue.flatMap(turn => [turn.q, turn.a])].join(' ')
}

test('Las letras destacadas forman las cuatro siglas y cada entrevistado tiene su ficha', () => {
  const identities = Object.keys(entidades)
  assert.deepEqual(identities, ['edeta', 'transnohay', 'transenero', 'ersiesta'])
  for (const [id, ficha] of Object.entries(entidades)) {
    assert.equal(ficha.nombre.map(([initial]) => initial).join('').toLowerCase(), id)
    assert.ok(ficha.rubro && ficha.lema)
  }
  for (const outlet of outlets) {
    const g = switchTo(engine.createGame(), 'centro', 'off')
    const edition = interviews(city, g, engine.metrics(g), outlet)
    assert.deepEqual(edition.map(item => item.id).filter(id => Object.hasOwn(entidades, id)), identities)
    assert.doesNotMatch(JSON.stringify([edition, regulatorReply(outlet)]), /\b(EDET|TRANSNOA|TRANSENER|ERSEPT)\b/i)
  }
})

test('Cada medio tiene siete entrevistas y sus propias repreguntas para los mismos cargos', () => {
  const g = engine.createGame()
  const before = engine.save(g)
  const all = outlets.map(outlet => interviews(city, g, engine.metrics(g), outlet))
  for (const edition of all) {
    assert.deepEqual(edition.map(note => [note.id, note.role]), [
      ['edeta', 'Vocera de EDETA'], ['transnohay', 'Jefe de turno de TRANSNOHAY'], ['transenero', 'Vocero de TRANSENERO'],
      ['ersiesta', 'Interventor del ERSIESTA'], ['provincia', 'Gobernador'],
      ['municipio', 'Intendenta'], ['oposicion', 'Legislador opositor'],
    ])
    for (const note of edition) {
      assert.equal(note.dialogue.length, 4)
      assert.ok(note.headline && note.lead)
      assert.doesNotMatch(text(note), /[;:]|undefined|NaN/)
      for (const { q, a } of note.dialogue) {
        assert.ok(q.length > 10 && q.length <= 125)
        assert.ok(a.length > 10 && a.length <= 185)
      }
    }
  }
  for (let i = 0; i < all[0].length; i++) {
    assert.equal(new Set(all.map(notes => notes[i].headline)).size, 3)
    for (let j = 0; j < 4; j++) assert.equal(new Set(all.map(notes => notes[i].dialogue[j].q)).size, 3)
  }
  assert.equal(engine.save(g), before)
  assert.deepEqual(interviews({ ...city, id: 'otra' }, g, engine.metrics(g), 'hora'), [])
})

test('Desde cualquiera de las tres empresas se completa la ronda y se vuelve al primer vocero', () => {
  const starts: Company[] = ['edeta','transnohay','transenero']
  for (const g of [engine.createGame(),switchTo(engine.createGame(), 'centro', 'off')]) {
    const before = engine.save(g)
    for (const start of starts) {
      const challenges = new Set<string>()
      for (const outlet of outlets) {
        let id = start
        const visited = new Set<Company>()
        for (let i = 0; i < starts.length; i++) {
          assert.ok(!visited.has(id))
          visited.add(id)
          const from = article(g, id, outlet)
          assert.ok(from.referral)
          if (!i) challenges.add(from.referral.challenge)
          const next = article(g, from.referral.to, outlet)
          assert.ok(next.referral)
          assert.ok(from.dialogue[0].a.includes(next.id.toUpperCase()))
          assert.ok(next.referral.challenge.includes(from.id.toUpperCase()))
          assert.ok(from.referral.comeback.q.includes(next.id.toUpperCase()))
          assert.ok(from.referral.comeback.a.length <= 185)
          id = next.id
        }
        assert.equal(id, start)
      }
      assert.equal(challenges.size, 3)
    }
    assert.equal(before, engine.save(g))
  }
  assert.equal(new Set(outlets.map(o => regulatorReply(o).a)).size, 3)
  assert.equal(new Set(outlets.map(o => roundHeadline(o, 1))).size, 3)
  assert.match(roundHeadline('arde', 1), /antes que la luz/)
  assert.doesNotMatch(roundHeadline('arde', 0), /antes que la luz/)
})

test('La excusa cambia antes del corte, durante la espera y tras el regreso del servicio', () => {
  const start = engine.createGame()
  const cut = run(switchTo(start, 'sur', 'off'), 17)
  const restored = switchTo(cut, 'sur', 'full')
  for (const outlet of outlets) {
    for (const id of ['edeta','transnohay','transenero'] as const) {
      const replies = [start,cut,restored].map(g => article(g,id,outlet).dialogue[0].a)
      assert.equal(new Set(replies).size,3)
      for (const reply of replies) assert.ok(reply.length <= 185)
    }
    assert.ok(article(cut,'edeta',outlet).lead.includes(count(engine.metrics(cut).offline)))
    assert.match(text(article(cut,'transnohay',outlet)), /39,0 °C.*MW de margen/)
    assert.match(text(article(cut,'transenero',outlet)), /Sur van 17 min equivalentes/)
    assert.match(article(restored,'transenero',outlet).lead, /luz plena/)
    assert.match(article(restored,'edeta',outlet).dialogue[0].a, /volvió.*TRANSNOHAY/)
    assert.equal(article(cut,'ersiesta',outlet).referral,undefined)
  }
})

test('Se distinguen cobertura plena, suministro limitado, corte de sector y apagón total', () => {
  const g = engine.createGame()
  assert.match(text(article(g, 'ersiesta')), /Todos los sectores figuran con luz plena/)
  const half = switchTo(g, 'marcos', 'limited')
  assert.match(text(article(half, 'ersiesta')), /este de Yerba Buena hay suministro al 50 %/)
  const cut = run(switchTo(half, 'sur', 'off'), 15)
  for (const outlet of outlets) {
    const regulator = article(cut, 'ersiesta', outlet)
    assert.ok(regulator.lead.includes(count(engine.metrics(cut).offline)))
    assert.match(regulator.dialogue[0].a, /Sur sigue cortada la luz/)
    assert.match(article(cut, 'oposicion', outlet).lead, /Sur van 15 min equivalentes/)
  }
  let dark = g
  for (const z of city.zones) dark = switchTo(dark, z.id, 'off')
  assert.match(text(article(dark, 'ersiesta', 'arde')), /apagón total/)
})

test('La repregunta por la hora recoge el compromiso público y su resultado al vencer', () => {
  const g = switchTo(engine.createGame(), 'centro', 'limited')
  const pledge = engine.order(g, { type: 'promise', zone: 'centro' })
  const pending = run(pledge, 55)
  const failed = switchTo(run(pending, 5), 'centro', 'full')
  const kept = switchTo(run(switchTo(pending, 'centro', 'full'), 5), 'centro', 'off')
  for (const outlet of outlets) {
    assert.match(article(pending, 'ersiesta', outlet).dialogue[2].a, /Faltan 5 min.*Centro/)
    assert.match(article(failed, 'ersiesta', outlet).dialogue[2].a, /incumplimiento/)
    assert.match(article(kept, 'ersiesta', outlet).dialogue[2].a, /hubo luz plena a la hora pactada/)
    assert.match(article(kept, 'ersiesta', outlet).dialogue[0].a, /Centro sigue cortada/)
  }
})

test('La intendenta responde por los cruces, los desvíos, el corredor y la reserva de agua', () => {
  const cut = switchTo(engine.createGame(), 'oeste', 'off')
  const traffic = run(cut, 10)
  assert.match(article(traffic, 'municipio').dialogue[1].a, /Para ir al Oeste, 6 min extra/)
  const protest = run(traffic, 105)
  assert.equal(protest.water, 0)
  assert.match(article(protest, 'municipio').dialogue[1].a, /18 min extra/)
  assert.match(article(protest, 'municipio').lead, /Se agotó la reserva de agua/)
  const open = engine.order(protest, { type: 'corridor', zone: 'oeste' })
  assert.match(article(open, 'municipio', 'arde').dialogue[1].a, /demora extra es cero/)
  const restored = run(switchTo(open, 'oeste', 'full'), 50)
  assert.match(article(restored, 'municipio').lead, /no registra demoras/)
})

test('El margen y las averías cambian las respuestas sin anticipar el guion', () => {
  const match = createEngine(city, {
    ...story, id: 'clasico', supply: [[0, 0]], events: [
      { type: 'fault', at: 1, zone: 'sur', repair: 10, job: 'Falla de prueba' },
    ],
  })
  const init = match.createGame()
  const m = match.metrics(init)
  const first = interviews(city, init, m, 'arde')
  assert.ok(first.find(n => n.id === 'provincia')!.lead.includes('Faltan ' + decimal(-m.margin) + ' MW'))
  assert.match(first.find(n => n.id === 'municipio')!.headline, /clásico/)
  assert.match(first.find(n => n.id === 'oposicion')!.lead, /no se registraron averías/)
  const fault = match.step(init)
  assert.match(interviews(city, fault, match.metrics(fault), 'vereda').find(n => n.id === 'oposicion')!.lead, /única avería de sector sigue pendiente/)
})

test('Las entrevistas se reproducen al retomar y no leen el chat, sus mensajes ni reclamos privados', () => {
  const g = run(switchTo(engine.createGame(), 'norte', 'off'), 20)
  const loaded = engine.load(engine.save(g))!
  const publicState = new Proxy(loaded, {
    get(target, key, receiver) {
      if (['family', 'messages', 'claim', 'choices', 'decision'].includes(String(key))) throw new Error('Dato ajeno al parte')
      return Reflect.get(target, key, receiver)
    },
  })
  const metrics = engine.metrics(g)
  for (const outlet of outlets) {
    assert.deepEqual(interviews(city, publicState, metrics, outlet), interviews(city, g, metrics, outlet))
  }
})
