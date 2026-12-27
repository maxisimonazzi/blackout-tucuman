import { mission, missionDeadlines } from '../missions'
import type { createEngine, City, Story, Game } from '../core'
import { urgent } from './radio'

export type Clock = {
  city: City
  story: Story
  engine: Pick<ReturnType<typeof createEngine>, 'metrics' | 'grid' | 'step'>
  classic?: boolean
}

function immediateRisk({ engine }: Clock, g: Game) {
  if (g.finished) return 'Fin de la guardia.'
  if (g.decision) return 'Hay una llamada pendiente.'
  if (engine.metrics(g).margin < 0) return 'Hay déficit. Revisá el margen.'
  if (g.grid) {
    const hot = engine.grid(g)?.buses.find(bus => bus.tripIn !== null)
    if (hot) return hot.name + ' se está calentando.'
    if (g.grid.generator && g.grid.fuel <= 1) return 'Queda un minuto de combustible.'
  }
  if (g.pledge?.status === 'pending' && g.pledge.due - g.minute <= 1)
    return 'Último minuto de la promesa.'
  if (g.family?.talks.some(t => !t.answer && t.until === g.minute + 1))
    return 'Último minuto para responder a tu familia.'
}

function objective({ city, story, engine, classic }: Clock, g: Game) {
  if (!classic) return mission(city, story, g, engine.metrics(g))
}

function upstream({ engine }: Clock, g: Game) {
  return engine.grid(g)?.upstream ?? engine.metrics(g).available
}

/**
 * Sólo se consulta el estado ya simulado, la misión pública y los plazos
 * conocidos. Sin teletransporte, órdenes automáticas ni consulta de eventos
 * futuros. El último minuto de cada objetivo se juega con el reloj normal.
 */
export function untilIncident(ctx: Clock, start: Game) {
  const { engine, story } = ctx
  const deadlines = ctx.classic ? [story.duration] : missionDeadlines(story)
  const due = deadlines.filter(at => at > start.minute).sort((a, b) => a - b)[0] ?? story.duration
  const limit = due === story.duration ? 'relevo' : 'próximo hito de la misión'
  const before = objective(ctx, start)
  let game = start
  function stop(reason: string) {
    return { game, reason, elapsed: game.minute - start.minute }
  }
  const risk = immediateRisk(ctx, game)
  if (risk) return stop(risk)
  if (due === start.minute + 1) return stop('Último minuto antes del ' + limit + '. Reanudá el reloj.')
  while (game.minute < story.duration) {
    const prev = game
    game = engine.step(prev)
    if (game.minute <= prev.minute) return stop('Reloj detenido.')
    const notices = game.messages.slice(prev.messages.length)
    const risk = immediateRisk(ctx, game)
    if (risk) return stop(risk)

    // Avisar al cambiar de estado. Volver a tocar reconoce el aviso, incluso
    // si una reserva sigue baja mientras las bombas recuperan presión.
    for (const id of ['water','hospital'] as const) {
      const service = id==='water'?'Agua':'Hospital'
      if (prev[id]>0 && game[id]===0) return stop(service+' sin reserva. Revisá el suministro.')
      if (prev[id]>1 && game[id]<=1) return stop(service+' al límite. Queda 1 % o menos.')
    }

    if (game.stats.faults > prev.stats.faults) return stop('Nueva avería. Revisá las cuadrillas.')
    if (game.claim?.status !== prev.claim?.status) return stop('Novedades del reclamo de cuadra.')
    if (game.stats.repairs > prev.stats.repairs) return stop('Reparación lista. Revisá la reconexión.')
    if (game.pledge?.status !== prev.pledge?.status) return stop('La radio verificó tu promesa.')

    const now = objective(ctx, game)
    if (now?.status !== before?.status || now?.secondary?.id !== before?.secondary?.id ||
        now?.secondary?.status !== before?.secondary?.status) return stop('Cambió tu misión. Revisá los objetivos.')
    if (game.minute === due - 1) return stop('Último minuto antes del ' + limit + '.')
    if (game.minute === due - 10) return stop('Faltan 10 min para el ' + limit + '.')
    if (game.family?.talks.some(t => !t.answer && t.asked === game.minute))
      return stop('Tu familia espera una respuesta.')
    if (game.family?.talks.some(t => !t.answer && t.until === game.minute + 10))
      return stop('Quedan 10 min para contestar en casa.')
    if (game.family?.bond !== prev.family?.bond) return stop('Te respondieron en casa.')

    const alert = notices.find(urgent)
    if (alert) return stop('Alerta de ' + alert.from + '. Abrí la radio.')
    if (notices.some(msg => msg.kind === 'success')) return stop('Llegó un parte de la guardia.')
    if (game.bonuses.some(b => b.until === game.minute + 10)) return stop('Quedan 10 min de refuerzo.')
    if (Math.abs(upstream(ctx,prev) - upstream(ctx,game)) > 1e-6)
      return stop('Cambió el aporte de energía.')
    if (game.crisis?.corridor?.until !== prev.crisis?.corridor?.until)
      return stop('Terminó el corredor de emergencia.')
    if (game.crews.some(c => c.team?.restUntil === game.minute)) return stop('Terminó el descanso de un equipo.')
    if (game.minute-start.minute>=5 && (!game.water || !game.hospital))
      return stop((!game.water?'Agua':'Hospital')+' sigue sin reserva. Revisá el suministro.')
  }
  return stop('Fin de la guardia.')
}
