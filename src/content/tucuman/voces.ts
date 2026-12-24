import type { Choice, Event, MessageKind, Mode } from '../../core/types'

export const voices = {
  vero: 'Vero · Despacho', marta: 'Marta · Centro', rocio: 'Rocío · Marcos Paz',
  beto: 'Beto · Sur', lili: 'Lili · Enfermería', guille: 'Guille · Este',
  fm: 'FM del Parque', region: 'Enlace regional', muni: 'Intendente',
  cielo: 'Observatorio', agua: 'Planta de agua', defensa: 'Defensa Civil',
  comercio: 'Cámara de Comercio', clubes: 'Red de centros vecinales',
  transito: 'Coordinación de tránsito',
} as const

type Voice = keyof typeof voices
const neighbors = { marta: 'centro', rocio: 'marcos', beto: 'sur', guille: 'este' }

export const radio = (at: number, who: Voice, text: string, kind: MessageKind = 'radio', zone?: string): Event =>
  ({ at, type: 'message', kind, from: voices[who], text, ...(zone ? { zone } : {}) })

export const neighbor = (at: number, who: keyof typeof neighbors, text: string, ifMode?: Mode): Event =>
  ({ at, type: 'message', kind: 'neighbor', from: voices[who], text, zone: neighbors[who], ...(ifMode ? { ifMode } : {}) })

export const fault = (at: number, zone: string, repair: number, job: string): Extract<Event, { type: 'fault' }> =>
  ({ at, type: 'fault', zone, repair, job })

export const call = (at: number, id: string, who: Voice, title: string, text: string, ...options: Choice[]): Event =>
  ({ at, type: 'decision', decision: { id, from: voices[who], title, text, options } })

interface Effects {
  supply?: [mw: number, minutes: number]
  water?: number
  hospital?: number
  trust?: number
}

// Una misma cifra alimenta la vista previa de la llamada y sus consecuencias.
export function reply(id: string, label: string, result: string, { supply, ...effects }: Effects): Choice {
  const changes: string[] = []
  const signed = (n: number) => (n < 0 ? '−' : '+') + Math.abs(n)
  if (supply) changes.push(`${signed(supply[0])} MW durante ${supply[1]} min`)
  if (effects.water) changes.push(`${signed(effects.water)} de agua`)
  if (effects.hospital) changes.push(`${signed(effects.hospital)} de reserva sanitaria`)
  if (effects.trust) changes.push(`${signed(effects.trust)} de confianza`)
  return {
    id, label, detail: changes.join(' · '), result, ...effects,
    ...(supply ? { bonus: { mw: supply[0], minutes: supply[1] } } : {}),
  }
}
