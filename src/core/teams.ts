import type { City, Crew, CrewPlan, DispatchOrder, Game, Preview, Sector, TeamSpec } from './types'
import type { Notify } from './claim'

export const REST_MINUTES = 20
export const EXTRA_FATIGUE = 25
export const CHECK_MINUTES = 8

const expFor = (jobs: number) => Math.min(100, 20 * jobs)
const percent = (value: number) => Number.isSafeInteger(value) && value >= 0 && value <= 100
const positive = (value: number) => Number.isSafeInteger(value) && value > 0
const count = (value: number) => Number.isSafeInteger(value) && value >= 0

export function validRoster(city: City, specs: readonly TeamSpec[]) {
  return Array.isArray(specs) && specs.length >= city.crewCount
    && specs.every((s, i) => (s.limit === undefined) === (i < city.crewCount))
    && new Set(specs.map(s => s.name)).size === specs.length
    && specs.every(s => ['repair', 'emergency', 'shortcuts'].includes(s.skill)
      && (s.limit === undefined || positive(s.limit))
      && [s.name, s.departure, s.arrival, s.complete].every(t => typeof t === 'string' && t.trim()))
}

export function createCrews(city: City, specs?: readonly TeamSpec[]): Crew[] {
  return Array.from({ length: specs?.length ?? city.crewCount }, (_, i) => {
    const spec = specs?.[i]
    return {
      id: i + 1, zone: null, start: 0, arrive: 0, end: 0,
      ...(spec ? { team: { ...spec, fatigue: 0, experience: 0, jobs: 0, extras: 0, restUntil: 0 } } : {}),
    }
  })
}

export function copyCrew(c: Crew): Crew {
  return { ...c, ...(c.team ? { team: { ...c.team } } : {}), ...(c.plan ? { plan: { ...c.plan } } : {}) }
}

export const crewName = (c: Crew) => c.team ? `Cuadrilla ${c.id} · ${c.team.name}` : `Cuadrilla ${c.id}`
export const spent = (c: Crew) => !!c.team?.limit && c.team.jobs >= c.team.limit
export const available = (c: Crew) => !c.zone && !c.team?.restUntil && !spent(c)

function unavailable(c: Crew, minute: number) {
  if (c.zone) return `En servicio · ${c.end - minute} min`
  if (c.team?.restUntil) return `Descansa · ${c.team.restUntil - minute} min`
  if (spent(c)) return 'Apoyo agotado por esta guardia.'
  return ''
}

export function restReason(g: Game, crewId: number, duration: number) {
  const c = g.crews.find(t => t.id === crewId)
  if (!c?.team) return 'Este equipo no tiene un turno de descanso.'
  return unavailable(c, g.minute) || (!c.team.fatigue ? 'El equipo ya está descansado.'
    : g.minute + REST_MINUTES > duration ? 'La guardia termina antes del descanso.' : '')
}

export function restCrew(g: Game, crewId: number, send: Notify) {
  const c = g.crews.find(t => t.id === crewId)!
  c.team!.restUntil = g.minute + REST_MINUTES
  send(g, 'system', crewName(c), `Paramos ${REST_MINUTES} minutos a descansar. Avisamos cuando estemos disponibles.`)
}

function workTime(c: Crew, sector: Sector, inspection: boolean, base: number, fatigue: number, overtime: boolean) {
  if (!c.team) return base
  const specialty = inspection || sector.service ? 'emergency' : 'repair'
  const rate = (c.team.skill === specialty ? 0.7 : 1) * (1 + fatigue * 0.006 - c.team.experience * 0.001)
  return Math.max(1, Math.round(base * rate * (overtime ? 0.7 : 1)))
}

function trip(c: Crew, sector: Sector, weather: number, delay: number) {
  const ordinary = sector.travel + weather
  return (c.team?.skill === 'shortcuts' ? Math.max(1, Math.round(ordinary * 0.55)) : ordinary) + delay
}

