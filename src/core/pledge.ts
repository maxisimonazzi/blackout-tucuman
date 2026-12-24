import { clamp, formatTime } from './model'
import type { Game, Message, Mode, Sector, Story } from './types'

export const PLEDGE_MINUTES = 60
export const PLEDGE_TRUST = 8
const NOTICE = 10
type Post = (g: Game, message: Omit<Message, 'id' | 'minute'>) => void

/** Solo reutiliza voces que ya pasaron por la radio en esta partida. */
function station(g: Game) {
  return g.messages.find(m => /^(FM |Radio )/.test(m.from))?.from ?? 'Radio local'
}

export function openPledge(g: Game, story: Story, sector: Sector, post: Post) {
  const due = g.minute + PLEDGE_MINUTES
  g.pledge = { zone: sector.id, at: g.minute, due, status: 'pending' }
  post(g, {
    kind: 'radio', from: station(g), zone: sector.id, pledge: 'pending',
    text: `Lo acaba de confirmar la central al aire. A las ${formatTime(story, due)}, ${sector.name} va a tener luz al 100 %. A esa hora volvemos a llamar.`,
  })
}

/** Después de las protecciones y del guion. Cuenta el suministro en el instante acordado. */
export function advancePledge(g: Game, story: Story, sector: Sector, post: Post) {
  const p = g.pledge!
  const state = g.zones[p.zone]
  if (p.due - g.minute === NOTICE) {
    const hour = formatTime(story, p.due)
    const advice = state.mode === 'full' ? 'Mantené el suministro pleno.' : 'Todavía falta recuperar el 100 %.'
    post(g, {
      kind: 'alert', from: station(g), zone: p.zone, pledge: 'reminder',
      text: `Quedan ${NOTICE} minutos para la promesa de las ${hour} en ${sector.name}. ${advice}`,
    })
    return
  }
  if (p.due !== g.minute) return
  const kept = state.mode === 'full' && !state.fault
  p.status = kept ? 'kept' : 'missed'
  g.trust = clamp(g.trust + (kept ? PLEDGE_TRUST : -PLEDGE_TRUST))
  const reply = kept
    ? 'Acá arrancó la heladera y en la vereda de enfrente también tienen luz. Cumplieron la palabra.'
    : state.mode === 'limited'
      ? 'En mi casa volvió, pero en la de al lado siguen a oscuras. En la radio dijeron que volvía para todos.'
      : 'Anoté la hora en un papelito al lado de la radio. Ya es la hora y seguimos sin luz.'
  post(g, {
    kind: 'neighbor', from: `Oyente · ${sector.name}`, zone: p.zone, pledge: p.status,
    text: reply,
  })
}

/** El registro permite validar el resultado aunque el jugador vuelva a operar en el mismo minuto. */
export function checkPledge(g: Game, story: Story) {
  const p = g.pledge
  const notes = g.messages.filter(m => m.pledge !== undefined)
  if (p === undefined) return notes.length === 0
  if (!p || typeof p.zone !== 'string' || !Object.hasOwn(g.zones, p.zone)
    || !Number.isSafeInteger(p.at) || p.at < 0 || p.at > g.minute
    || p.due !== p.at + PLEDGE_MINUTES || p.due > story.duration
    || notes.some(m => m.zone !== p.zone || m.mode !== undefined)) return false
  const [start, notice, answer] = notes
  if (start?.pledge !== 'pending' || start.kind !== 'radio' || start.minute !== p.at) return false
  if (g.minute >= p.due - NOTICE && (notice?.pledge !== 'reminder' || notice.kind !== 'alert' || notice.minute !== p.due - NOTICE)) return false
  let mode: Mode = 'full'
  for (const m of g.messages) {
    if (m.zone !== p.zone) continue
    if (m === start && mode === 'full') return false
    if (m === answer) break
    if (m.mode) mode = m.mode
  }
  if (g.minute < p.due) return p.status === 'pending' && notes.length === (g.minute < p.due - NOTICE ? 1 : 2)
  return notes.length === 3 && answer.minute === p.due && answer.kind === 'neighbor'
    && answer.pledge === p.status && p.status === (mode === 'full' ? 'kept' : 'missed')
}
