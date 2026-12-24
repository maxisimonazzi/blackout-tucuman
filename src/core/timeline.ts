import type { Game, Mode } from './types'

export interface SupplyPeriod {
  from: number
  to: number
  mode: Mode
}

/** Las órdenes dadas en pausa comparten minuto. Solo la última se mantiene en el tiempo. */
export function timeline(game: Game, zone: string): SupplyPeriod[] {
  const periods: SupplyPeriod[] = []
  let from = 0
  let mode: Mode = 'full'
  for (const msg of game.messages) {
    if (msg.zone !== zone || !msg.mode || mode === msg.mode) continue
    if (msg.minute > from) periods.push({ from, to: msg.minute, mode })
    from = msg.minute
    mode = msg.mode
  }
  if (from < game.minute) periods.push({ from, to: game.minute, mode })
  return periods
}
