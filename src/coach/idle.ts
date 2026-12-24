type Situation = { eligible: boolean; urgent: boolean; key: string }

const MAX_GAP = 5_000
const REPEAT = 120_000
const DISMISS = 90_000

/**
 * Un reloj por guardia. El controlador pasa tiempos monotónicos en ms y llama
 * a tick cada medio segundo, también cuando no se pueden mostrar sugerencias.
 * Solo un tick que devuelve true consume la oportunidad de mostrar esa pista.
 * La clave identifica la situación y se conserva aunque cambien los MW.
 */
export function idleCoach() {
  let last: number | undefined
  let running = false
  let elapsed = 0
  let quietSince = 0
  let mutedUntil = 0
  let shownAt = -Infinity
  const recent = new Map<string, number>()

  // Al volver al tablero se exige otra espera continua. Los intervalos sin
  // observaciones fiables tampoco acortan el descanso entre sugerencias.
  function advance(now: number, eligible: boolean) {
    const delta = last === undefined ? 0 : now - last
    if (eligible && running && delta >= 0 && delta <= MAX_GAP) elapsed += delta
    else quietSince = elapsed
    last = now
    running = eligible
  }

  function reset(now: number) {
    last = now
    running = true
    elapsed = quietSince = mutedUntil = 0
    shownAt = -Infinity
    recent.clear()
  }

  function interact(now: number) {
    advance(now, running)
    quietSince = elapsed
  }

  function dismiss(now: number) {
    interact(now)
    mutedUntil = elapsed + DISMISS
  }

  function tick(now: number, { eligible, urgent, key }: Situation) {
    advance(now, eligible)
    if (!eligible || !key || elapsed < mutedUntil) return false
    if (elapsed - quietSince < (urgent ? 12_000 : 25_000)) return false
    if (elapsed - shownAt < (urgent ? 30_000 : 60_000)) return false
    for (const [id, at] of recent) {
      if (elapsed - at >= REPEAT) recent.delete(id)
    }
    if (recent.has(key)) return false
    recent.set(key, elapsed)
    shownAt = elapsed
    return true
  }

  return { reset, interact, tick, dismiss }
}
