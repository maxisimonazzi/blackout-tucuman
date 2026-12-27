import type { City, Command, EngineOptions, Game, Story, Weather } from './types'
import { checkGrid } from './grid'
import { checkClaim } from './claim'
import { restoreCrews, validRoster } from './teams'
import { checkPledge } from './pledge'
import { createCrisis, signalDelay, validCrisis } from './crisis'
import { createFamily, validFamily } from '../family/engine'
import { DEFICIT_GRACE, LIMIT } from './model'
import { isPlan, restoreSources } from './sources'

// Versión del estado interno. El contenedor de campaña conserva su clave.
export const VERSION = 2
const kinds = ['alert', 'radio', 'system', 'success', 'neighbor']
const climates: Weather[] = ['sun', 'cloud', 'storm', 'rain', 'clear']
const id = (s: string) => typeof s === 'string' && /^[a-z0-9][a-z0-9_-]*$/i.test(s) && !Object.hasOwn(Object.prototype, s)
const inRange = (n: number, a = 0, b = Infinity) => Number.isFinite(n) && n >= a && n <= b
const integer = (n: number, a = 0, b = Infinity) => Number.isSafeInteger(n) && inRange(n, a, b)
const text = (s: string) => typeof s === 'string' && s.trim().length > 0
const plain = (x: unknown) => x !== null && typeof x === 'object' && !Array.isArray(x)
const unique = (s: string[]) => s.every(id) && new Set(s).size === s.length

function check(test: unknown, message: string) {
  if (!test) throw new Error(`BLACKOUT · ${message}`)
}

function timeline<T>(name: string, data: [number, T][], duration: number, valid: (value: T) => boolean) {
  check(data[0]?.[0] === 0 && data.every(([at, value], i) => integer(at, 0, duration)
    && (i === 0 || at > data[i - 1][0]) && valid(value)), `Revisar los tiempos y valores de ${name}`)
}

