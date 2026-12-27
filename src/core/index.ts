import type { City, Command, EngineOptions, Game, GridCommand, Message, MessageKind, Metrics, Mode, Preview, Service, Story, ZoneState } from './types'
import { autoTrip, clamp, DECAY, DEFICIT_GRACE, evaluate, formatTime, LIMIT, read, reservesAfter, responseTime, switchTo } from './model'
import { advanceGrid, blocked, copyGrid, createGrid, gridAfter, inspectGrid, network, operate } from './grid'
import { assignClaim, inspect, openClaim } from './claim'
import { copyCrew, createCrews, crewName, forecastCrew, releaseCrew, restCrew, restReason, REST_MINUTES, sendCrew, tickCrew } from './teams'
import { travelDelay, signalDelay, createCrisis, copyCrisis, stepCrisis, enqueue, openCorridor, corridorBlock, CORRIDOR } from './crisis'
import { canReply, createFamily, replyFamily, updateFamily } from '../family/engine'
import { advancePledge, openPledge, PLEDGE_MINUTES } from './pledge'
import { isCommand, restore, validate, VERSION } from './validation'
import { HYDRO, advanceHydro, advanceMobile, current, hydroBlock, mobileSupport, startHydro } from './sources'

export type * from './types'
export { validate } from './validation'
export { formatTime, reserveForecast } from './model'
export { HYDRO } from './sources'
export { available as crewAvailable, spent as crewSpent, REST_MINUTES, EXTRA_FATIGUE } from './teams'
export { PLEDGE_MINUTES, PLEDGE_TRUST } from './pledge'
export { timeline } from './timeline'
export type { GridMetrics } from './grid'

function copy(g: Game): Game {
  return {
    ...g,
    ...(g.sources ? { sources: { hydro: g.sources.hydro && { ...g.sources.hydro } } } : {}),
    ...(g.grid ? { grid: copyGrid(g.grid) } : {}),
    ...(g.claim ? { claim: { ...g.claim } } : {}),
    ...(g.pledge ? { pledge: { ...g.pledge } } : {}),
    ...(g.crisis ? { crisis: copyCrisis(g.crisis) } : {}),
    ...(g.family ? { family: structuredClone(g.family) } : {}),
    zones: Object.fromEntries(Object.entries(g.zones).map(([id, z]) => [id, { ...z }])),
    crews: g.crews.map(copyCrew),
    stats: { ...g.stats }, choices: { ...g.choices },
    messages: g.messages.slice(), bonuses: g.bonuses.slice(),
  }
}

function post(g: Game, message: Omit<Message, 'id' | 'minute'>) {
  g.messages.push({ id: g.messages.length + 1, minute: g.minute, ...message })
}

function send(g: Game, kind: MessageKind, from: string, text: string, zone?: string, mode?: Mode, incident?: Message['incident']) {
  post(g, { kind, from, text, ...(zone ? { zone } : {}), ...(mode ? { mode } : {}), ...(incident ? { incident } : {}) })
}

const names: Record<Mode, string> = { full: 'pleno', limited: 'limitado al 50 %', off: 'interrumpido' }

