import type { ClaimSpec, ClaimState, Crew, Game, Message, MessageKind, Mode, Sector } from './types'
import { CHECK_MINUTES, crewName } from './teams'

export type Notify = (g: Game, kind: MessageKind, from: string, text: string, zone?: string, mode?: Mode, incident?: Message['incident']) => void
const extraMinutes = (spec: ClaimSpec) => spec.repair ?? 24

function pending(spec: ClaimSpec): ClaimState {
  return {
    zone: spec.zone, at: spec.at, status: 'pending',
    text: spec.text ?? 'En la otra vereda hay luz. En esta cuadra, nada. ¿Pueden mandar a alguien a revisar?',
    from: spec.from ?? 'Centro vecinal',
  }
}

export function openClaim(g: Game, spec: ClaimSpec, send: Notify) {
  g.claim = pending(spec)
  send(g, 'neighbor', g.claim.from, g.claim.text, spec.zone)
}

export function assignClaim(g: Game, c: Crew, sector: Sector, send: Notify) {
  c.kind = 'inspection'
  g.claim!.crewId = c.id
  g.claim!.status = 'checking'
  const start = c.team?.departure ?? 'Vamos a revisar la cuadra.'
  send(g, 'system', crewName(c), `${start} En ${c.end - c.start} min pasamos el primer parte de la cuadra en ${sector.name}.`, sector.id)
}

/** El primer parte y una eventual reparación nunca cambian el estado del sector. */
export function inspect(g: Game, team: Crew, spec: ClaimSpec, send: Notify): boolean {
  const claim = g.claim!
  const from = crewName(team)
  if (team.arrive === g.minute)
    send(g, 'system', from, team.team?.arrival ?? 'Llegamos a la cuadra del reclamo. Vamos a comprobar qué pasa en las casas.', claim.zone)
  if (team.end !== g.minute) return false
  if (claim.status === 'checking') {
    claim.verifiedAt = g.minute
    if (spec.real) {
      claim.status = 'repairing'
      team.end = g.minute + extraMinutes(spec)
      send(g, 'alert', from, `El reclamo era correcto. Hay una falla en la cuadra. Nos quedamos ${extraMinutes(spec)} min más para repararla.`, claim.zone)
      return false
    }
  }
  claim.endedAt = g.minute
  claim.status = spec.real ? 'fixed' : 'clear'
  const result = spec.real ? 'Reparamos la falla de la cuadra.' : 'La falla de la cuadra era transitoria.'
  const sector = g.zones[claim.zone]
  const detail = sector.mode === 'off' ? 'El sector sigue sin suministro.' : sector.mode === 'limited' ? 'El sector sigue al 50 %.' : 'Los vecinos confirmaron que ya tienen luz.'
  g.trust = Math.min(100, g.trust + (spec.real ? 10 : 6))
  send(g, 'success', from, `${result} ${detail} ${team.team?.complete ?? 'Equipo disponible.'}`, claim.zone)
  return true
}

export function claimSummary(g: Game) {
  if (!g.claim) return ''
  const notes: Record<ClaimState['status'], string> = {
    pending: 'La denuncia de una cuadra quedó sin atender.',
    checking: 'El relevo recibió una inspección de cuadra todavía en curso.',
    repairing: 'El equipo confirmó una falla en la cuadra y sigue trabajando.',
    fixed: 'La inspección permitió reparar una falla puntual en la cuadra.',
    clear: 'La cuadrilla verificó que la falla puntual había sido transitoria.',
  }
  return notes[g.claim.status]
}

export function checkClaim(g: Game, spec?: ClaimSpec) {
  const teams = g.crews.filter(c => c.kind === 'inspection')
  const claim = g.claim
  if (!spec || g.minute < spec.at) return claim === undefined && teams.length === 0
  const init = pending(spec)
  if (!claim || claim.zone !== init.zone || claim.at !== init.at
      || typeof claim.from !== 'string' || !claim.from.trim() || typeof claim.text !== 'string' || !claim.text.trim()) return false
  claim.from = init.from
  claim.text = init.text
  if (claim.status === 'pending')
    return !teams.length && claim.crewId === undefined && claim.verifiedAt === undefined && claim.endedAt === undefined
  if (!g.crews.some(t => t.id === claim.crewId)) return false
  const verified = claim.verifiedAt
  const minimum = g.crews[0]?.team ? 2 : CHECK_MINUTES + 1
  if (verified !== undefined && (!Number.isInteger(verified) || verified < spec.at + minimum || verified > g.minute)) return false
  if (claim.status === 'clear' || claim.status === 'fixed') {
    const expectedStatus = spec.real ? 'fixed' : 'clear'
    return !teams.length && claim.status === expectedStatus && verified !== undefined && claim.endedAt !== undefined &&
      claim.endedAt <= g.minute && claim.endedAt === verified + (spec.real ? extraMinutes(spec) : 0)
  }
  const c = teams[0]
  if (teams.length !== 1 || c.id !== claim.crewId || c.zone !== spec.zone || claim.endedAt !== undefined ||
      !Number.isSafeInteger(c.start) || c.start < spec.at || c.start > g.minute ||
      !Number.isSafeInteger(c.arrive) || c.arrive <= c.start || !Number.isSafeInteger(c.end) || c.end <= g.minute) return false
  const firstReport = c.arrive + (c.plan?.work ?? CHECK_MINUTES)
  if (claim.status === 'checking') return verified === undefined && c.end === firstReport
  return claim.status === 'repairing' && spec.real && verified === firstReport && c.end === verified + extraMinutes(spec)
}
