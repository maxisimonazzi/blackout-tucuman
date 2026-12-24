import type { HandOff } from '../campaign'
import { notebook } from '../content/tucuman/cuaderno'
import type { Outlet } from '../phone/newsroom'
import { count, duration } from '../ui'

export type Outcome = 'heroe' | 'oficina' | 'yerba' | 'casa' | 'apagon'

type Page = {
  title: string
  scene: string
  headlines: Record<Outlet, string>
  onAir: string
  fede: string
}

const pages: Record<Outcome, Page> = {
  heroe: {
    title: 'El héroe de la guardia',
    scene: 'En la parada de la Mate de Luna, un señor se levanta para que te sientes. Es Beto. Te reconoce por la voz.',
    headlines: {
      hora: 'El verano terminó con los siete sectores encendidos',
      vereda: 'La guardia sostuvo la ciudad. ¿Cuándo llegan las obras?',
      arde: '¡Se encendió la última ventana y aplaudió hasta el de enfrente!',
    },
    onAir: 'Beto, te escuchamos. Ya podés apagar la radio a pilas. A la gente que sostuvo la guardia le están mandando un aplauso desde el Sur.',
    fede: 'Mirá vos. Un verano entero puteando al de la luz y ahora resulta que es mi hermano.',
  },
  oficina: {
    title: 'El funcionario del año',
    scene: 'Vero te deja una carpeta con una cinta celeste. Adentro hay una sola hoja. Es el pedido de vacaciones. Falta una firma.',
    headlines: {
      hora: 'La central entregó los partes de las seis guardias del verano',
      vereda: 'Ya está el balance oficial. ¿Quién vuelve a las cuadras que reclamaron?',
      arde: '¡Seis guardias, un solo café y todavía le piden un informe!',
    },
    onAir: 'El oyente que dejó las llaves en el puesto de agua de la Mate de Luna ya las encontró. Vero, podés tachar ese renglón.',
    fede: 'Si te piden un informe de lo que hay para comer, poné que está en trámite.',
  },
  yerba: {
    title: 'El villano de Yerba Buena',
    scene: 'Rocío manda la foto de una reposera vacía sobre la Aconquija. «Para la próxima te la guardo a vos. Así hacemos la espera juntos».',
    headlines: {
      hora: 'Yerba Buena registró la espera más larga de la última guardia',
      vereda: 'Los vecinos de Yerba Buena quieren ver cómo se repartieron los cortes',
      arde: '¡En la Aconquija ya le pusieron tu nombre a una vela!',
    },
    onAir: 'Nos escribió Rocío desde Marcos Paz. Dice que el domingo vuelve a sacar la mesa. El que hizo el reparto de los cortes lleva el hielo.',
    fede: 'Si vas a subir por la Aconquija, avisá. Te presto la gorra y los lentes oscuros.',
  },
  casa: {
    title: 'El hijo que salvó el hospital',
    scene: 'Volvés al Sur con dos mensajes sin leer. Lili te agradece por el respaldo del hospital. Mamá te pregunta si todavía te acordás dónde vivís.',
    headlines: {
      hora: 'El hospital conservó su reserva mientras el Sur acumulaba horas de corte',
      vereda: 'La guardia tuvo respaldo. El Sur pide explicaciones por la espera',
      arde: '¡Aguantó el hospital y en el Sur se derritió hasta el vuelto del heladero!',
    },
    onAir: 'Enfermería nos pide un favor. A la gente del Sur que estuvo esperando con el celular en la mano, gracias por avisar casa por casa.',
    fede: 'Salvaste el hospital, chango. El helado de mamá no tuvo la misma suerte.',
  },
  apagon: {
    title: 'El responsable del apagón histórico',
    scene: 'Las luces de un colectivo barren la vereda. Vero te alcanza el café, se sienta al lado tuyo y da vuelta el parte. «Anotemos por dónde arrancar mañana».',
    headlines: {
      hora: 'Una guardia crítica marcó el final del verano en Tucumán',
      vereda: 'El Gobierno recibe el parte de la crisis. ¿Qué va a hacer el próximo verano?',
      arde: '¡Una noche para el olvido y un verano que nadie va a olvidar!',
    },
    onAir: 'Tenemos las direcciones que mandaron. Hay un cuaderno al lado de la consola. Lo dejamos abierto para el equipo que entra.',
    fede: 'Te iba a gastar con lo de anoche. Mejor vení. Te guardé la silla al lado de la ventana.',
  },
}

