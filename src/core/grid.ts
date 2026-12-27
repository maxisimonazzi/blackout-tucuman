import type { Branch, Bus, City, Game, GridCommand, GridState, Metrics, Story, ZoneMetrics } from './types'
import type { Notify } from './claim'

/**
 * Red de juego abstracta. La distribución de cargas depende de la potencia base de los
 * sectores, nunca del plano de una ciudad ni de una red de distribución real.
 */
export const BUSES: Bus[] = ['A', 'B', 'C']
const names: Record<Bus, string> = { A: 'Aurora', B: 'Bruma', C: 'Cuarzo' }
const REARM = 20
const COOLING = 4
const unit = (): Branch => ({ line: 0, transformer: 0, tripped: null })
const power = (city: City) => Math.max(1, Math.round(city.zones.reduce((sum, z) => sum + z.baseMW, 0) * 0.14))
const reserve = (story: Story) => Math.max(1, Math.min(120, Math.ceil(story.duration / 6)))
const isBus = (value: Bus) => BUSES.includes(value)
const component = (part: 'line' | 'transformer') => part === 'line' ? 'línea' : 'transformador'

export function network(city: City, story: Story) {
  const routes: Record<string, Bus> = {}
  const weighted: Record<Bus, number> = { A: 0, B: 0, C: 0 }
  for (const sector of [...city.zones].sort((a, b) => b.baseMW - a.baseMW)) {
    const bus = BUSES.reduce((best, b) => weighted[b] < weighted[best] ? b : best)
    routes[sector.id] = bus
    weighted[bus] += sector.baseMW
  }
  // Si una ciudad tiene menos de tres zonas, aún puede trasladar carga a un bus vacío.
  const fallback = Math.max(1, ...Object.values(weighted))
  const ratings = { ...weighted }
  for (const id of BUSES) if (!ratings[id]) ratings[id] = fallback
  return { routes, ratings, capacity: power(city), reserve: reserve(story), limit: story.stationLimit }
}
type Network = ReturnType<typeof network>

export function createGrid(net: Network): GridState {
  return {
    routes: { ...net.routes }, branches: { A: unit(), B: unit(), C: unit() },
    generator: null, fuel: net.reserve, transfers: 0, trips: 0,
  }
}

export function copyGrid(grid: GridState): GridState {
  const { A, B, C } = grid.branches
  return { ...grid, routes: { ...grid.routes }, branches: { A: { ...A }, B: { ...B }, C: { ...C } } }
}

/** El grupo sólo entrega a la estación elegida. La potencia ociosa no se cuenta como margen global. */
export function generation(city: City, grid: GridState, zones: Record<string, ZoneMetrics>) {
  const bus = grid.generator
  if (!bus || !grid.fuel || grid.branches[bus].tripped) return 0
  const requested = city.zones.reduce((mw, z) => mw + (grid.routes[z.id] === bus ? zones[z.id].load : 0), 0)
  return Math.min(power(city), requested)
}

export function checkGrid(city: City, story: Story, g: Game, advanced: boolean) {
  const grid = g.grid
  if (!advanced) return grid === undefined
  if (!grid || typeof grid !== 'object' || !grid.routes || typeof grid.routes !== 'object' || Array.isArray(grid.routes) || !grid.branches ||
      Object.keys(grid.routes).length !== city.zones.length || Object.keys(grid.branches).length !== BUSES.length ||
      !Number.isSafeInteger(grid.fuel) || grid.fuel < 0 || grid.fuel > reserve(story) || grid.fuel < reserve(story) - g.minute ||
      !Number.isSafeInteger(grid.transfers) || grid.transfers < 0 ||
      !Number.isSafeInteger(grid.trips) || grid.trips < 0 || grid.trips > 3 * g.minute || grid.trips > g.stats.trips) return false
  for (const id of BUSES) {
    const b = grid.branches[id]
    if (!b || ![b.line, b.transformer].every(n => Number.isFinite(n) && n >= 0 && n <= Math.min(100, g.minute * 8)) ||
        !(b.tripped === null || b.tripped === 'line' || b.tripped === 'transformer') ||
        (!b.tripped && Math.max(b.line, b.transformer) >= 100)) return false
  }
  if (BUSES.filter(id => grid.branches[id].tripped).length > grid.trips) return false
  if (grid.generator !== null && (!isBus(grid.generator) || !grid.fuel || grid.branches[grid.generator].tripped)) return false
  return city.zones.every(z => {
    const route = grid.routes[z.id]
    return isBus(route) && (!grid.branches[route].tripped || g.zones[z.id].mode === 'off')
  })
}

