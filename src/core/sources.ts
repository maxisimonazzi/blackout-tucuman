import type { Game, HydroPlan, Message, Story } from './types'

type Post = (g: Game, message: Omit<Message, 'id' | 'minute'>) => void

export const HYDRO = {
  peak: { mw: 15, minutes: 20 },
  steady: { mw: 5, minutes: 60 },
} as const

export function current<T>(table: [number, T][], t: number): T {
  let i = 0
  while (i + 1 < table.length && table[i + 1][0] <= t) i++
  return table[i][1]
}

// La elección y el reloj son la única fuente de verdad, también al cargar.
export function mobileSupport(story: Story, game: Game, at=game.minute) {
  const spec = story.mobile
  if (!spec || game.grid) return
  const answer = game.choices[spec.call]
  if (answer === 'hospital' || answer === 'water')
    return { service:answer, from:0, until:spec.minutes, active:at<spec.minutes, mw:0 }
  if (answer === 'later') {
    const until = spec.later + spec.minutes
    const active = at >= spec.later && at < until
    return { service:'network', from:spec.later, until, active, mw:active ? spec.mw : 0 }
  }
}

export function advanceMobile(story: Story, g: Game, post: Post) {
  const support=mobileSupport(story,g)
  if (!support) return
  const from='Defensa Civil'
  if (g.minute===support.from)
    post(g,{kind:'success',from,text:'Entró el grupo móvil. Tenés '+support.mw+' MW extra durante '+(support.until-support.from)+' min.'})
  if (support.active && support.mw && g.minute===support.until-5)
    post(g,{kind:'alert',from,text:'En cinco minutos se desconecta el grupo móvil. Revisá el margen.'})
  if (g.minute===support.until) {
    const end=support.service==='network'?'Revisá el margen.':
      'Revisá la alimentación de '+(support.service==='hospital'?'la guardia.':'las bombas.')
    post(g,{kind:'success',from,text:'Se retiró el grupo móvil. '+end})
  }
}

export function isPlan(plan: unknown): plan is HydroPlan {
  return plan === 'peak' || plan === 'steady'
}

function restriction(story: Story, at: number, plan: HydroPlan) {
  if (current(story.supply, at) <= 0) return 'Esperá la vuelta del enlace regional para pedir el refuerzo.'
  if (story.duration - at < HYDRO[plan].minutes) return `Faltan menos de ${HYDRO[plan].minutes} min para el relevo.`
  if (plan === 'peak' && current(story.weather, at) === 'storm') return 'La tormenta impide autorizar un pico nuevo.'
  return ''
}

export function hydroBlock(story: Story, g: Game, plan: HydroPlan) {
  if (!g.sources) return 'Esta guardia no tiene reserva hidroeléctrica.'
  if (g.sources.hydro) return 'Ya usaste el cupo de esta guardia.'
  return restriction(story, g.minute, plan)
}

/** El cupo es independiente de los acuerdos y del combustible del grupo local. */
export function hydroPower(game: Game, supply: number) {
  const h = game.sources?.hydro
  return h && supply > 0 && game.minute >= h.at && game.minute < h.until ? HYDRO[h.plan].mw : 0
}

export function startHydro(g: Game, plan: HydroPlan, post: Post) {
  const { mw, minutes } = HYDRO[plan]
  g.sources = { hydro: { plan, at: g.minute, until: g.minute + minutes } }
  post(g, { kind: 'success', from: 'Enlace regional', hydro: plan,
    text: `Refuerzo hidroeléctrico confirmado. Llegan ${mw} MW durante ${minutes} min. Es el único cupo del turno.` })
}

export function advanceHydro(g: Game, post: Post) {
  const h = g.sources?.hydro
  if (!h) return
  const mw = HYDRO[h.plan].mw
  if (h.until - g.minute === 5)
    post(g, { kind: 'alert', from: 'Enlace regional', hydro: 'reminder',
      text: `En 5 min se retira el refuerzo de ${mw} MW. Revisá el margen antes de reconectar.` })
  if (h.until === g.minute)
    post(g, { kind: 'system', from: 'Enlace regional', hydro: 'end',
      text: `Finalizó el refuerzo hidroeléctrico de ${mw} MW. El próximo cupo llega en otra guardia.` })
}

/** Un guardado previo a la reserva conserva su turno con un cupo intacto. */
export function restoreSources(g: Game, story: Story, enabled: boolean) {
  const markers = g.messages.filter(m => m.hydro !== undefined)
  if (!enabled) return g.sources === undefined && !markers.length
  if (g.sources === undefined) g.sources = { hydro: null }
  const state = g.sources
  if (!state || typeof state !== 'object' || Array.isArray(state)) return false
  const h = state.hydro
  if (h === null) return !markers.length
  if (!h || !isPlan(h.plan) || !Number.isSafeInteger(h.at) || h.at < 0 || h.at > g.minute
    || h.until !== h.at + HYDRO[h.plan].minutes || restriction(story, h.at, h.plan)) return false
  const expected: [Message['hydro'], number, Message['kind']][] = [[h.plan,h.at,'success']]
  if (g.minute >= h.until - 5) expected.push(['reminder', h.until - 5, 'alert'])
  if (g.minute >= h.until) expected.push(['end', h.until, 'system'])
  return markers.length === expected.length && markers.every((m,i) =>
    m.hydro === expected[i][0] && m.minute === expected[i][1] && m.kind === expected[i][2])
}