// Los desenlaces usan la última guardia de febrero y el promedio de las seis.
// Sin datos de sector nunca se atribuye un corte a una zona concreta.
function outcome(last: HandOff, average: number, stars?: number): Outcome {
  const s = last.summary
  if (last.score < 45 || (s && s.offline >= 100000)) return 'apagon'
  if (stars === 18 && average >= 85 && last.score >= 85 && s?.offline === 0) return 'heroe'
  if (s && s.hospitalMinutes === 0 && s.homeOutage >= 120 && last.choices.prioridad === 'sala') return 'casa'
  if (s && ['yerba', 'marcos'].includes(s.worstZone) && s.yerbaOutage >= 120) return 'yerba'
  if (average >= 80 && last.score >= 85 && s?.offline === 0) return 'heroe'
  return 'oficina'
}

function reason(last: HandOff, average: number, kind: Outcome) {
  const s = last.summary
  switch (kind) {
    case 'apagon':
      return s && s.offline >= 100000
        ? `Quedaron ${count(s.offline)} usuarios sin servicio al amanecer.`
        : `La última guardia cerró con ${last.score} puntos de 100.`
    case 'casa':
      return `Mandaste el refuerzo al hospital y su reserva aguantó. El Sur acumuló ${duration(s!.homeOutage)} de corte equivalente.`
    case 'yerba':
      return `${s!.worstZone === 'marcos' ? 'YB Este' : 'YB Oeste'} encabezó la lista de espera con ${duration(s!.yerbaOutage)} de corte equivalente.`
    case 'heroe':
      return `Cerraste con luz en toda la ciudad, ${last.score} puntos en la última guardia y un promedio de ${average}.`
    case 'oficina':
      return `Entregaste los seis turnos con un promedio de ${average} puntos. La última guardia sumó ${last.score}.`
  }
}

const dates = [
  ['guardia-diciembre', '23 DIC', 'madrugada', 'clubes', 'Los clubes abrieron los salones.', 'camion', 'El camión repuso las reservas.'],
  ['navidad', '24 DIC', 'plaza', 'salones', 'Armamos el brindis en los clubes.', 'reserva', 'Brindamos en las veredas.'],
  ['cerro', '06 ENE', 'refugio', 'escuela', 'La directora repartió las mantas.', 'guardia', 'El móvil trajo combustible al hospital.'],
  ['clasico', '17 ENE', 'salida', 'colectivos', 'Salieron los coches de refuerzo.', 'puestos', 'Los hinchas encontraron agua a la salida.'],
  ['madrugada', '30 ENE', 'silencio', 'corregir', 'Corregimos el parte por la radio.', 'esperar', 'Esperamos a verificar los avisos.'],
  ['blackout', '14 FEB', 'amanecer', 'clubes', 'Los ventiladores volvieron a los clubes.', 'servicios', 'Repusimos agua y combustible.'],
] as const

export function summerEnding(history: HandOff[]) {
  const book = notebook(history)
  if (!book) return
  const last = history.find(h => h.episode === 'blackout')!
  const memories = dates.map(([episode, date, key, a, one, b, two]) => {
    const record = history.find(h => h.episode === episode)!
    const choice = record.choices[key]
    const note = choice === a ? one : choice === b ? two : 'Quedó el parte de esa noche.'
    return { date, note, score: record.score, stars: record.summary?.stars }
  })
  const stars = memories.every(m => m.stars !== undefined)
    ? memories.reduce((n, m) => n + m.stars!, 0) : undefined
  const kind = outcome(last, book.average, stars)
  const page = pages[kind]
  const fact = reason(last, book.average, kind)
  const news = {
    hora: `${fact} El cuaderno de la guardia reúne ${book.checked} de ${book.total} reclamos de cuadra verificados.`,
    vereda: book.promises
      ? `La central cumplió ${book.kept} de ${book.promises} compromisos que asumió al aire. ${fact}`
      : `La radio no registró compromisos con horario de reposición este verano. ${fact}`,
    arde: `${fact} En la puerta del almacén de Beto ya armaron la encuesta del verano. ¿A vos ya te volvió?`,
  }
  const bond = last.summary?.familyTrust
  const family = [
    { who: 'mama', text: bond !== undefined && bond >= 72
      ? 'Gracias por escribirnos, hijo. Te dejé el café en el termo. Acá te esperamos.'
      : bond !== undefined && bond < 50
        ? 'Hijo, la próxima avisá que estás bien. Con un puntito me alcanza.'
        : '¿Ya saliste, hijo? Dejá el bolso en la galería y vení a desayunar.' },
    { who: 'fede', text: page.fede },
    { who: 'mama', text: 'Al mediodía hago milanesas. Te quiero acá en casa.' },
    { who: 'fede', text: kind === 'apagon' ? 'Dejá, ma. Yo lo voy a buscar.' : 'Preguntale si hay luz primero.' },
  ] as const
  return { ...page, kind, fact, book, news, stars, memories, family, offline: last.summary?.offline }
}