/** El orden rápido conserva la reserva mientras haya un titular disponible. */
export function forecastCrew(g: Game, cmd: DispatchOrder, sector: Sector, weather: number, delay: number, result: Preview): Preview {
  const fail = (reason: string) => ({ ...result, ok: false, reason })
  const inspection = cmd.type === 'inspect'
  const base = inspection ? CHECK_MINUTES : g.zones[sector.id].fault!.repair
  const overtime = !!cmd.overtime
  const plans: { plan: CrewPlan; reserve: boolean; minutes: number }[] = []
  if (cmd.crewId !== undefined && !g.crews.some(c => c.id === cmd.crewId)) return fail('Móvil desconocido.')
  for (const c of g.crews) {
    if (cmd.crewId !== undefined && c.id !== cmd.crewId) continue
    const reason = unavailable(c, g.minute)
    if (reason) {
      if (cmd.crewId) return fail(reason)
      continue
    }
    const fatigue = c.team?.fatigue ?? 0
    const work = workTime(c, sector, inspection, base, fatigue, overtime)
    if (overtime && (!c.team || c.team.limit || fatigue >= 80 || work >= workTime(c, sector, inspection, base, fatigue, false))) {
      if (cmd.crewId) return fail(fatigue >= 80 ? 'Necesita descansar antes de hacer horas extra.' : 'Horas extra no disponibles para esta salida.')
      continue
    }
    const travel = trip(c, sector, weather, delay)
    const plan = { crewId: c.id, travel, work, delay, weather, overtime, fatigue }
    plans.push({ plan, reserve: !!c.team?.limit, minutes: travel + work })
  }
  plans.sort((a, b) => Number(a.reserve) - Number(b.reserve) || a.minutes - b.minutes)
  const first = plans[0]
  if (!first) return fail(overtime ? 'No hay móviles para horas extra.' : 'No hay cuadrillas disponibles.')
  return { ...result, minutes: first.minutes, plan: first.plan }
}

export function sendCrew(g: Game, sector: Sector, plan: CrewPlan) {
  const c = g.crews.find(t => t.id === plan.crewId)!
  c.zone = sector.id
  c.start = g.minute
  c.arrive = c.start + plan.travel
  c.end = c.arrive + plan.work
  if (c.team) c.plan = { ...plan }
  return c
}

/** El turno de trabajo corre con el reloj del juego. Nunca se recalcula la hora ya pactada. */
export function tickCrew(g: Game, c: Crew, send: Notify) {
  if (!c.team) return
  const t = c.team
  if (t.restUntil) {
    t.fatigue = Math.max(0, t.fatigue - 3)
    if (t.restUntil === g.minute) {
      t.restUntil = 0
      send(g, 'success', crewName(c), 'Terminó el descanso. Estamos disponibles otra vez.')
    }
  } else if (c.zone && (g.minute - c.start) % 2 === 1) {
    t.fatigue = Math.min(100, t.fatigue + 1)
  }
}

export function releaseCrew(g: Game, c: Crew, send: Notify) {
  const t = c.team
  if (t) {
    t.jobs++
    t.experience = expFor(t.jobs)
    if (c.plan?.overtime) {
      t.extras++
      t.fatigue = Math.min(100, t.fatigue + EXTRA_FATIGUE)
      send(g, 'system', crewName(c), `Turno extra terminado. Cansancio al ${t.fatigue} %. Podés dar descanso en Cuadrillas.`)
    }
    if (spent(c)) send(g, 'system', crewName(c), 'Se terminó mi apoyo por esta guardia. Sigan con los titulares.')
  }
  delete c.plan
  delete c.kind
  c.zone = null
  c.start = c.arrive = c.end = 0
}

