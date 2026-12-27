import type { Game } from '../core/types'
import { CELL_DELAY } from '../core/crisis'
import { scripts, type Question, type Relative, type Script, type Situation } from './scripts'

type Option = 'plan' | 'hour'
export interface FamilyLine {
  from: Relative | 'vos'
  text: string
  at: number
  received: number
  change?: number
  quote?: string
  /** Pregunta y paso de la charla. Los mensajes de ambiente no llevan referencia. */
  cue?: string
}

interface Talk {
  key: string
  asked: number
  until: number
  answer?: { option: Option; sent: number; received: number }
}

export interface FamilyState {
  zone: string
  bond: number
  read: number
  delay: number
  since: number
  minute: number
  supply: Situation
  last: Partial<Record<Situation, number>>
  entries: FamilyLine[]
  pending: FamilyLine[]
  talks: Talk[]
}

const INITIAL = 60
const WINDOW = 60
const LATER = 60
const points = { plan: 7, kept: 13, missed: -10 }
export const names = { mama: 'Mamá', fede: 'Fede', vos: 'Vos' }
const situation = (g: Game, home:string): Situation => g.zones[home].fault ? 'fault' : g.zones[home].mode
const scriptFor = (id: string) => Object.hasOwn(scripts, id) ? scripts[id] : undefined
const validMinute = (n: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max

/** Se aplica el vínculo al recibir el mensaje, nunca al ponerlo en la cola. */
function deliver(f: FamilyState, line: FamilyLine) {
  f.entries.push(line)
  f.bond += line.change ?? 0
}

function incoming(f: FamilyState, from: Relative, text: string, cue?: string, change?: number, quote?: string) {
  // La hora de entrega queda fijada al escribir. Una recuperación de señal
  // no permite que la contestación llegue antes que la pregunta.
  const at = f.minute
  const received = Math.max(at + f.delay, f.pending.at(-1)?.received ?? 0)
  const line: FamilyLine = { at, received, from, text, ...(cue ? { cue } : {}), ...(change ? { change } : {}), ...(quote ? { quote } : {}) }
  if (received === at) deliver(f, line)
  else f.pending.push(line)
  return received
}

function ask(f: FamilyState, q: Question) {
  const asked = incoming(f, q.from, q.text, q.id + '.ask')
  f.talks.push({ key: q.id, asked, until: asked + WINDOW })
}

export function createFamily(g: Game): FamilyState {
  const story = scriptFor(g.storyId)
  if (!story || !g.zones[story.home]) throw new Error('La historia no tiene un hogar configurado.')
  const f: FamilyState = {
    zone: story.home, bond: INITIAL, read: 0, delay: 0, since: g.minute, minute: g.minute,
    supply: situation(g,story.home), last: {}, entries: [], pending: [], talks: [],
  }
  if (g.minute > 0) incoming(f, 'mama', 'Ahí te agregué al grupo. Cuando tengás un ratito avisá cómo viene la guardia.')
  else if (f.supply === 'off' || f.supply === 'fault') reaction(f, story)
  else incoming(f, ...story.opening)
  for (const q of story.talks) if (q.at === g.minute) ask(f, q)
  return f
}

export function unreadFamily(g: Game) {
  const f = g.family
  return f ? f.entries.length - f.read : 0
}

/** La UI conoce únicamente las respuestas de una pregunta ya recibida. */
export function familyPrompt(g: Game) {
  const talk = g.family?.talks.find(t => !t.answer && t.asked <= g.minute && g.minute < t.until)
  if (!talk || g.finished) return
  const q = scriptFor(g.storyId)?.talks.find(q => q.id === talk.key)
  if (!q) return
  return {
    until: talk.until, from: names[q.from], text: q.text,
    options: (['plan', 'hour'] as const).map(option => ({ id: q.id + '-' + option, text: q[option][0], option })),
  }
}

export function canReply(g: Game, id: string): boolean {
  if (!g.family || g.finished || g.decision) return false
  if (id === 'read') return unreadFamily(g) > 0
  return familyPrompt(g)?.options.some(o => o.id === id) ?? false
}

export function replyFamily(g: Game, id: string, delay: number) {
  const f = g.family
  if (!f || !canReply(g, id)) return
  if (id !== 'read') {
    const chosen = familyPrompt(g)!.options.find(o => o.id === id)!
    const q = scripts[g.storyId].talks.find(q => q.id + '-' + chosen.option === id)!
    const t = f.talks.find(t => t.key === q.id)!
    const sent = g.minute
    const received = sent + delay
    f.delay = delay
    t.answer = { option: chosen.option, sent, received }
    f.entries.push({ from: 'vos', at: sent, received, text: chosen.text, quote: q.text, cue: q.id + '.' + chosen.option })
    if (!delay) incoming(f, q.from, q[chosen.option][1], q.id + '.heard')
  }
  f.read = f.entries.length
}

function progress(f: FamilyState, s: Script, minute: number) {
  for (const q of s.talks) if (q.at === minute) ask(f, q)
  for (const [at, from, line] of s.beats) if (at === minute) incoming(f, from, line)
  for (const talk of f.talks) {
    const q = s.talks.find(q => q.id === talk.key)!
    const a = talk.answer
    if (!a) {
      if (talk.until === minute) incoming(f, q.from, q.quiet, q.id + '.quiet')
      continue
    }
    if (minute === a.received) incoming(f, q.from, q[a.option][1], q.id + '.heard')
    if (minute !== a.received + LATER) continue
    if (a.option === 'plan') incoming(f, q.from, q.plan[2], q.id + '.done', points.plan, q.plan[0])
    else if (f.supply === 'full') incoming(f, q.from, q.hour[2], q.id + '.kept', points.kept, q.hour[0])
    else incoming(f, q.from, q.hour[3], q.id + '.missed', points.missed, q.hour[0])
  }
  if (minute === s.farewellAt) {
    const close = f.bond >= 72 ? 'Gracias por hacernos un lugar en tu guardia. ' :
      f.bond < INITIAL ? 'Después hablamos con más calma. ' : ''
    incoming(f, 'mama', close + s.farewell[Number(f.supply !== 'full')])
  }
}

function reaction(f: FamilyState, s: Script, previous?: Situation) {
  const mode = f.supply
  // Los cambios seguidos durante la pausa no llenan el chat de copias.
  const last = f.last[mode]
  if (last !== undefined && f.minute - last < 25) return
  // El mismo corte puede pasar por avería y quedar apagado al terminar la obra.
  // Se recuerda desde el envío, incluso si las tres burbujas siguen en cola.
  const firstCut = (mode === 'off' || mode === 'fault') && previous !== 'fault' && previous !== 'off'
    && f.last.off === undefined && f.last.fault === undefined
  f.last[mode] = f.minute
  if (firstCut) {
    incoming(f, 'fede', s.shout)
    incoming(f, 'mama', s.firstCut[0])
    const note = mode === 'fault' ? 'Avisan que hay una avería '+s.where+'. ' : ''
    incoming(f, 'fede', note + s.firstCut[1])
    return
  }
  const first = last === undefined
  if (mode === 'fault') incoming(f, 'fede', 'Nos avisaron que hay una avería '+s.where+'. Aunque vuelva en los otros barrios, acá hay que esperar a la cuadrilla.')
  else if (mode === 'off' && previous === 'fault') incoming(f, 'mama', 'Ya se fue la cuadrilla. Por las dudas te aviso que todavía estamos sin luz.')
  else if (mode === 'off') {
    // El remate se cuenta una sola vez, incluso con el teléfono sin señal.
    const scene = s.repeatCut
    const told = (line: FamilyLine) => line.text === scene?.[0]?.[1]
    if (scene?.length && !f.entries.some(told) && !f.pending.some(told)) {
      for (const [from, text] of scene) incoming(f, from, text)
    } else incoming(f, 'fede', s.off)
  }
  else if (mode === 'limited') incoming(f, 'mama', first ? s.limited : 'Otra vez la cuadra a medias. Avisame si sabés algo.')
  else incoming(f, 'mama', first ? s.full : '¡Volvió de nuevo! Acá ya tenemos luz en toda la cuadra.')
}

/** Llamar al cerrar el minuto de simulación y al operar en pausa. */
export function updateFamily(g: Game, delay: number) {
  const f = g.family
  const script = scriptFor(g.storyId)
  if (!f || !script || f.minute > g.minute) return
  const tick = g.minute !== f.minute
  const previous = f.supply
  f.minute = g.minute
  f.delay = delay
  f.supply = situation(g,f.zone)
  while (f.pending.length && f.pending[0].received <= g.minute) deliver(f, f.pending.shift()!)
  if (previous !== f.supply) reaction(f, script, previous)
  if (tick) progress(f, script, g.minute)
}

export function familyFollowup(g: Game) {
  const answered = g.family?.talks.slice().reverse().find(t => t.answer && t.answer.received + LATER > g.minute)?.answer
  return answered && { ...answered, due: answered.received + LATER }
}

export function familySummary(g: Game): string {
  const f = g.family
  if (!f) return ''
  const home = f.supply === 'full' ? 'En casa terminaron con luz.' : f.supply === 'limited'
    ? 'La cuadra terminó con luz a medias.' : 'La familia terminó la guardia sin luz.'
  const results = f.entries.filter(e => e.change)
  const missed = results.filter(e => e.change === points.missed).length
  const note = missed === 2 ? 'Las dos promesas familiares quedaron sin cumplir.'
    : missed ? 'Quedó una promesa familiar sin cumplir.'
    : results.some(e => e.change === points.kept) ? 'Cumpliste tu palabra en casa.'
    : results.length ? 'Se organizaron con tu aviso.' : f.talks.some(t => t.answer)
      ? 'Quedó una respuesta en camino.' : 'Los tuyos se organizaron por su cuenta.'
  return home + ' ' + note + ' Vínculo familiar ' + f.bond + '/100.'
}

/** Se valida lo que puede ejecutarse tras cargar, incluidas las dos colas. */
export function validFamily(g: Game): boolean {
  const f = g.family
  const s = scriptFor(g.storyId)
  if (!f || !s || f.zone !== s.home || !g.zones[f.zone] || f.supply !== situation(g,f.zone)
    || f.minute !== g.minute || !validMinute(f.since, g.minute) || !validMinute(f.delay)
    || !f.last || typeof f.last !== 'object' || Array.isArray(f.last)
    || !Object.entries(f.last).every(([k, v]) => ['full', 'limited', 'off', 'fault'].includes(k) && validMinute(v, g.minute))
    || !validMinute(f.bond, 100) || !Array.isArray(f.entries) || !f.entries.length || !validMinute(f.read, f.entries.length)
    || !Array.isArray(f.pending) || !Array.isArray(f.talks)) return false

  const shown = (e: FamilyLine) => e.from === 'vos' ? e.at : e.received
  const validLine = (e: FamilyLine) => !!e && ['mama', 'fede', 'vos'].includes(e.from)
    && typeof e.text === 'string' && !!e.text.trim() && (e.quote === undefined || typeof e.quote === 'string' && !!e.quote.trim())
    && validMinute(e.at, g.minute) && e.at >= f.since && validMinute(e.received) && e.received >= e.at
    && e.received - e.at <= CELL_DELAY
    && (e.change === undefined || Object.values(points).includes(e.change))
  if (!f.entries.every((e, i) => validLine(e) && shown(e) <= g.minute && (!i || shown(e) >= shown(f.entries[i - 1])))
    || !f.pending.every((e, i) => validLine(e) && e.from !== 'vos' && e.received > g.minute
      && (!i || e.received >= f.pending[i - 1].received))
    || f.bond !== f.entries.reduce((v, e) => v + (e.change ?? 0), INITIAL)) return false

  const opened = s.talks.filter(q => q.at >= f.since && q.at <= g.minute)
  const all = f.entries.concat(f.pending)
  // El primer grito era un mensaje de ambiente sin referencia de guion.
  for (const line of all) {
    if (line.from === 'fede' && !line.cue && line.text === s.previousShout) line.text = s.shout
  }
  const replies = f.talks.filter(t => t?.answer)
  if (opened.length !== f.talks.length || f.entries.filter(e => e.from === 'vos').length !== replies.length
    || all.filter(e => e.change).length !== replies.filter(t => t.answer!.received + LATER <= g.minute).length) return false
  // Los globos de una charla tienen una referencia desde el formato 2. Para
  // cargar el formato 1 usamos el remitente, las horas y el tipo de intervención.
  // Las citas se renuevan junto con sus respuestas, sin volver a aplicar puntos.
  const used = new Set<FamilyLine>()
  function match(cue: string, from: FamilyLine['from'], at: number, received: number | undefined,
      text: string, quote?: string, change?: number) {
    const candidates = all.filter(e => !used.has(e) && e.from === from && e.at === at
      && (received === undefined || received === e.received) && e.change === change
      && (e.quote === undefined) === (quote === undefined))
    let line = candidates.find(e => e.cue === cue)
    if (!line && g.version === 1) {
      const old = candidates.filter(e => e.cue === undefined)
      // Apertura, pregunta y acuse pueden compartir autor y minuto. La cita
      // original identifica la pregunta aunque la prosa instalada ya sea otra.
      const answer = all.find(e => e.from === 'vos' && e.at >= at)
      const firstQuestion = g.blackout && at === 0 ? all[3] : all[1]
      line = old.find(e => e.text === text)
      if (!line && cue.endsWith('.ask')) {
        line = old.find(e => e.text === answer?.quote)
        if (!line && at === f?.since && old.includes(firstQuestion)) line = firstQuestion
      }
      if (!line && cue.endsWith('.heard')) {
        const own = all.findIndex(e => e.from === 'vos' && e.received === at)
        if (own >= 0) line = old.find(e => all.indexOf(e) > own)
      }
      line ??= old.at(-1)
    }
    if (!line) return false
    used.add(line)
    line.cue = cue
    line.text = text
    if (quote !== undefined) line.quote = quote
    return true
  }
  const complete = f.talks.every((t, i) => {
    const q = opened[i]
    if (!t || t.key !== q.id || !validMinute(t.asked) || t.until !== t.asked + WINDOW
      || !match(q.id + '.ask', q.from, q.at, t.asked, q.text)) return false
    const a = t.answer
    if (a === undefined) return t.until > g.minute || match(q.id + '.quiet', q.from, t.until, undefined, q.quiet)
    if (!a || !['hour', 'plan'].includes(a.option) || !validMinute(a.sent, g.minute) || a.sent < t.asked
      || a.sent >= t.until || !validMinute(a.received) || ![0, CELL_DELAY].includes(a.received - a.sent)) return false
    const speech = q[a.option]
    if (!match(q.id + '.' + a.option, 'vos', a.sent, a.received, speech[0], q.text)) return false
    if (a.received <= g.minute && !match(q.id + '.heard', q.from, a.received, undefined, speech[1])) return false
    const due = a.received + LATER
    if (due > g.minute) return true
    if (a.option === 'plan') return match(q.id + '.done', q.from, due, undefined, q.plan[2], speech[0], points.plan)
    return match(q.id + '.kept', q.from, due, undefined, q.hour[2], speech[0], points.kept)
      || match(q.id + '.missed', q.from, due, undefined, q.hour[3], speech[0], points.missed)
  })
  return complete && all.every(e => used.has(e) || (e.cue === undefined && e.quote === undefined))
}
