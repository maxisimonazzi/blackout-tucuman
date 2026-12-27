import type { Choice, City, Game, Metrics, Mode, Point, Report, Sector, Story, ZoneMetrics, ZoneState } from './types'
import { generation } from './grid'
import { current, hydroPower, mobileSupport } from './sources'
import { claimSummary } from './claim'
import { available as crewAvailable, teamSummary } from './teams'

export const LIMIT = 20
/** Margen para orientarse. Se usa una sola vez, aunque el relé se enfríe. */
export const DEFICIT_GRACE = 5
export const RATE: Record<Mode, number> = { full: 1, limited: 0.5, off: 0 }
const PEAK = 0.25
export const DECAY = PEAK / 15
export const clamp = (n: number) => Math.max(0, Math.min(n, 100))

/** La misma saturación antes y después de responder. No se anticipan averías. */
export function reservesAfter(g: Pick<Game,'water'|'hospital'>, option: Choice) {
  return { water: clamp(g.water + (option.water ?? 0)), hospital: clamp(g.hospital + (option.hospital ?? 0)) }
}

export function reserveForecast(g: Pick<Game,'water'|'hospital'>, option: Choice, criticalOnly = false) {
  const next = reservesAfter(g, option)
  const affected = (['water','hospital'] as const).filter(s=>option[s])
  const critical = affected.some(s=>next[s]<=30)
  if (!affected.length || criticalOnly && !critical) return ''
  const percent = (n:number) => n > 0 && n < .5 ? '<1' : n > 30 && n < 30.5 ? '>30' : String(Math.round(n))
  const details = affected.map(s=>(s==='water'?'Agua ':'Hospital ')+percent(next[s])+' %')
  if (critical) details.push(affected.some(s=>!next[s])?'Reserva agotada':'Reserva crítica')
  return details.join(' · ')
}

export function formatTime(story: Story, minute: number): string {
  const t = Math.floor(story.start + minute)
  return [Math.floor((t % 1440) / 60), t % 60].map(n => String(n).padStart(2, '0')).join(':')
}

function linear(table: Point[], t: number): number {
  for (let i = 1; i < table.length; i++) {
    const [b, y] = table[i]
    if (t <= b) {
      const [a, x] = table[i - 1]
      return x + (y - x) * (t - a) / (b - a)
    }
  }
  return table[table.length - 1][1]
}

/** Arranque adicional sobre la fracción reconectada. El costo previo sigue activo. */
export function switchTo(z: ZoneState, mode: Mode): ZoneState {
  const increase = Math.max(0, RATE[mode] - RATE[z.mode])
  return { ...z, mode, surge: Math.min(PEAK, z.surge + PEAK * increase) }
}

export function loadFor(z: ZoneState, demand: number) {
  const fraction = z.fault ? 0 : RATE[z.mode]
  const surgeMW = Math.min(PEAK * fraction, z.surge) * demand
  return { fraction, surgeMW, load: demand * fraction + surgeMW }
}

export function read(city: City, story: Story, game: Game): Metrics {
  const t = game.minute
  const weather = current(story.weather, t)
  const temperature = linear(story.temperature, t)
  const heat = Math.max(0.8, Math.min(1.35, 1 + (temperature - 28) * 0.014))
  const supply = current(story.supply, t)
  const upstream = Math.max(0, supply + game.bonuses.reduce((sum, b) => sum + b.mw, 0)) + hydroPower(game, supply)
  const zones: Record<string, ZoneMetrics> = {}
  let users = 0
  let offline = 0
  let load = 0
  let demand = 0
  for (const sector of city.zones) {
    const requested = sector.baseMW * heat * linear(sector.profile, (story.start + t) % 1440)
    const actual = loadFor(game.zones[sector.id], requested)
    const crew = game.crews.find(c => c.zone === sector.id && c.kind !== 'inspection') ?? null
    zones[sector.id] = { demand: requested, ...actual, crew }
    demand += requested
    load += actual.load
    users += sector.users
    offline += sector.users * (1 - actual.fraction)
  }
  const available = upstream + (game.grid ? generation(city, game.grid, zones) : (mobileSupport(story,game)?.mw ?? 0))
  const margin = available - load
  return {
    time: formatTime(story, t), day: Math.floor((story.start + t) / 1440),
    weather, temperature, available, load, demand, users, offline: Math.round(offline),
    freeCrews: game.crews.filter(crewAvailable).length,
    coverage: 100 * (1 - offline / users), margin, tripIn: margin < 0 ? LIMIT - game.overload : null,
    zones,
  }
}

