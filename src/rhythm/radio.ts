import type { Message } from '../core'

const windowMinutes = 15

/** La importancia no depende del remitente ni de la redacción del guion. */
export function urgent(msg: Message) {
  return msg.kind === 'alert' || msg.pledge === 'missed' || msg.incident === 'trip'
}
function routine(msg: Message) {
  return !urgent(msg) && !msg.hydro && !msg.incident && !msg.pledge && msg.kind !== 'success'
}

export function bulletin(messages: Message[], reviewed: number) {
  const latest = messages.at(-1)
  if (!latest) return
  const waiting = messages.filter(m => m.id > reviewed && urgent(m))
  if (waiting.length) return { message: waiting.at(-1)!, alerts: waiting.length, grouped: 0 }

  // La actividad del barrio no desplaza la llegada de un equipo o un refuerzo.
  const recent = messages.filter(m => m.id > reviewed && latest.minute - m.minute <= windowMinutes)
  const useful = recent.filter(m => !routine(m) || m.kind === 'system').at(-1)
  const message = useful ?? latest
  const grouped = recent.filter(m => m.id !== message.id && routine(m)).length
  return { message, alerts: 0, grouped }
}

export function groupMessages(messages: Message[]) {
  const groups: { routine: boolean; items: Message[] }[] = []
  for (const msg of messages.slice().reverse()) {
    const last = groups.at(-1)
    if (routine(msg) && last?.routine && last.items.length < 6 &&
        last.items[0].minute - msg.minute <= windowMinutes) {
      last.items.push(msg)
    } else {
      groups.push({ routine: routine(msg), items: [msg] })
    }
  }
  return groups
}