export function validate(city: City, story: Story, options: EngineOptions = {}): void {
  check(id(city.id) && text(city.name), 'Nombre o identificador de ciudad inválido')
  check(integer(city.crewCount, 1, 1000), 'Cantidad inválida de cuadrillas')
  if (options.teams) check(validRoster(city, options.teams), 'Revisar la nómina de cuadrillas y refuerzos')
  const ids = city.zones.map(z => z.id)
  check(ids.length && unique(ids), 'La ciudad necesita sectores con identificadores válidos y únicos')
  for (const z of city.zones) {
    check(text(z.name) && text(z.description) && integer(z.users, 1) && inRange(z.baseMW) && integer(z.travel, 1), `Datos inválidos en el sector ${z.id}`)
    check(!z.service || z.service === 'water' || z.service === 'hospital', `Servicio desconocido en ${z.id}`)
    timeline(`perfil de ${z.id}`, z.profile, 1440, n => inRange(n))
  }
  check(id(story.id) && text(story.title) && text(story.date) && text(story.intro), 'Revisar los datos del episodio')
  check(['excellent', 'good', 'poor', 'bad'].every(k => text(story.endings[k as keyof Story['endings']])), 'Faltan titulares del cierre')
  check(integer(story.start, 0, 1439) && integer(story.duration, 1), 'Inicio o duración inválidos')
  const limit = story.stationLimit
  if (limit) check(['A','B','C'].includes(limit.bus) && integer(limit.from, 1, story.duration-1)
    && integer(limit.until, limit.from+1, story.duration) && limit.fraction > 0 && limit.fraction < 1
    && Number.isFinite(limit.fraction) && text(limit.cause), 'Revisar la capacidad temporal de la estación')
  const claim = options.claim
  if (claim) check(integer(claim.at, 0, story.duration - 1) && ids.includes(claim.zone) && typeof claim.real === 'boolean'
    && (claim.repair === undefined || integer(claim.repair, 1)) && (claim.from === undefined || text(claim.from))
    && (claim.text === undefined || text(claim.text)), 'Revisar el reclamo de cuadra')
  timeline('aporte', story.supply, story.duration, n => inRange(n))
  timeline('temperatura', story.temperature, story.duration, n => Number.isFinite(n))
  timeline('clima', story.weather, story.duration, x => climates.includes(x))
  const decisions = new Set<string>()
  if (story.mobile) {
    const { call, minutes, later, mw }=story.mobile
    check(options.blackout && !options.advanced && integer(minutes,1) && integer(later,minutes,story.duration-minutes)
      && inRange(mw,1) && story.events.some(e=>e.type==='decision'&&e.at===0&&e.decision.id===call
        && ['hospital','water','later'].every(id=>e.decision.options.some(o=>o.id===id))), 'Revisar el grupo móvil')
  }
  const decisionMinutes = new Set<number>()
  for (const e of story.events) {
    check(integer(e.at, 0, story.duration - 1), `Evento fuera del turno en minuto ${e.at}`)
    if (e.type === 'fault' || (e.type === 'message' && e.zone !== undefined)) {
      check(ids.includes(e.zone!), `Evento del minuto ${e.at} apunta al sector inexistente ${e.zone}`)
    }
    if (e.type === 'fault') {
      check(text(e.job) && integer(e.repair, 1), `Tiempo o descripción de falla inválidos en ${e.zone}`)
    } else if (e.type === 'message') {
      check(text(e.from) && text(e.text) && kinds.includes(e.kind), `Mensaje inválido en minuto ${e.at}`)
      check(e.ifMode === undefined || (e.zone && ['full', 'limited', 'off'].includes(e.ifMode)),
        `Mensaje condicional sin sector o con modo inválido en minuto ${e.at}`)
    } else if (e.type === 'decision') {
      const d = e.decision
      check(id(d.id) && !decisions.has(d.id) && !decisionMinutes.has(e.at), `Decisión repetida o simultánea en minuto ${e.at}`)
      decisions.add(d.id)
      decisionMinutes.add(e.at)
      check(text(d.from) && text(d.title) && text(d.text) && d.options.length >= 2
        && unique(d.options.map(c => c.id)), `Revisar alternativas de ${d.id}`)
      for (const c of d.options) {
        check(text(c.label) && text(c.detail) && text(c.result)
          && [c.trust, c.water, c.hospital].every(n => n === undefined || Number.isFinite(n))
          && (!c.bonus || (Number.isFinite(c.bonus.mw) && integer(c.bonus.minutes, 1))), `Efectos inválidos en ${c.id}`)
      }
    } else {
      throw new Error('BLACKOUT · Tipo de evento desconocido')
    }
  }
}

export function isCommand(city: City, command: Command): boolean {
  if (command?.type === 'hydro') return isPlan(command.plan)
  if (command?.type === 'family') return id(command.id)
  if (command?.type === 'corridor') return city.zones.some(z=>z.id===command.zone)
  if (command?.type === 'rest') return integer(command.crewId, 1)
  if (command?.type === 'dispatch' || command?.type === 'inspect')
    return (command.crewId === undefined || integer(command.crewId, 1))
      && (command.overtime === undefined || typeof command.overtime === 'boolean')
      && (command.type === 'inspect' || city.zones.some(z => z.id === command.zone))
  if (command && ['transfer','generator','resetGrid'].includes(command.type)) return true
  return !!command && (command.type === 'choice'
    ? id(command.id)
    : (command.type === 'promise' || (command.type === 'mode' && ['full', 'limited', 'off'].includes(command.mode)))
    && city.zones.some(z => z.id === command.zone))
}

/** Antes de 4.0 se registraba el agotamiento, pero no la recuperación del respaldo.
 * Si el único hospital tuvo un minuto entero a pleno después de quedar a cero,
 * ya tenía reserva al terminar ese minuto. Dos órdenes en pausa no bastan.
 * Conservamos los mensajes, sus tiempos, los identificadores y el índice de lectura. */