export function responseTime(sector: Sector, m: Metrics) {
  const factor = m.weather === 'storm' ? 1.5 : m.weather === 'rain' ? 1.25 : 1
  return Math.ceil(sector.travel * factor)
}

/** Desconexión automática. Evita servicios esenciales mientras haya alternativas. */
export function autoTrip(city: City, game: Game, metrics: Metrics): Sector | undefined {
  const cost = (s: Sector) => metrics.zones[s.id].load / (1 + game.zones[s.id].outage / 120)
  return city.zones
    .filter(s => metrics.zones[s.id].load > 0)
    .sort((a, b) => Number(!!a.service) - Number(!!b.service) || cost(b) - cost(a))[0]
}

export function evaluate(city: City, story: Story, game: Game): Report {
  let worst = city.zones[0]
  let total = 0
  let lost = 0
  for (const z of city.zones) {
    total += z.users
    const outage = game.zones[z.id].outage
    lost += z.users * outage
    if (outage > game.zones[worst.id].outage) worst = z
  }
  const averageOutage = lost / total
  const worstOutage = game.zones[worst.id].outage
  const span = story.duration
  const s = game.stats
  const pending = s.faults - s.repairs
  const red = Math.max(0, s.deficitMinutes - DEFICIT_GRACE)
  // En Red, pasar la mitad del turno en rojo agota el rubro incluso con un
  // faltante diminuto. El riesgo crece con la porción de carga sin respaldo.
  const risk = (2 * red + 4 * s.deficitExposure) / span
  const unserved = averageOutage + s.deficitExposure
  const { offline } = read(city, story, game)
  const part = (label: string, max: number, ratio: number) =>
    ({ label, max, points: Math.round(max * clamp(ratio * 100) / 100) })
  const parts = [
    part('Servicios esenciales', 30, 1 - (4 * s.emergencyMinutes + s.lowHospitalMinutes) / span),
    part('Continuidad', 25, 1 - unserved / (0.44 * span)),
    // La equidad nunca supera la proporción de servicio efectivamente sostenida.
    part('Equidad', 15, Math.min(1 - unserved / span,
      1 - (worstOutage - averageOutage) / (0.5 * span))),
    part('Agua', 10, 1 - (4 * s.dryMinutes + s.lowWaterMinutes) / span),
    part('Red', 10, 1 - s.trips * 0.16 - pending * 0.2 - risk),
    part('Confianza', 10, game.trust / 100),
  ]
  const score = parts.reduce((sum, p) => sum + p.points, 0)
  const key = score >= (story.starTarget ?? 85) && offline === 0 ? 'excellent' : score >= 65 && offline < total / 5 ? 'good' : score >= 45 ? 'poor' : 'bad'
  const detail = pending
    ? pending === 1 ? 'Quedó una avería pendiente.' : `Quedaron ${pending} averías pendientes.`
    : offline > 0
      ? 'Las cuadrillas completaron sus tareas. Quedaban sectores por reconectar.'
      : worstOutage > 0 && !game.claim ? 'La última cuadra recibió luz antes del relevo.' : 'Todos los sectores tenían servicio al cierre.'
  const cost = worstOutage > 0
    ? `${worst.name} acumuló la mayor espera, con ${Math.round(worstOutage)} min equivalentes sin luz.`
    : 'La guardia terminó sin cortes.'
  const stress = red ? `La red estuvo ${s.deficitMinutes} min en rojo. Tras los primeros ${DEFICIT_GRACE} min, el déficit cuenta en la nota.` : ''
  return {
    score, headline: story.endings[key], summary: [detail, cost, stress, claimSummary(game), teamSummary(game)].filter(Boolean).join(' '),
    parts, worstZone: worst.id, worstOutage, averageOutage,
  }
}
