import type { HandOff } from '../../campaign'

const summer = ['guardia-diciembre', 'navidad', 'cerro', 'clasico', 'madrugada', 'blackout']

/** Último cierre de cada fecha. Un cambio de orden en el catálogo no cambia las voces. */
export function notebook(history: (HandOff | undefined)[]) {
  const notes=summer.map(id=>history.find(record=>record?.episode===id))
  if (!notes.every((item): item is HandOff => !!item)) return
  const last=notes.at(-1)!
  const promises=notes.filter(r=>r.pledge)
  const inspections=notes.filter(r=>!r.classic)
  const checked=inspections.filter(r=>r.helped).length
  const kept=promises.filter(r=>r.pledge==='kept').length
  const intro=last.choices.amanecer==='clubes'
    ? 'En el club guardaron un ventilador para la salita. Me lo dejaron en la puerta con una bolsita de tortillas.'
    : 'Al cambio de turno sobró agua para el mate. Me senté con el cuaderno a contar las cuadras que fuimos a ver.'
  const close=checked===inspections.length?
    'Al pie de cada dirección hay una hora y una firma. Beto me pidió una copia para el almacén.':
    last.helped?'Beto llamó para dar las gracias. Antes de cortar me preguntó por las direcciones que siguen sin firma.':
    'En la última hoja me quedó un número del Sur. Cuando arranque la próxima guardia, llamemos nosotros primero.'
  return {
    intro,close,
    average:Math.round(notes.reduce((sum,r)=>sum+r.score,0)/notes.length),
    checked,total:inspections.length,kept,promises:promises.length
  }
}
