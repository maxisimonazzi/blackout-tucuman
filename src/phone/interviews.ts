import type { City, Game, Metrics } from '../core'
import { travelDelay } from '../core/crisis'
import { count, decimal } from '../ui'
import type { Outlet } from './newsroom'
import { companyInterviews, type CompanyInterview } from './utilities'

export interface InterviewCopy {
  role: string
  headline: string
  lead: string
  dialogue: { q: string; a: string }[]
}
export type Interview = CompanyInterview | InterviewCopy & {
  id: 'ersiesta' | 'provincia' | 'municipio' | 'oposicion'
  referral?: never
}

const areas: Record<string, string> = {
  sur: 'el Sur', centro: 'el Centro', norte: 'el Norte', este: 'el Este', oeste: 'el Oeste',
  yerba: 'el oeste de Yerba Buena', marcos: 'el este de Yerba Buena',
}
const line = (q: string, a: string) => ({ q, a })
const power = (value: number) => value < 0.05 ? 'menos de 0,1 MW' : decimal(value) + ' MW'

/** Entrevistas de ficción. Cada redacción repregunta a partir del mismo parte público. */
export function interviews(city: City, g: Game, m: Metrics, outlet: Outlet): Interview[] {
  if (city.id !== 'tucuman') return []
  const voice = (hora: string, vereda: string, arde: string) => ({ hora, vereda, arde })[outlet]
  const area = (id: string) => areas[id] ?? city.zones.find(z => z.id === id)?.name ?? 'la ciudad'
  const destination = (id: string) => area(id).startsWith('el ') ? 'al ' + area(id).slice(3) : 'a ' + area(id)
  const byWait = [...city.zones].sort((a, b) => g.zones[b.id].outage - g.zones[a.id].outage)
  const dark = byWait.filter(z => g.zones[z.id].mode === 'off')
  const half = byWait.filter(z => g.zones[z.id].mode === 'limited')
  const active = dark.length || half.length
  const light = dark.length === city.zones.length ? 'La central marca un apagón total.'
    : dark.length ? `En ${area(dark[0].id)} sigue cortada la luz.`
    : half.length ? `En ${area(half[0].id)} hay suministro al 50 %.`
    : 'Todos los sectores figuran con luz plena.'
  const service = active ? `El parte da ${count(m.offline)} usuarios sin servicio.` : 'El tablero marca cobertura plena.'
  const p = g.pledge
  const pledged = !p ? '' : p.status === 'pending'
    ? `Faltan ${p.due - g.minute} min para el compromiso de luz plena en ${area(p.zone)}. Esa hora la dio la central.`
    : p.status === 'missed'
      ? `En ${area(p.zone)} faltó luz a la hora pactada. Lo dejo asentado como incumplimiento.`
      : `En ${area(p.zone)} hubo luz plena a la hora pactada. Eso sí se lo puedo firmar.`
  const balance = m.margin < 0 ? `Faltan ${power(-m.margin)}.`
    : m.margin > 0 ? `Quedan ${power(m.margin)} de margen.` : 'Estamos justo al límite, sin margen.'
  const temp = decimal(m.temperature) + ' °C'
  const signals = city.zones.filter(z => g.crisis?.zones[z.id]?.signals)
  const corridor = g.crisis?.corridor
  const route = signals.find(z => z.id === corridor?.zone) ?? signals.find(z => g.crisis?.zones[z.id]?.protest) ?? signals[0]
  const street = route ? `En ${area(route.id)} hay semáforos apagados.` : 'La guardia no registra demoras por semáforos apagados.'
  const added = route ? travelDelay(g, route.id) : 0
  const traffic = route && added
    ? `Para ir ${destination(route.id)}, ${added} min extra${added > 6 ? ' entre cruces y desvíos' : ' por los cruces'}. Si abrimos paso, ayudamos al próximo móvil.`
    : route ? `En ${area(route.id)} ya abrimos paso. La demora extra es cero para los que salgan ahora.`
    : 'Por los cruces, nada. El tiempo de viaje y lo que lleve el arreglo corren aparte.'
  const reserve = g.water === 0 ? 'Se agotó la reserva de agua.'
    : g.water < 1 ? 'Queda menos del 1 % de la reserva de agua.' : `La reserva de agua está al ${Math.floor(g.water)} %.`
  const worst = byWait[0]
  const lost = g.zones[worst.id].outage
  const wait = lost ? `En ${area(worst.id)} van ${lost.toLocaleString('es-AR')} min equivalentes de corte.`
    : 'Hasta ahora no se acumularon minutos de corte.'
  const { repairs, faults } = g.stats
  const teams = !faults ? 'Todavía no se registraron averías de sector.'
    : faults === 1 ? (repairs ? 'Las cuadrillas repararon la única avería.' : 'La única avería de sector sigue pendiente.')
    : `Las cuadrillas resolvieron ${repairs} de ${faults} averías.`
  const match = g.storyId === 'clasico'

  return [
    ...companyInterviews({ voice, light, service, balance, temp, teams, wait, match,
      outage: m.offline > 0, restored: m.offline === 0 && lost > 0, deficit: m.margin < 0 }),
    {
      id: 'ersiesta', role: 'Interventor del ERSIESTA',
      headline: voice('Qué controla el ente y quién pone la hora de regreso',
        '¿Quién controla a EDETA mientras el vecino espera?',
          '¡Despertamos al ERSIESTA! La boleta tiene fecha, ¿y la luz?'),
      lead: service + ' Le pedimos al interventor que abra el expediente.',
      dialogue: [
        line(voice('¿Qué dice el parte que tiene delante?', '¿Qué ve usted desde el ente que no vea el barrio?',
          'Sin chamuyo, ¿cómo está la luz ahora?'),
          light + ' Para hablar de una cuadra en particular necesito el reclamo. Con número, si es tan amable.'),
        line(voice('¿A quién le pide explicaciones por un corte?', '¿Y si EDETA dice que el problema viene de arriba?',
          '¿El número sirve o me pasan de ventanilla?'),
          voice('Pido el parte de distribución a EDETA y lo cruzo con el de transporte. Ahí empieza a correr el expediente.',
            'Le exigimos a EDETA el parte por escrito. Si lo manda tarde, queda por escrito que llegó tarde. Ahí empieza a correr el expediente.',
            'Sirve, cómo no. Con ese número usted pide turno para averiguar qué pasó con el número anterior. Ahí empieza a correr el expediente.')),
        line(voice('¿El expediente incluye un horario de reposición?', 'Corre el expediente. ¿Quién le da una hora al vecino?',
          '¿Y el ventilador cuándo empieza a correr?'),
          pledged || (active
            ? 'Todavía no hay hora comprometida por radio. Si quiere, le doy la hora de entrada del reclamo.'
            : 'Ahora hay luz en los sectores. Para el próximo corte no tengo un plazo que pueda firmar.')),
        line(voice('Si sube la factura, ¿se revisa también la calidad?', 'La boleta sí tiene vencimiento. ¿Qué vence para la empresa?',
          'Si sube la factura, ¿me descuentan las velas?'),
          voice('Voy a pedir que el informe incluya la duración de los cortes. Sobre descuentos no le puedo adelantar nada.',
            'Me pide un plazo para controlar los plazos. Déjeme buscar en qué estado está ese pedido.',
            'Las velas no tienen casillero en mi formulario. Anótemelas abajo, donde dice observaciones.')),
      ],
    },
    {
      id: 'provincia', role: 'Gobernador',
      headline: voice('La Provincia promete obras y deja pendiente el calendario',
        'El verano llega todos los años. ¿Y las obras del Gobierno?',
        '¡Otra mesa para el verano! Le preguntamos cuántos megavatios da'),
      lead: `El termómetro marca ${temp}. ${balance} Le preguntamos qué parte le toca a la Provincia.`,
      dialogue: [
        line(voice('¿Qué faltó prever para este verano?', 'Cada verano se repiten los cortes en la siesta. ¿Qué los sorprendió esta vez?',
          '¿Quién le avisó que en Tucumán hace calor en verano?'),
          'El verano lo teníamos agendado. Lo difícil es que a todo el mundo se le ocurre prender el aire a la misma hora.'),
        line(voice('¿Cómo se reparten el trabajo Nación y Provincia?', '¿La próxima medida es pedirles a los vecinos que duerman por turno?',
          '¿Y quién se pone de acuerdo primero, los aires o los funcionarios?'),
          'Armamos una mesa con Nación y Provincia. Queremos sentar también a transporte y a distribución.'),
        line(voice('¿Cuánto aporta esa mesa a la red de hoy?', '¿Cuántos megavatios entrega una mesa de funcionarios?',
          '¿Y si enchufamos la mesa? ¿Cuánto rinde?'),
          `Hoy, ninguno. ${balance} Ahora bien, vamos a anunciar un plan de obras para reforzar la red.`),
        line(voice('¿Qué día empieza la primera obra?', '¿Cuándo vemos una pala en la calle en vez de otra foto del anuncio?',
          '¿Llega antes la obra o el próximo mango del árbol?'),
          voice('La primera fecha que puedo confirmar es la de presentación. Esa se la pasa mi equipo apenas la tengamos.',
            'Le voy a pedir al equipo que publique el cronograma. Para eso, primero, tenemos que acordar el cronograma.',
            'Me la pone difícil. El mango acá se adelanta mucho. La fecha de obra se la debo.')),
      ],
    },
    {
      id: 'municipio', role: 'Intendenta',
      headline: voice('Las cuadrillas, los cruces y la presión del agua',
        '¿Hasta dónde llega la respuesta del municipio?',
        match ? '¡El clásico de la calle! La intendenta, entre el tránsito y las canillas' : '¿Me manda un agente o un balde? La intendenta responde'),
      lead: `${street} ${reserve} La charla arrancó en la esquina y terminó en la canilla.`,
      dialogue: [
        line(voice('¿Qué tarea tiene el municipio durante un corte?',
          'Cuando se apaga el semáforo, ¿quién da la cara en la esquina?',
          match ? '¿Quién ordena la salida de la cancha si se apaga la esquina?' : 'Si se apaga el cruce, ¿quién se planta en la Mate de Luna?'),
          'A mí me toca ordenar la calle. Si mando un agente a cada bocacalle, me quedo sin gente en la siguiente.'),
        line(voice('¿Qué demora suman los cruces a un viaje nuevo?',
          'Entonces dígame cuánto tiempo pierde hoy una cuadrilla por los cruces.',
          '¿Cuántos minutos le come el tránsito a la camioneta?'),
          traffic),
        line(voice('¿Y la situación de las reservas de agua?',
          'Al que vive arriba y mira el tanque, ¿qué le contesta la gestión?',
          '¿Hoy se llena el tanque o saco el balde?'),
          reserve + ' Es el dato de toda la ciudad. Desde acá no le puedo medir la presión del tercer piso.'),
        line(voice('¿Quién confirma entonces si llega agua a esa casa?',
          'Ya hablamos de la ciudad. ¿Quién se ocupa de esa cuadra?',
          '¿Subo el balde por la escalera mientras se llaman entre ustedes?'),
          voice('Voy a pedir al equipo de agua que cruce los avisos del barrio con el estado de las bombas.',
            'Me anoto la cuadra y llamo yo. Si le paso otro interno, después la que recibe el reclamo soy yo.',
            'Páseme la esquina. Deje el balde quieto un minuto que voy a hacer una llamada.')),
      ],
    },
    {
      id: 'oposicion', role: 'Legislador opositor',
      headline: voice('La oposición pide publicar las esperas por sector',
        'Le exige plazos al Gobierno. ¿Cuándo presenta su proyecto?',
        '¡Le pedimos una fecha al que pide fechas!'),
      lead: `${wait} ${teams} El legislador quiere llevar las cuentas al recinto.`,
      dialogue: [
        line(voice('¿Qué dato quiere discutir en la Legislatura?', '¿Qué número le va a pedir al Gobierno que explique?',
          match ? 'Señor legislador, ¿cómo va el partido de los cortes?' : '¿A qué barrio le tocó la peor parte?'),
          lost ? `${wait} Cuando me traigan el promedio de toda la ciudad, voy a preguntar por ese sector.`
            : 'Por ahora ninguno acumuló espera. Justamente hoy podemos pedir que publiquen el registro desde cero.'),
        line(voice('¿Cómo contaría el suministro parcial?', 'Si a un barrio le dan la mitad, ¿lo cuenta como reconectado?',
          '¿Media luz vale como gol entero?'),
          'Dos minutos al 50 % suman uno de corte equivalente. Si vamos a discutir números, llevemos la cuenta completa.'),
        line(voice('¿Qué propone además de revisar ese cálculo?',
          '¿Su bloque tiene algo más que un pedido de informes?',
          'Si la boleta sube, ¿su proyecto baja de la estantería?'),
          'Quiero que cada obra tenga un cartel con el monto, el barrio y el día de entrega. Y que el cartel quede hasta que terminen.'),
        line(voice('¿Qué fecha le pondría a la presentación del proyecto?',
          'Muy bien. ¿Qué día va a presentar usted ese proyecto?',
          '¡Póngale fecha al cartel, legislador! ¿Cuándo lo presenta?'),
          voice('Estoy buscando las firmas. La fecha se la confirmo cuando cierre el texto con el bloque.',
            'Iba a decirle la semana que viene. Tiene razón, voy a tener que empezar por ponerle fecha al mío.',
            'Qué puntería la suya. Me acaba de hacer la pregunta que yo le tenía preparada al gobernador.')),
      ],
    },
  ]
}
