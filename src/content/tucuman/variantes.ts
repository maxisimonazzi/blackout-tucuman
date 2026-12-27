import type { Event, Story } from '../../core/types'
import { fault, radio } from './voces'
import { localRequests } from './pedidos'

export type Difficulty = 'tranquila' | 'normal' | 'brava'
type Forecast = { at: number; text: string }
type Random = (low: number, high: number) => number

const tuning = {
  tranquila: { margin: 1.12, repair: .81, extra: 0 },
  normal: { margin: 1, repair: 1, extra: 54 },
  brava: { margin: .91, repair: 1.18, extra: 100 },
}

// Los rangos se mantienen lejos del final para que siempre sea posible reparar.
// El sector adicional queda fuera tanto del guion fijo como de la última cuadra.
const incidents: Record<string, [earliest: number, latest: number, zone: string, job: string][]> = {
  'guardia-diciembre': [[447, 531, 'centro', 'Un cartel se soltó en una galería del Centro. Los locales están sin suministro.']],
  navidad: [
    [111, 178, 'yerba', 'En las últimas cuadras de Aconquija se apagaron las vidrieras. Una cuadrilla tiene que revisar el sector.'],
    [214, 287, 'sur', 'Un corte dejó al Sur sin servicio en plena preparación de la cena. Los vecinos esperan en las veredas.'],
  ],
  cerro: [[178, 221, 'centro', 'Se anegó el ingreso a una galería. El sector requiere una revisión local.']],
  clasico: [[153, 210, 'marcos', 'Los bares de Marcos Paz se quedaron sin señal y sin luz. Confirmaron una avería local.']],
  madrugada: [[62, 150, 'yerba', 'Los primeros repartidores encontraron todo apagado al pie del cerro. El turno nocturno confirmó la avería.']],
  blackout: [[124, 209, 'centro', 'Un edificio de la plaza Independencia detectó una falla en el Centro. Hace falta una revisión local.']],
}

// Los porcentajes son estimaciones en ficción. Nunca anticipan el instante
// exacto de la tormenta ni dónde van a ocurrir las averías.
function forecastFor(story: Story, high: number, low: number): Forecast[] {
  const t = Math.round(Math.max(...story.temperature.map(p => p[1])))
  const parts: Record<string, [number, string][]> = {
    'guardia-diciembre': [
      [0, `Hasta ${t} °C · Posibles tormentas hacia la noche`],
      [315, `${high} % de tormentas nocturnas desde San Javier`],
      [532, 'Ráfagas probables · Viajes más lentos si llueve'],
      [695, `Lluvia en retirada · ${low} % de nuevos chaparrones`],
    ],
    navidad: [
      [0, 'Noche calurosa · Se prevé un pico antes del brindis'],
      [153, `${low} % de chaparrones hacia la medianoche`],
      [310, `${high} % de lluvia durante la sobremesa`],
      [414, 'Se esperan claros al final del turno'],
    ],
    cerro: [
      [0, `Hasta ${t} °C · ${high} % de tormentas en el pedemonte`],
      [73, 'Ráfagas desde el oeste · Visibilidad reducida'],
      [181, `${low} % de que la lluvia se retire antes del anochecer`],
      [229, `${high} % de que ingrese otra banda de lluvia`],
      [353, 'El frente pierde fuerza · Pueden quedar calles anegadas'],
    ],
    clasico: [
      [0, `Hasta ${t} °C · Llega gente a los dos estadios`],
      [107, `Humedad en ascenso · ${low} % de lluvia aislada`],
      [206, 'Salida en la próxima hora · Se prevén demoras'],
      [258, 'Noche cálida · Posible pico de consumo en las casas'],
    ],
    madrugada: [
      [0, `Lluvia intermitente · ${low} % de ráfagas`],
      [99, `${high} % de lloviznas antes del amanecer`],
      [225, 'Puede mejorar la visibilidad en la próxima hora'],
      [311, 'Se esperan claros con la primera luz del día'],
    ],
    blackout: [
      [0, 'Noche cálida · Aporte regional sin horario confirmado'],
      [98, `${low} % de tormentas antes de medianoche`],
      [198, `Cambió el viento · ${high} % de tormentas más tarde`],
      [330, 'Frente en retirada · Puede seguir la lluvia'],
      [457, 'Se espera un amanecer más fresco y despejado'],
    ],
  }
  return (parts[story.id] ?? []).map(([at, text]) => ({ at, text }))
}