function restoreIncidents(g: Game, city: City, legacy: boolean) {
  const hospitals = city.zones.filter(z => z.service === 'hospital')
  const zone = hospitals.length === 1 ? hospitals[0].id : undefined
  let empty: Game['messages'][number] | undefined
  let fullSince: number | undefined
  function checkRecovery(before: number) {
    if (!empty || fullSince === undefined || before <= fullSince) return true
    if (legacy && empty.recoveredAt === undefined) empty.recoveredAt = fullSince + 1
    if (empty.recoveredAt !== undefined && empty.recoveredAt !== fullSince + 1) return false
    empty = undefined
    return true
  }
  for (const m of g.messages) {
    if (!checkRecovery(m.minute)) return false
    if (m.incident !== undefined) {
      if (!['trip','hospital','hospitalBack'].includes(m.incident)
        || m.kind !== (m.incident === 'hospitalBack' ? 'success' : 'alert')) return false
    } else if (m.kind === 'alert') {
      if ((m.from === 'Protección' && m.mode === 'off' && m.text.startsWith('Corte automático en '))
        || (m.from === 'Protección térmica' && m.text.includes(' quedó fuera por calentamiento de '))) m.incident = 'trip'
      if (m.from === 'Guardia' && m.text.startsWith('Se agotó el respaldo sanitario.')) m.incident = 'hospital'
    }
    if (m.recoveredAt !== undefined && (m.incident !== 'hospital' || !integer(m.recoveredAt,m.minute+1,g.minute))) return false
    if (m.incident === 'hospital' || m.incident === 'hospitalBack') {
      if (empty?.recoveredAt !== undefined) return false
      empty = m.incident === 'hospital' ? m : undefined
      fullSince = undefined
    }
    if (empty && zone && m.zone === zone && m.mode) fullSince = m.mode === 'full' ? m.minute : undefined
  }
  return checkRecovery(g.minute) && empty?.recoveredAt === undefined
}

