import { test } from 'node:test'
import assert from 'node:assert/strict'
import { idleCoach } from '../src/coach/idle'

// Reloj del navegador simulado, un tick cada medio segundo como máximo.
function guard() {
  const coach = idleCoach()
  let now = 80_000
  coach.reset(now)
  function wait(ms: number, key = 'misión', urgent = false, eligible = true) {
    const results: number[] = []
    const start = now
    do {
      now = Math.min(now + 500, start + ms)
      if (coach.tick(now, { eligible, urgent, key })) results.push(now - start)
    } while (now < start + ms)
    return results
  }
  return {
    wait,
    interact: () => coach.interact(now),
    dismiss: () => coach.dismiss(now),
    restart: () => coach.reset(now),
    jump: (ms: number) => { now += ms },
  }
}

test('La primera sugerencia espera 25 s en calma o 12 s en una urgencia', () => {
  const normal = guard()
  assert.deepEqual(normal.wait(24_999), [])
  assert.deepEqual(normal.wait(1), [1])
  assert.deepEqual(normal.wait(0), [])
  const fault = guard()
  assert.deepEqual(fault.wait(11_999, 'avería', true), [])
  assert.deepEqual(fault.wait(1, 'avería', true), [1])
})

test('Interactuar reinicia la espera y una clave vacía no consume una aparición', () => {
  const g = guard()
  assert.deepEqual(g.wait(24_000), [])
  g.interact()
  assert.deepEqual(g.wait(24_000), [])
  assert.deepEqual(g.wait(5_000, ''), [])
  assert.deepEqual(g.wait(500, 'energía'), [500])
  g.interact()
  assert.deepEqual(g.wait(60_000, 'cuadrillas'), [60_000])
})

test('Cambiar de pista exige 60 s o 30 s en urgencia y cada clave espera 120 s', () => {
  const g = guard()
  assert.deepEqual(g.wait(25_000, 'red'), [25_000])
  assert.deepEqual(g.wait(30_000, 'avería', true), [30_000])
  assert.deepEqual(g.wait(60_000, 'radio'), [60_000])
  assert.deepEqual(g.wait(30_000, 'red', true), [30_000])
  assert.deepEqual(g.wait(30_000, 'avería', true), [30_000])
  assert.deepEqual(g.wait(120_000, 'avería', true), [120_000])
})

test('Una ventana abierta interrumpe la inactividad y congela los plazos entre pistas', () => {
  const g = guard()
  assert.deepEqual(g.wait(24_000), [])
  assert.deepEqual(g.wait(300_000, 'misión', false, false), [])
  assert.deepEqual(g.wait(0), [])
  assert.deepEqual(g.wait(25_000), [25_000])
  assert.deepEqual(g.wait(10_000, 'energía'), [])
  assert.deepEqual(g.wait(180_000, 'energía', true, false), [])
  assert.deepEqual(g.wait(0, 'energía'), [])
  assert.deepEqual(g.wait(50_000, 'energía'), [50_000])
})

test('Al despertar el dispositivo no se entrega una pista acumulada', () => {
  const g = guard()
  assert.deepEqual(g.wait(11_000, 'déficit', true), [])
  g.jump(300_000)
  assert.deepEqual(g.wait(0, 'déficit', true), [])
  assert.deepEqual(g.wait(12_000, 'déficit', true), [12_000])
})

test('Cerrar da 90 s de respiro, incluso si se interactúa, hasta una nueva guardia', () => {
  const g = guard()
  assert.deepEqual(g.wait(25_000), [25_000])
  g.dismiss()
  assert.deepEqual(g.wait(30_000, 'corte', true), [])
  g.interact()
  assert.deepEqual(g.wait(60_000, 'corte', true), [60_000])
  g.dismiss()
  g.restart()
  assert.deepEqual(g.wait(12_000, 'corte', true), [12_000])
})