// Un chaparrón secundario puede alterar los viajes. La tirada queda oculta.
// Los frentes que definen el relato de cada guardia siempre ocurren.
function showers(story: Story, high: number, low: number, roll: number) {
  switch (story.id) {
    case 'guardia-diciembre':
      if (roll <= low) story.weather.push([791, 'rain'], [818, 'clear'])
      break
    case 'navidad':
    case 'madrugada':
      if (roll > high) {
        const rain = story.weather.find(([at, sky]) => at > 0 && sky === 'rain')
        if (rain) rain[1] = 'cloud'
      }
      break
    case 'cerro':
      if (roll <= low) story.weather.push([208, 'cloud'])
      break
    case 'clasico':
      if (roll <= low) story.weather.push([138, 'rain'], [186, 'cloud'])
      break
    case 'blackout':
      if (roll <= low) story.weather.push([114, 'storm'], [134, 'cloud'])
      break
  }
  story.weather.sort((a, b) => a[0] - b[0])
}

function firstShift(story: Story) {
  // La base original sigue sirviendo para partidas de la primera versión.
  // En campaña el reclamo y sus respuestas pertenecen al motor de inspección.
  story.events = story.events.filter(e => !(e.type === 'fault' && e.at === 755 && e.zone === 'sur')
    && !(e.type === 'message' && e.at === 834 && e.zone === 'sur'))
  story.events.push(
    radio(91, 'lili', 'Soy Lili, de la guardia. Mirá el respaldo del hospital antes de limitar el Norte. Si baja demasiado, llamame.', 'radio', 'norte'),
    radio(594, 'lili', 'Acá seguimos con la guardia abierta. Si te ofrecen el camión con combustible, fijate cuánto nos queda primero.', 'radio', 'norte'),
    radio(744, 'fm', 'La oficina regional da por superada la restricción. Los centros vecinales siguen recibiendo llamados de cuadras enteras.'),
  )
  // Los avisos originales citan la oferta del parte, no los bonos del jugador.
  for (const e of story.events) {
    if (e.type === 'fault') continue
    const part = e.type === 'decision' ? e.decision : e
    const supply = story.supply.find(([at]) => at === e.at)
    if (supply) part.text = part.text.replace(/\d+ MW/, `${supply[1]} MW`)
  }
}

/** Se aplica exclusivamente sobre copias nuevas de las historias de Tucumán. */
export function vary(story: Story, seed: number, difficulty: Difficulty): Forecast[] {
  const dial = tuning[difficulty]
  let state = seed >>> 0
  for (const ch of story.id) state = Math.imul(state ^ ch.charCodeAt(0), 16777619) >>> 0
  const random: Random = (low, high) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return low + Math.floor((state / 4294967296) * (high - low + 1))
  }

  const heat = random(-2, 2)
  for (const p of story.temperature) p[1] += heat
  for (const w of story.weather) if (w[0]) w[0] += random(-12, 12)
  for (const p of story.supply) {
    // El comienzo da tiempo a leer los controles y el último cupo permite
    // completar la restitución en cualquier dificultad. El cero de 06 se conserva.
    const scale = p[0] === 0 ? (difficulty === 'tranquila' ? 1.05 : 1) : dial.margin
    p[1] = Math.round(p[1] * scale * (1 + random(-23, 23) / 1000))
  }

  if (story.id === 'guardia-diciembre') firstShift(story)
  // Insertar tras el sorteo conserva el clima, las averías y los viajes de semillas antiguas.
  if (story.id === 'navidad') {
    const i=story.supply.findIndex(([t])=>t===312)
    story.supply.splice(i+1,0,[342,story.supply[i][1]+90])
  }
  const jitter = story.id === 'cerro' ? 12 : 7
  const randomFault = (e: Extract<Event, { type: 'fault' }>) => {
    e.at += random(-jitter, jitter)
    e.repair = Math.max(12, Math.round((e.repair + random(-6, 7)) * dial.repair))
  }
  for (const e of story.events) if (e.type === 'fault') randomFault(e)

  const high = random(65, 90)
  const low = random(20, 48)
  const extra = incidents[story.id]
  if (extra?.length) {
    // Consumí los mismos números en los tres niveles para conservar el clima.
    const enable = random(1, 100) <= dial.extra
    const [from, to, zone, text] = extra[random(0, extra.length - 1)]
    const e = fault(random(from, to), zone, 28, text)
    randomFault(e)
    if (enable) story.events.push(e)
  }
  story.events.sort((a, b) => a.at - b.at)
  showers(story, high, low, random(1, 100))
  localRequests(story, random)
  return forecastFor(story, high, low)
}
