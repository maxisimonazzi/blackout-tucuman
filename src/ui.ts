import type { Game, Weather, Mode } from './core'
export type Layer = 'grid' | 'crew' | 'places'
export const temps: Record<Weather, string> = {
  sun: 'Calor extremo',
  cloud: 'Nublado',
  rain: 'Lluvia',
  storm: 'Tormenta',
  clear: 'Despejado',
}
export const modes: Record<Mode, string> = { full: 'Pleno', limited: 'Limitado', off: 'Sin luz' }
export const roundMW = (x: number) => Math.round(x)
export const decimal = (x: number) => x.toFixed(1).replace('.', ',')
export const signed = (x: number) => (x > 0 ? '+' : '') + decimal(x)
export const count = (x: number) => Math.round(x).toLocaleString('es-AR')
export function duration(value: number, compact = false) {
  const minutes = Math.round(value)
  if (minutes < 60) return minutes + ' min'
  return Math.floor(minutes / 60) + ' h ' + String(minutes % 60).padStart(2, '0') + (compact ? '' : ' min')
}
export const zoneMode = (g: Game, id: string) =>
  g.zones[id].fault
    ? g.crews.some((c) => c.zone === id)
      ? 'En reparación'
      : 'Avería'
    : modes[g.zones[id].mode]
