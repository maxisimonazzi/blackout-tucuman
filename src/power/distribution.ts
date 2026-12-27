import type { Game, Metrics, Story } from '../core'
import { current, hydroPower, mobileSupport } from '../core/sources'

/**
 * Reparto ficticio del cupo tucumano. Son MW entregados al área de juego.
 * El enlace permite transportar generación. No constituye otra central.
 */
export function distribution(story: Story, game: Game, metrics: Metrics, local: number) {
  const supply = current(story.supply, game.minute)
  const wet = metrics.weather === 'storm' || metrics.weather === 'rain'
  const scale = Math.min(1, supply / 160)
  const escaba = Math.round((wet ? 12 : 9) * scale)
  const cadillal = Math.round((wet ? 7 : 5) * scale)
  const pueblo = Math.round((wet ? 8 : 6) * scale)
  const water = escaba + cadillal + pueblo
  const independencia = Math.min(88, Math.round(supply * 0.26))
  const link = supply - water - independencia
  const bracho = Math.round(link * 0.78)
  const national = link - bracho
  const agreements = Math.max(-supply, game.bonuses.reduce((sum, b) => sum + b.mw, 0))
  const boost = hydroPower(game, supply)
  const mobile=mobileSupport(story, game)
  const total = bracho + national + independencia + water + agreements + boost + local + (mobile?.mw ?? 0)
  return {
    escaba, cadillal, pueblo, independencia, bracho, national, link, supply, agreements, boost, local, mobile, total,
    status: !supply ? 'Sin enlace' : supply < metrics.demand ? 'Cupo parcial' : 'Conectado',
  }
}