function equipment(loading: number, rating: number, heat: number, isolated: boolean, transformer: boolean) {
  const ratio = loading / rating
  const drift = isolated ? -COOLING
    : ratio > 1 ? Math.min(8, 1.2 + (ratio - 1) * (transformer ? 17 : 20))
      : -Math.max(0.75, 3.2 * (1 - ratio))
  const tripIn = drift <= 0 ? null : Math.max(1, Math.ceil((100 - heat) / drift))
  return { rating, heat, ratio, drift, tripIn }
}

function cooling(b: Branch) {
  return b.tripped ? Math.max(0, Math.ceil((Math.max(b.line, b.transformer) - REARM) / COOLING)) : 0
}

export function inspectGrid(net: Network, state: GridState, m: Metrics, minute: number) {
  const limit = net.limit && minute >= net.limit.from && minute < net.limit.until ? net.limit : undefined
  const buses = BUSES.map(id => {
    const b = state.branches[id]
    const zones = Object.keys(state.routes).filter(z => state.routes[z] === id)
    const load = zones.reduce((sum, z) => sum + m.zones[z].load, 0)
    const local = state.generator === id ? Math.min(net.capacity, load) : 0
    const flow = load - local
    const heat = Math.max(0, m.temperature - 35)
    const storm = m.weather === 'storm' ? 0.81 : m.weather === 'rain' ? 0.92 : 1
    const rating = net.ratings[id] * (limit?.bus === id ? limit.fraction : 1)
    const line = equipment(flow, Math.max(1, Math.round(rating * 1.43 * storm * Math.max(0.75, 1 - heat * 0.012))), b.line, !!b.tripped, false)
    const transformer = equipment(flow, Math.max(1, Math.round(rating * 1.36 * Math.max(0.75, 1 - heat * 0.01))), b.transformer, !!b.tripped, true)
    const peak = Math.max(line.ratio, transformer.ratio)
    const tripIn = Math.min(line.tripIn ?? Infinity, transformer.tripIn ?? Infinity)
    const coolIn = cooling(b)
    return {
      id, name: names[id], zones, load, local, flow, line, transformer, peak,
      tripped: b.tripped, coolIn, tripIn: Number.isFinite(tripIn) ? tripIn : null,
    }
  })
  const danger = buses.filter(b => b.tripIn !== null).sort((a, b) => a.tripIn! - b.tripIn!)[0]
  const out = buses.filter(b => b.tripped).sort((a, b) => a.coolIn - b.coolIn)[0]
  let alert = ''
  if (danger) alert = `${danger.name} · Protección en ${danger.tripIn} min`
  else if (out) alert = `${out.name} · ${out.coolIn ? 'Enfría en ' + out.coolIn + ' min' : 'Lista para rearmar'}`
  else if (state.generator && state.fuel <= 10) alert = `Grupo · ${state.fuel} min de reserva`
  const injection = buses.reduce((sum, b) => sum + b.local, 0)
  return { alert, buses, injection, capacity: net.capacity, reserve: net.reserve, upstream: m.available - injection, limit }
}
export type GridMetrics = ReturnType<typeof inspectGrid>

export function blocked(state: GridState | undefined, cmd: GridCommand): string {
  if (!state) return 'El unifilar requiere el modo avanzado.'
  if (cmd.type === 'transfer') {
    if (typeof cmd.zone !== 'string' || !Object.hasOwn(state.routes, cmd.zone) || !isBus(cmd.to)) return 'Ruta desconocida.'
    if (state.routes[cmd.zone] === cmd.to) return 'Asignación actual.'
    if (state.branches[cmd.to].tripped) return 'La estación de destino está fuera de servicio.'
  } else if (cmd.type === 'generator') {
    if (cmd.at !== null && !isBus(cmd.at)) return 'Estación desconocida.'
    if (state.generator === cmd.at) return 'Configuración actual.'
    if (cmd.at && state.fuel <= 0) return 'Se agotó el combustible de esta guardia.'
    if (cmd.at && state.branches[cmd.at].tripped) return 'Rearmá la estación o elegí otra.'
  } else {
    if (!isBus(cmd.station)) return 'Estación desconocida.'
    const b = state.branches[cmd.station]
    if (!b.tripped) return 'La estación ya está disponible.'
    if (cooling(b)) return `Faltan ${cooling(b)} min de enfriamiento.`
  }
  return ''
}