export function teamSummary(g: Game) {
  if (!g.crews[0]?.team) return ''
  const jobs = g.crews.filter(c => c.team?.jobs)
  const current = g.crews.filter(c => c.zone).length
  if (!jobs.length && !current) return 'Los equipos cerraron sin salidas.'
  const most = jobs.sort((a, b) => b.team!.jobs - a.team!.jobs)[0]?.team
  const busiest = most ? `La cuadrilla de ${most.name} completó ${most.jobs} ${most.jobs === 1 ? 'salida' : 'salidas'} y cerró con ${most.fatigue} % de cansancio.` : ''
  const support = g.crews.find(c => c.team?.limit && c.team.jobs)?.team
  const reserve = support && support !== most ? `${support.name} cubrió el refuerzo.` : ''
  const pending = current ? `El relevo recibe ${current} ${current === 1 ? 'móvil en servicio' : 'móviles en servicio'}.` : ''
  return [busiest, reserve, pending].filter(Boolean).join(' ')
}

/** Una partida anterior conserva el viaje, la estadía y la reparación que ya aceptó. */
export function restoreCrews(city: City, g: Game, specs?: readonly TeamSpec[]) {
  if (!Array.isArray(g.crews)) return false
  if (!specs) return g.crews.length === city.crewCount && g.crews.every(c => c.team === undefined && c.plan === undefined)
  if (g.crews.length === city.crewCount && g.crews.every(c => c.team === undefined && c.plan === undefined)) {
    const fresh = createCrews(city, specs)
    for (const [i, c] of g.crews.entries()) {
      c.team = fresh[i].team
      if (!c.zone) continue
      const inspection = c.kind === 'inspection'
      const work = inspection ? CHECK_MINUTES : g.zones[c.zone]?.fault?.repair
      if (!work) return false
      c.plan = { crewId: c.id, legacy: true, travel: c.arrive - c.start, work, delay: 0, weather: 0, fatigue: 0, overtime: false }
    }
    g.crews.push(...fresh.slice(city.crewCount))
  }
  if (g.crews.length !== specs.length) return false
  const completed = g.stats.repairs + Number(g.claim?.status === 'fixed' || g.claim?.status === 'clear')
  if (g.crews.reduce((sum, c) => sum + (c.team?.jobs ?? 0), 0) > completed) return false
  return g.crews.every((c, i) => {
    const t = c.team
    const s = specs[i]
    if (!t || t.name !== s.name || t.skill !== s.skill || t.limit !== s.limit
        || ![t.departure, t.arrival, t.complete].every(line => typeof line === 'string' && line.trim()) || !percent(t.fatigue)
        || !count(t.jobs) || t.experience !== expFor(t.jobs)
        || !count(t.extras) || t.extras > t.jobs || !count(t.restUntil)
        || (t.restUntil && (c.zone || t.restUntil <= g.minute || t.restUntil > g.minute + REST_MINUTES))
        || (t.limit && (t.jobs > t.limit || (t.jobs === t.limit && (c.zone || t.restUntil))))) return false
    t.departure = s.departure
    t.arrival = s.arrival
    t.complete = s.complete
    if (!c.zone) return c.plan === undefined
    const p = c.plan
    const sector = city.zones.find(z => z.id === c.zone)
    const inspection = c.kind === 'inspection'
    const base = inspection ? CHECK_MINUTES : g.zones[c.zone]?.fault?.repair
    if (!p || !sector || !base || p.crewId !== c.id || !positive(p.work) || !positive(p.travel)
      || c.arrive - c.start !== p.travel || !count(p.delay) || !count(p.weather) || !percent(p.fatigue)
      || typeof p.overtime !== 'boolean' || (p.overtime && (t.limit || p.fatigue >= 80))) return false
    if (p.legacy === true) return p.work === base && !p.overtime && !p.delay && !p.weather && !t.jobs && !t.limit
    return p.legacy === undefined && p.travel === trip(c, sector, p.weather, p.delay)
      && t.fatigue === Math.min(100, p.fatigue + Math.ceil((g.minute - c.start) / 2))
      && p.work === workTime(c, sector, inspection, base, p.fatigue, p.overtime)
  })
}