/** Con una misma ciudad e historia, cada operación es determinista y preserva el estado anterior. */
export function createEngine(city: City, story: Story, options: EngineOptions = {}) {
  validate(city, story, options)
  const net = options.advanced ? network(city, story) : undefined
  const sectors = Object.fromEntries(city.zones.map(z => [z.id, z]))
  const metrics = (game: Game) => read(city, story, game)
  const grid = (game: Game, cmd?: GridCommand) => {
    if (!net || !game.grid) return undefined
    const state = cmd && !blocked(game.grid, cmd) ? gridAfter(game.grid, cmd) : game.grid
    return inspectGrid(net, state, metrics({ ...game, grid: state }), game.minute)
  }
  const services = (service: Service) => city.zones.filter(s => s.service === service)
  const pumps = services('water')
  const hospitals = services('hospital')

  function hospitalChange(g: Game, before: number) {
    if (before > 0 && g.hospital === 0)
      send(g, 'alert', 'Guardia', 'Se agotó el respaldo sanitario. Recuperá el servicio cuanto antes.', hospitals[0]?.id, undefined, 'hospital')
    if (before === 0 && g.hospital > 0)
      send(g, 'success', 'Guardia', 'El hospital volvió a tener reserva. Cuidá el respaldo hasta el relevo.', hospitals[0]?.id, undefined, 'hospitalBack')
  }

  function events(g: Game) {
    const limit = net?.limit
    if (limit && (g.minute === Math.max(0, limit.from-10) || g.minute === limit.from || g.minute === limit.until)) {
      const bus = grid(g)?.buses.find(b=>b.id===limit.bus)
      if (bus && g.minute === limit.until)
        send(g, 'success', 'Unifilar', bus.name+' recuperó su capacidad normal. Revisá si hace falta devolver carga o apagar el grupo.')
      else if (bus) {
        const interval = 'De '+formatTime(story,limit.from)+' a '+formatTime(story,limit.until)
        const text = limit.cause+' '+interval+', capacidad al '+Math.round(limit.fraction*100)+' %. Revisá el unifilar.'
        send(g, g.minute === limit.from?'alert':'radio', bus.name, text)
      }
    }
    if (options.claim?.at === g.minute) openClaim(g, options.claim, send)
    for (const event of story.events) {
      if (event.at !== g.minute) continue
      if (event.type === 'message') {
        if (event.zone && event.ifMode && g.zones[event.zone].mode !== event.ifMode) continue
        if (event.zone && event.kind === 'neighbor' && enqueue(g, story, event)) continue
        send(g, event.kind, event.from, event.text, event.zone)
      } else if (event.type === 'fault') {
        const z = g.zones[event.zone]
        if (z.fault) continue
        z.mode = 'off'
        z.fault = { job: event.job, repair: event.repair, since: event.at }
        g.stats.faults++
        send(g, 'alert', `Avería · ${sectors[event.zone].name}`, event.job, event.zone, z.mode)
      } else {
        g.decision = event.decision
        send(g, 'radio', event.decision.from, event.decision.text)
      }
    }
  }

  function createGame(): Game {
    const initial = (): ZoneState => ({ mode: options.blackout ? 'off' : 'full', surge: 0, outage: 0, fault: null })
    const game: Game = {
      version: VERSION, cityId: city.id, storyId: story.id, minute: 0, finished: false,
      ...(net ? { grid: createGrid(net) } : {}),
      ...(options.sources ? { sources: { hydro: null } } : {}),
      ...(options.urban ? {crisis:createCrisis(city)} : {}),
      ...(options.blackout ? { blackout: true as const } : {}),
      zones: Object.fromEntries(city.zones.map(s => [s.id, initial()])),
      crews: createCrews(city, options.teams),
      messages: [], decision: null, choices: {}, bonuses: [],
      water: 84, hospital: 95, trust: 76, overload: 0,
      stats: { deficitMinutes: 0, deficitExposure: 0, trips: 0, repairs: 0, faults: 0,
        lowWaterMinutes: 0, dryMinutes: 0, lowHospitalMinutes: 0, emergencyMinutes: 0 },
    }
    if (options.blackout) {
      for (const z of city.zones) send(game, 'system', 'Apagón', `${z.name} quedó sin luz.`, z.id, 'off')
      send(game, 'alert', 'Despacho', 'Apagón general. Controlá el aporte y reconectá los sectores por etapas.')
    }
    events(game)
    if(options.family)game.family=createFamily(game)
    return game
  }

  function preview(g: Game, cmd: Command): Preview {
    const m = metrics(g)
    const result: Preview = { ok: true, reason: '', deltaMW: 0, margin: m.margin, minutes: 0 }
    const fail = (reason: string) => ({ ...result, ok: false, reason })
    if (g.finished) return fail('El turno terminó.')
    if (!isCommand(city, cmd)) return fail('Orden desconocida.')
    if (cmd.type === 'choice') {
      const choice = g.decision?.options.find(c => c.id === cmd.id)
      if (!choice) return fail('Esta respuesta no está disponible.')
      if (choice.bonus) {
        const { mw, minutes } = choice.bonus
        result.margin = metrics({ ...g, bonuses: [...g.bonuses, { mw, until: g.minute + minutes }] }).margin
      }
      return result
    }
    if (g.decision) return fail('Respondé primero al llamado de radio.')
    // Sin cupo regional no hay red que absorba el déficit transitorio.
    // El grupo local solo puede sostener la carga de su propia rama.
    const isolated = g.blackout && g.sources && current(story.supply,g.minute) === 0
    if (cmd.type === 'hydro') {
      const reason = hydroBlock(story, g, cmd.plan)
      if (reason) return fail(reason)
      const { mw, minutes } = HYDRO[cmd.plan]
      return { ...result, margin: m.margin + mw, minutes }
    }
    if (cmd.type === 'family') return canReply(g, cmd.id) ? result : fail('Esa conversación ya terminó.')
    if (cmd.type === 'corridor') {
      const reason=corridorBlock(g, cmd.zone)
      return reason ? fail(reason) : {...result,minutes:Math.min(CORRIDOR,story.duration-g.minute)}
    }
    if (cmd.type === 'rest') {
      const blocked = restReason(g, cmd.crewId, story.duration)
      return blocked ? fail(blocked) : { ...result, minutes: REST_MINUTES }
    }
    if (cmd.type === 'dispatch' || cmd.type === 'inspect') {
      if (cmd.type === 'inspect') {
        if (!g.claim || g.claim.status !== 'pending') return fail('No hay una denuncia pendiente de inspección.')
      } else {
        if (!g.zones[cmd.zone].fault) return fail('Este sector no tiene averías.')
        if (m.zones[cmd.zone].crew) return fail('La cuadrilla ya está asignada.')
      }
      const sector = sectors[cmd.type === 'inspect' ? g.claim!.zone : cmd.zone]
      return forecastCrew(g, cmd, sector, responseTime(sector, m) - sector.travel, travelDelay(g, sector.id), result)
    }
    if (cmd.type === 'transfer' || cmd.type === 'generator' || cmd.type === 'resetGrid') {
      const reason = blocked(g.grid, cmd)
      if (reason) return fail(reason)
      result.margin = metrics({ ...g, grid: gridAfter(g.grid!, cmd) }).margin
      if (isolated && result.margin < Math.min(0,m.margin))
        return fail('Hay sectores que dependen del grupo. Cortalos o esperá el enlace regional.')
      return result
    }
    const z = g.zones[cmd.zone]
    const local = m.zones[cmd.zone]
    if (cmd.type === 'promise') {
      if (g.pledge) return fail('Ya hiciste una promesa en esta guardia.')
      if (story.duration - g.minute < PLEDGE_MINUTES) return fail('Queda menos de una hora de guardia.')
      if (z.fault) return fail('Esperá a que se repare la avería antes de prometer la vuelta de la luz.')
      if (z.mode === 'full') return fail('El sector ya tiene suministro pleno.')
      return { ...result, minutes: PLEDGE_MINUTES }
    }
    if (cmd.type === 'mode') {
      if (z.fault) return fail(local.crew ? 'Esperá a que termine la reparación.' : 'Enviá una cuadrilla para reparar la avería.')
      if (z.mode === cmd.mode) return fail('Es el modo actual.')
      if (cmd.mode !== 'off' && g.grid?.branches[g.grid.routes[cmd.zone]].tripped) return fail('Rearmá o transferí la estación desde el unifilar.')
      const next = metrics({ ...g, zones: { ...g.zones, [cmd.zone]: switchTo(z, cmd.mode) } })
      result.deltaMW = next.load - m.load
      result.margin = next.margin
      if (isolated && next.margin < Math.min(0,m.margin))
        return { ...result, ok:false, reason:g.grid
          ? 'Sin enlace solo podés conectar lo que cubra el grupo en su rama.'
          : 'Esperá la vuelta del enlace regional para reconectar.' }
    }
    return result
  }

  function order(game: Game, cmd: Command): Game {
    const expected = preview(game, cmd)
    if (!expected.ok) return game
    const g = copy(game)
    if (cmd.type === 'mode') {
      g.zones[cmd.zone] = switchTo(g.zones[cmd.zone], cmd.mode)
      const warn = expected.margin < 0 ? ' El margen está en negativo.' : ''
      send(g, 'system', sectors[cmd.zone].name, `Suministro ${names[cmd.mode]}.${warn}`, cmd.zone, cmd.mode)
    } else if (cmd.type === 'hydro') {
      startHydro(g,cmd.plan,post)
    } else if (cmd.type === 'family') {
      replyFamily(g,cmd.id,signalDelay(g,g.family!.zone))
    } else if (cmd.type === 'corridor') {
      openCorridor(g,sectors[cmd.zone],expected.minutes,send)
    } else if (cmd.type === 'promise') {
      openPledge(g, story, sectors[cmd.zone], post)
    } else if (cmd.type === 'rest') {
      restCrew(g, cmd.crewId, send)
    } else if (cmd.type === 'dispatch' || cmd.type === 'inspect') {
      const sector = sectors[cmd.type === 'inspect' ? g.claim!.zone : cmd.zone]
      const crew = sendCrew(g, sector, expected.plan!)
      if (cmd.type === 'inspect') assignClaim(g, crew, sector, send)
      else {
        const line = crew.team?.departure ?? 'En camino.'
        send(g, 'system', crewName(crew), `${line} ${sector.name} · ${expected.minutes} min de viaje y reparación.`, sector.id)
      }
    } else if (cmd.type === 'transfer' || cmd.type === 'generator' || cmd.type === 'resetGrid') {
      operate(g, city, cmd, send)
    } else if (cmd.type === 'choice') {
      const d = g.decision!
      const c = d.options.find(option => option.id === cmd.id)!
      g.choices[d.id] = c.id
      g.trust = clamp(g.trust + (c.trust ?? 0))
      Object.assign(g, reservesAfter(g,c))
      if (game.water > 30 && g.water <= 30)
        send(g, 'alert', 'Agua', 'Queda poca reserva tras el reparto. Dale prioridad al bombeo.', pumps[0]?.id)
      if (game.hospital > 30 && g.hospital > 0 && g.hospital <= 30)
        send(g, 'alert', 'Guardia', 'Queda poco combustible tras el reparto. Revisá la alimentación del hospital.', hospitals[0]?.id)
      hospitalChange(g, game.hospital)
      if (c.bonus) g.bonuses.push({ mw: c.bonus.mw, until: g.minute + c.bonus.minutes })
      g.decision = null
      send(g, 'radio', d.from, c.result)
    }
    if(g.family)updateFamily(g,signalDelay(g,g.family.zone))
    return g
  }

  /** Integra el minuto recién jugado antes de resolver eventos del siguiente. */
  function service(g: Game, m: Metrics) {
    for (const id of Object.keys(g.zones)) {
      const z = g.zones[id]
      z.outage += 1 - m.zones[id].fraction
      z.surge = Math.max(0, z.surge - DECAY)
      if (z.surge < 1e-9) z.surge = 0
    }
    // La cobertura del mapa describe conexiones. Agotada la tolerancia,
    // las reservas y la confianza solo se sostienen con la carga respaldada.
    // service se evalúa antes de sumar este minuto en protection.
    const backed = m.margin < 0 && m.load > 0 && g.stats.deficitMinutes >= DEFICIT_GRACE
      ? Math.max(0, m.available / m.load) : 1
    const mean = (zones: typeof pumps) => zones.length
      ? backed * zones.reduce((total, zone) => total + m.zones[zone.id].fraction, 0) / zones.length : 1
    const water = g.water
    const hospital = g.hospital
    // El reloj ya avanzó. Integramos el intervalo que acaba de terminar.
    const mobile=mobileSupport(story,g,g.minute-1)
    if (!mobile?.active || mobile.service!=='water') g.water = clamp(water + 1.14 * mean(pumps) - 0.78)
    if (!mobile?.active || mobile.service!=='hospital') g.hospital = clamp(hospital + 1.28 * mean(hospitals) - 0.9)
    if (water > 30 && g.water <= 30) send(g, 'alert', 'Agua', 'Reservas por debajo del 30 %. Revisá la alimentación de las bombas.', pumps[0]?.id)
    if (hospital > 30 && g.hospital <= 30) send(g, 'alert', 'Guardia', 'Queda poco respaldo sanitario. Priorizá el suministro del hospital.', hospitals[0]?.id)
    if (g.water <= 30) g.stats.lowWaterMinutes++
    if (g.water === 0) {
      if (water > 0) send(g, 'alert', 'Agua', 'Se agotó la reserva de agua. Hay sectores sin presión.', pumps[0]?.id)
      g.stats.dryMinutes++
    }
    if (g.hospital <= 30) g.stats.lowHospitalMinutes++
    hospitalChange(g, hospital)
    if (g.hospital === 0) g.stats.emergencyMinutes++
    const recovered = m.coverage > 99.99 && m.margin >= 0 ? 0.055 : 0
    const lost = (100 - m.coverage * backed) * 0.0032 + (g.water <= 30 ? 0.065 : 0) + (g.hospital <= 30 ? 0.09 : 0)
    g.trust = clamp(g.trust + recovered - lost)
  }

  function protection(g: Game, m: Metrics) {
    // Aliviar un instante enfría el relé, pero no borra el tiempo ya jugado en rojo.
    if (m.margin < 0) {
      g.stats.deficitMinutes++
      if (g.stats.deficitMinutes > DEFICIT_GRACE) {
        // Parte de la ciudad que figura conectada sin aporte suficiente para su carga.
        g.stats.deficitExposure += (m.coverage / 100) * Math.min(1, -m.margin / m.load)
      }
    }
    g.overload = m.margin < 0 ? g.overload + 1 : Math.max(0, g.overload - 2)
    if (m.margin < 0 && g.overload === LIMIT - 5) send(g, 'alert', 'Protección', 'Quedan 5 minutos de sobrecarga. Bajá el consumo o se cortará un sector.')
    if (g.overload < LIMIT) return
    g.overload = 0
    const sector = autoTrip(city, g, m)
    if (!sector) return
    g.zones[sector.id].mode = 'off'
    g.stats.trips++
    g.trust = clamp(g.trust - 3)
    send(g, 'alert', 'Protección', `Corte automático en ${sector.name} por sobrecarga. Podés reconectar cuando haya margen.`, sector.id, 'off', 'trip')
  }

  function step(game: Game): Game {
    if (game.finished || game.decision) return game
    const m = metrics(game)
    const g = copy(game)
    g.minute++
    service(g, m)
    if(g.crisis)stepCrisis(g,city,story,post)
    protection(g, m)
    if (net && g.grid) advanceGrid(g, net, m, send)
    for (const c of g.crews) {
      tickCrew(g, c, send)
      if (!c.zone) continue
      if (c.kind === 'inspection') {
        if (inspect(g, c, options.claim!, send)) releaseCrew(g, c, send)
        continue
      }
      if (g.minute === c.arrive) {
        send(g, 'system', crewName(c), c.team?.arrival ?? `Llegamos a ${sectors[c.zone].name}. Empezamos a reparar.`, c.zone)
      }
      if (g.minute === c.end) {
        g.zones[c.zone].fault = null
        g.stats.repairs++
        const done = c.team?.complete ?? 'Reparación terminada.'
        send(g, 'success', crewName(c), `${done} En ${sectors[c.zone].name} falta tu orden de reconexión.`, c.zone)
        releaseCrew(g, c, send)
      }
    }
    for (const bonus of g.bonuses) {
      if (bonus.until === g.minute + 10 && bonus.mw > 0)
        send(g, 'system', 'Despacho', `En 10 minutos finaliza el apoyo de ${bonus.mw} MW. Revisá el margen.`)
      if (bonus.until === g.minute)
        send(g, 'system', 'Despacho', `Terminó el acuerdo temporal. ${bonus.mw > 0 ? 'Se retiraron' : 'Volvieron'} ${Math.abs(bonus.mw)} MW de margen.`)
    }
    g.bonuses = g.bonuses.filter(b => b.until > g.minute)
    advanceHydro(g, post)
    advanceMobile(story, g, post)
    events(g)
    if(g.family)updateFamily(g,signalDelay(g,g.family.zone))
    if (g.pledge?.status === 'pending') advancePledge(g, story, sectors[g.pledge.zone], post)
    if (m.margin >= 0 && metrics(g).margin < 0 && !g.messages.slice(game.messages.length).some(msg => msg.kind === 'alert')) {
      send(g, 'alert', 'Despacho', 'La demanda supera el aporte. Pausá y limitá sectores para evitar un corte automático.')
    }
    if (g.minute === story.duration) {
      g.finished = true
      if (g.claim?.status === 'pending') g.trust = clamp(g.trust - 10)
      if (g.claim?.status === 'checking') g.trust = clamp(g.trust - 3)
    }
    return g
  }

  return {
    createGame, step, order, preview, metrics, grid,
    report: (game: Game) => evaluate(city, story, game),
    save: (game: Game) => JSON.stringify(game),
    load: (raw: string) => restore(city, story, raw, options),
  }
}
