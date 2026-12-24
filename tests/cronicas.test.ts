import { test } from 'node:test'
import assert from 'node:assert/strict'
import { episodes } from '../src/content'
import { callsFor } from '../src/phone/inbox'
import { callHeadline, pressTitle } from '../src/phone/vereda'

const outlets = ['hora', 'vereda', 'arde'] as const

test('Las tres redacciones cubren los 40 desenlaces y respetan el parte recibido', () => {
  const titles = new Set<string>()
  let count = 0
  for (const { city, story } of episodes.filter(e => e.city.id === 'tucuman')) {
    for (const e of story.events) {
      if (e.type !== 'decision') continue
      for (const option of e.decision.options) {
        const choices: Record<string, string> = { [e.decision.id]: option.id }
        assert.deepEqual(callsFor(story, { minute: e.at - 1, choices }), [])
        assert.deepEqual(callsFor(story, { minute: e.at, choices: {} }), [])
        const [call] = callsFor(story, { minute: e.at, choices })
        assert.ok(call)
        Object.freeze(call)
        const [hora, vereda, arde] = outlets.map(o => callHeadline(o, city.id, story.id, call))
        assert.equal(hora, pressTitle(city.id, story.id, call))
        assert.equal(call.result, option.result)
        assert.equal(call.detail, option.detail)
        assert.match(arde, /¡[^!]+!/)
        for (const title of [hora, vereda, arde]) {
          const key = story.id + '/' + call.id + '.' + call.chosen
          assert.ok(title.trim() && title.length <= 80, key)
          assert.notEqual(title, call.answer, key)
          assert.doesNotMatch(title, /[:;«»“”"\d]/)
          assert.ok(!titles.has(title), title)
          titles.add(title)
        }
        count++
      }
    }
  }
  assert.equal(count, 40)
  assert.equal(titles.size, 120)
})

test('Una ciudad, episodio o alternativa sin cobertura conserva la respuesta elegida', () => {
  const { story } = episodes[0]
  const [call] = callsFor(story, { minute: story.duration, choices: { siesta: 'galerias' } })
  assert.ok(call)
  for (const outlet of outlets) {
    assert.equal(callHeadline(outlet, 'otra', story.id, call), call.answer)
    assert.equal(callHeadline(outlet, 'tucuman', 'sin-guion', call), call.answer)
    assert.equal(callHeadline(outlet, 'tucuman', story.id, { ...call, chosen: 'otra' }), call.answer)
    assert.equal(callHeadline(outlet, 'tucuman', story.id, { ...call, id: 'otra' }), call.answer)
  }
})

test('Las crónicas del clásico distinguen las tandas de la apertura de los patios', () => {
  const story = episodes.find(e => e.story.id === 'clasico')!.story
  for (const chosen of ['tandas', 'patio']) {
    const [call] = callsFor(story, { minute: story.duration, choices: { descanso: chosen } })
    for (const outlet of outlets) {
      const title = callHeadline(outlet, 'tucuman', story.id, call)
      assert.match(title, chosen === 'tandas' ? /fila/ : /patios/)
      assert.doesNotMatch(title, chosen === 'tandas' ? /patios/ : /fila/)
    }
  }
})