export function gridAfter(state: GridState, cmd: GridCommand): GridState {
  const next = copyGrid(state)
  if (cmd.type === 'transfer') {
    next.routes[cmd.zone] = cmd.to
    next.transfers++
  } else if (cmd.type === 'generator') {
    next.generator = cmd.at
  } else {
    next.branches[cmd.station].tripped = null
  }
  return next
}

export function operate(g: Game, city: City, cmd: GridCommand, send: Notify) {
  const state = g.grid!
  g.grid = gridAfter(state, cmd)
  if (cmd.type === 'transfer') {
    const name = city.zones.find(z => z.id === cmd.zone)!.name
    send(g, 'system', 'Unifilar', `${name} pasó de ${names[state.routes[cmd.zone]]} a ${names[cmd.to]}. Revisá la carga de destino.`, cmd.zone)
  } else if (cmd.type === 'generator') {
    send(g, 'system', 'Generación local', cmd.at ? `Grupo conectado en ${names[cmd.at]}. Quedan ${state.fuel} min de combustible.` : 'Grupo apagado. Se conserva el combustible restante.')
  } else {
    send(g, 'success', 'Unifilar', `${names[cmd.station]} vuelve a estar disponible. Revisá las transferencias antes de reconectar.`)
  }
}

/** Todas las ramas se integran a partir de la misma foto. Una transferencia recién afecta el minuto siguiente. */
export function advanceGrid(g: Game, net: Network, m: Metrics, send: Notify) {
  const state = g.grid!
  // Se integra el minuto que acaba de transcurrir. La vista ya muestra el siguiente.
  const before = inspectGrid(net, state, m, g.minute - 1)
  if (state.generator) {
    state.fuel--
    if (state.fuel === 10) send(g, 'alert', 'Generación local', 'Quedan 10 min de combustible. Prepará el relevo del grupo.')
    if (!state.fuel) {
      state.generator = null
      send(g, 'alert', 'Generación local', 'Combustible agotado. Revisá el margen y la carga de las estaciones.')
    }
  }
  const lost: Bus[] = []
  for (const bus of before.buses) {
    const branch = state.branches[bus.id]
    const wasHot = Math.max(branch.transformer, branch.line) >= 55
    for (const part of ['line', 'transformer'] as const)
      branch[part] = Math.min(100, Math.max(0, branch[part] + bus[part].drift))
    if (branch.tripped) {
      if (bus.coolIn && !cooling(branch)) send(g, 'success', 'Unifilar', `${bus.name} se enfrió. Ya podés rearmarla desde el unifilar.`)
      continue
    }
    if (Math.max(branch.line, branch.transformer) >= 100) {
      branch.tripped = branch.transformer >= 100 ? 'transformer' : 'line'
      lost.push(bus.id)
      if (state.generator === bus.id) state.generator = null
      state.trips++
      g.stats.trips++
      g.trust = Math.max(0, g.trust - 3)
      send(g, 'alert', 'Protección térmica', `${bus.name} quedó fuera por calentamiento de ${component(branch.tripped)}. Rearme en ${cooling(branch)} min.`, undefined, undefined, 'trip')
    } else if (!wasHot && Math.max(branch.transformer, branch.line) >= 55) {
      send(g, 'alert', 'Unifilar', `${bus.name} se calienta. Transferí carga a otra estación o conectá el grupo local.`)
    }
  }
  for (const id of lost) {
    const zones = Object.keys(state.routes).filter(zone => state.routes[zone] === id)
    const alternatives = inspectGrid(net, state, m, g.minute - 1).buses.filter(b => !b.tripped)
    const spare = (bus: typeof alternatives[number]) => Math.min(bus.line.rating, bus.transformer.rating) - bus.flow
    const backup = alternatives.sort((a, b) => spare(b) - spare(a))[0]
    if (backup) {
      for (const zone of zones) state.routes[zone] = backup.id
      send(g, 'alert', 'Transferencia automática', `La carga de ${names[id]} pasó a ${backup.name}. Evitá otro disparo repartiendo sectores en el unifilar.`)
    } else {
      for (const zone of zones) {
        const sector = g.zones[zone]
        if (sector.mode === 'off') continue
        sector.mode = 'off'
        send(g, 'system', 'Protección térmica', 'Sector desconectado por falta de una estación disponible.', zone, 'off')
      }
      send(g, 'alert', 'Unifilar', 'Todas las estaciones están fuera. Cuando se enfríen, rearmá las ramas y reconectá por etapas.')
    }
  }
}