/** Sólo se exponen partidas compatibles. Las opciones y sus efectos provienen siempre del episodio instalado. */
export function restore(city: City, story: Story, raw: string, options: EngineOptions = {}): Game | null {
  try {
    const g = JSON.parse(raw) as Game
    if (!plain(g) || (g.version !== 1 && g.version !== VERSION) || g.cityId !== city.id || g.storyId !== story.id
        || !integer(g.minute, 0, story.duration) || g.finished !== (g.minute === story.duration)
        || ![g.water, g.hospital, g.trust].every(n => inRange(n, 0, 100)) || !integer(g.overload, 0, LIMIT - 1)
        || !plain(g.zones) || Object.keys(g.zones).length !== city.zones.length
        || !plain(g.choices) || !Array.isArray(g.bonuses) || !plain(g.stats)) return null
    const s = g.stats
    // La v4.1 no medía la exposición al déficit. Al retomar no se cobran minutos
    // históricos ni se borra la cuenta para el siguiente disparo de protección.
    if (g.version === 1 && s.deficitMinutes === undefined && s.deficitExposure === undefined) {
      s.deficitMinutes = 0
      s.deficitExposure = 0
    }
    if (g.blackout !== (options.blackout ? true : undefined) || !checkGrid(city, story, g, !!options.advanced)) return null
    if (!integer(s.trips, 0, g.minute + (g.grid?.trips ?? 0)) ||
        !integer(s.deficitMinutes, 0, g.minute) || !inRange(s.deficitExposure, 0, Math.max(0, s.deficitMinutes - DEFICIT_GRACE)) ||
        ![s.dryMinutes, s.lowWaterMinutes, s.emergencyMinutes, s.lowHospitalMinutes].every(n => integer(n, 0, g.minute))
        || !integer(s.faults, 0, story.events.length) || !integer(s.repairs, 0, s.faults)) return null
    let faults = 0
    for (const zone of city.zones) {
      const z = g.zones[zone.id]
      if (!z || !['full', 'limited', 'off'].includes(z.mode) || !inRange(z.surge, 0, 0.25)
          || !inRange(z.outage, 0, g.minute)) return null
      if (z.fault !== null) {
        const f = z.fault
        if (!f || z.mode !== 'off' || !integer(f.since, 0, g.minute) || !text(f.job)) return null
        const event = story.events.find(e => e.type === 'fault' && e.at === f.since && e.zone === zone.id)
        if (event?.type !== 'fault' || event.repair !== f.repair) return null
        f.job = event.job
        faults++
      }
    }
    const previous = g.crisis === undefined && g.family === undefined
      && g.crews.every(c => c.team === undefined && c.plan === undefined)
    if (s.faults - s.repairs !== faults || !restoreCrews(city, g, options.teams)) return null
    if (!checkClaim(g, options.claim)) return null
    const busy = new Set<string>()
    for (const [i, c] of g.crews.entries()) {
      if (c.id !== i + 1) return null
      if (c.kind === 'inspection') continue
      if (c.kind !== undefined) return null
      if (c.zone === null) {
        if (c.start !== 0 || c.arrive !== 0 || c.end !== 0) return null
      } else {
        const f = g.zones[c.zone]?.fault
        if (!f || busy.has(c.zone) || !integer(c.start, f.since, g.minute) || !integer(c.arrive, c.start + 1)
            || !integer(c.end, g.minute + 1) || c.end - c.arrive !== (c.plan?.work ?? f.repair)) return null
        busy.add(c.zone)
      }
    }
    if (!Array.isArray(g.messages) || !g.messages.every((m, i) => m.id === i + 1 && integer(m.minute, 0, g.minute)
        && kinds.includes(m.kind) && text(m.from) && text(m.text)
        && (i === 0 || m.minute >= g.messages[i - 1].minute)
        && (m.mode === undefined || (m.zone && ['full','limited','off'].includes(m.mode)))
        && (m.zone === undefined || Object.hasOwn(g.zones, m.zone)))) return null
    if (!checkPledge(g, story) || !restoreIncidents(g,city,!!options.sources && !g.sources)
        || !restoreSources(g, story, !!options.sources)) return null
    // Las ediciones anteriores no tenían señal, tránsito ni chat privado.
    // Los nuevos contadores empiezan al retomar, sin inventar lo que pasó antes.
    if (previous && options.urban) g.crisis = createCrisis(city)
    if (previous && options.family) g.family = createFamily(g)
    if (options.urban ? !validCrisis(g,city,story) : g.crisis !== undefined) return null
    if (options.family ? !validFamily(g) || g.family!.delay !== signalDelay(g,g.family!.zone) : g.family !== undefined) return null
    const expected: Game['bonuses'] = []
    let chosen = 0
    let pending = null
    for (const e of story.events) {
      if (e.type !== 'decision' || e.at > g.minute) continue
      const d = e.decision
      if (Object.hasOwn(g.choices, d.id)) {
        const option = d.options.find(c => c.id === g.choices[d.id])
        if (!option) return null
        chosen++
        if (option.bonus && e.at + option.bonus.minutes > g.minute) {
          expected.push({ mw: option.bonus.mw, until: e.at + option.bonus.minutes })
        }
      } else {
        // Los turnos anteriores al móvil conservan su estado sin recibir ayuda retroactiva.
        if (d.id===story.mobile?.call && !g.messages.some(m=>m.minute===0&&m.from===d.from)) continue
        if (e.at !== g.minute) return null
        pending = d
      }
    }
    if (chosen !== Object.keys(g.choices).length || (pending ? g.decision?.id !== pending.id : g.decision !== null)
        || expected.length !== g.bonuses.length || !expected.every(b => g.bonuses.some(a => a.mw === b.mw && a.until === b.until))) return null
    g.decision = pending
    g.version = VERSION
    return g
  } catch {
    return null
  }
}
