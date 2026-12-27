import type { Story } from '../../core/types'
import { call, fault, neighbor, radio, reply } from './voces'

/** Se incorpora después del sorteo para preservar las semillas viejas. */
export function mobileTeam(story:Story,seed:number):Story {
  const mobile={call:'movil',minutes:12,later:262,mw:30}
  const request=seed%3
  const calls=['Lili tiene la guardia llena.','En el Oeste ya están juntando agua en baldes.','Los vecinos piden respaldo para la madrugada.']
  const trust=(i:number)=>i===request?9:4
  return {...story,mobile,events:[...story.events.filter(e=>e.at===0),{
    at:0,type:'decision',decision:{
      id:mobile.call,from:'Defensa Civil',title:'Doce minutos a oscuras',
      text:'Estamos en la Mate de Luna con un solo grupo. '+calls[request]+' Podemos sostener un servicio sin prender el barrio o guardarlo para después. ¿Para dónde salimos?',
      options:[
        {id:'hospital',label:'Al hospital del Norte',detail:'Conservás el combustible hasta las 20:12 · +'+trust(0)+' de confianza',
          trust:trust(0),result:'Lili confirmó que arrancó el grupo. El hospital conserva su combustible. A las 20:12 te toca reconectar el Norte.'},
        {id:'water',label:'A las bombas del Oeste',detail:'Conservás el agua hasta las 20:12 · +'+trust(1)+' de confianza',
          trust:trust(1),result:'Las bombas están andando. A las 20:12 se retira el móvil. Acordate de reconectar el Oeste.'},
        {id:'later',label:'Guardarlo para la madrugada',detail:'+30 MW en la red de 00:22 a 00:34 · +'+trust(2)+' de confianza',trust:trust(2),
          result:'El móvil queda en la base. A las 00:22 lo conectamos por doce minutos. Mientras tanto, cuidá los dos servicios.'},
      ],
    },
  },...story.events.filter(e=>e.at!==0)]}
}

export const blackout: Story = {
  id: 'blackout', title: 'BLACKOUT · La caída de El Bracho', date: '14 de febrero',
  intro: 'Falló el enlace de El Bracho. Las dos ciudades están a oscuras. Recuperá los siete sectores por etapas y sostené la red hasta las 06:00.',
  start: 20 * 60, duration: 600,
  stationLimit: { bus: 'C', from: 198, until: 256, fraction: .58, cause: 'Cuarzo sigue con un equipo de respaldo.' },
  supply: [[0, 0], [12, 149], [63, 290], [111, 390], [167, 490], [217, 526], [262, 295], [324, 341], [392, 402], [452, 447], [504, 530]],
  temperature: [[0, 39], [83, 37], [232, 35], [296, 30], [406, 28], [600, 26]],
  weather: [[0, 'cloud'], [150, 'clear'], [213, 'cloud'], [255, 'storm'], [318, 'rain'], [393, 'cloud'], [515, 'clear']],
  events: [
    radio(0, 'vero', 'Se cayó el enlace de El Bracho. Afuera se sigue generando, pero acá todavía no llega. A las 20:12 entra el primer cupo. Prepará el Norte y el Oeste.', 'alert'),
    radio(5, 'lili', 'Soy Lili. El grupo de la guardia arrancó. Ya repartimos las linternas y tengo el cuaderno de direcciones de enero.', 'radio', 'norte'),
    radio(12, 'region', 'Volvió el enlace. Ya podés pedir la reserva hidráulica en Origen de la energía. Probá devolver por mitades el hospital y las bombas.', 'success'),
    neighbor(24, 'beto', 'Hoy mi vieja armó una lista en el almacén. Anotamos en qué cuadra vuelve y en cuál hay que insistir.'),
    call(35, 'prioridad', 'defensa', 'Una sola reserva móvil',
      'Tenemos un equipo móvil en el cruce de la Mate de Luna. Podemos sostener las bombas por un rato o cargar el tanque de la guardia mientras reconstruís la red.',
      reply('pozos', 'Respaldar las bombas', 'La planta empezó a llenar el tanque. Calculá el margen antes de pedirle más al Oeste.', { water: 29, supply: [24, 73] }),
      reply('sala', 'Reforzar el hospital', 'Lili recibió el combustible. Quedaron dos bidones para las camionetas de apoyo.', { hospital: 38, trust: 7 })),
    radio(63, 'region', 'Segundo cupo. Dejá que se disipe el pico de los equipos antes de sumar otro sector.', 'success'),
    fault(82, 'este', 24, 'Se detectó una falla local junto al parque. El Este necesita una revisión antes de la puesta en servicio.'),
    neighbor(98, 'rocio', 'Prendimos una radio a pilas y desde el patio pasamos los avisos a los vecinos de enfrente. Digan las cosas despacio que mi hermano escribe.'),
    radio(111, 'region', 'Se amplió el aporte disponible. Revisá los minutos sin servicio para decidir quién sigue.', 'success'),
    neighbor(133, 'marta', 'En la galería hay un pizarrón. Anotamos cada calle por separado. Esta vez las fuentes y las tapas se quedan en la misma casa.'),
    call(164, 'promesa', 'muni', 'Una hora para todos',
      'La prensa pide que dé una hora para el regreso de la luz en toda la ciudad. Podemos publicar un parte por zona o dejar a la gente de logística trabajando en los servicios. ¿Qué hacemos?',
      reply('cuadra', 'Dar un parte por zona', 'La radio abre la línea barrio por barrio. Se publican cortes verificados y avisos sin prometer una hora única.', { trust: 18, supply: [-13, 47] }),
      reply('prioridad', 'Concentrar el apoyo', 'Los equipos se quedan con la guardia y las bombas. El próximo informe público va a tardar.', { water: 23, hospital: 23, trust: -3 })),
    radio(167, 'region', 'Hay otro bloque de potencia. Los sectores con reparación terminada siguen esperando tu orden.', 'success'),
    fault(188, 'marcos', 25, 'Una revisión en Yerba Buena Este encontró un tramo averiado. Hay que mandar una cuadrilla.'),
    radio(211, 'cielo', 'Hay una celda sobre San Javier. Aunque se vea la ciudad despejada, puede cambiar el viento después de medianoche.'),
    radio(217, 'region', 'Se amplió el cupo. Conviene llegar al cambio de día con reservas de agua y combustible.', 'success'),
    neighbor(240, 'beto', 'Ya es mañana. En el almacén nos turnamos para atender el teléfono. Mi vieja escribió el número de la guardia atrás de cada boleta.'),
    fault(253, 'yerba', 38, 'La lluvia bloqueó un acceso hacia El Corte. El sector del pie del cerro quedó fuera de servicio.'),
    radio(262, 'region', 'Otra restricción en El Bracho. Cayó el aporte en plena tormenta. Protegé lo que ya recuperaste y revisá el margen.', 'alert'),
    call(265, 'prestamo', 'comercio', 'Marta juntó las llaves',
      'La gente de la galería ofrece sus generadores. Pueden bajar las persianas y prestar todos o dejar uno para que el barrio venga a cargar teléfonos y buscar agua.',
      reply('todos', 'Pedir todos los equipos', 'Marta guardó el manojo de llaves en un frasco y dejó un papelito con la hora de devolución.', { supply: [65, 95], trust: -5 }),
      reply('vecinos', 'Dejar uno en la galería', 'Se formó una fila junto a los enchufes. La galería recibe reportes de las cuadras y comparte el resto de los equipos.', { supply: [27, 75], trust: 12 })),
    fault(277, 'oeste', 32, 'Se perdió el servicio local del Oeste. Las bombas dependen de la reserva hasta que llegue una cuadrilla.'),
    fault(297, 'norte', 28, 'El Norte tiene una avería. La guardia espera la confirmación de los operarios.'),
    radio(313, 'lili', 'Acá tengo dos columnas en el cuaderno. En una, los lugares donde volvió. En la otra, los que todavía esperan. La segunda la leo en voz alta.', 'radio', 'norte'),
    radio(324, 'region', 'Se estabilizó el primer refuerzo de la madrugada. Seguí por tandas.', 'success'),
    neighbor(358, 'rocio', 'El de enfrente anotó los mensajes en el reverso de un almanaque. Al fin encontramos para qué servía febrero.'),
    radio(392, 'region', 'Mejoró el aporte y bajó la temperatura. Fijate si queda alguna zona lista para volver.', 'success'),
    call(402, 'amanecer', 'vero', 'El último viaje de la noche',
      'La camioneta puede acercar combustible y agua a los dos servicios o llevar a los centros vecinales los cargadores y ventiladores que juntaron los clubes.',
      reply('servicios', 'Completar las reservas', 'El hospital y la planta recibieron su parte. Ya pueden entregar la guardia con más respaldo.', { hospital: 25, water: 25 }),
      reply('clubes', 'Devolver el favor', 'Los clubes se hicieron cargo de repartir los equipos. Volvió a sonar el teléfono de la mesa del almacén.', { supply: [-18, 52], trust: 21 })),
    neighbor(442, 'guille', 'En la puerta del parque están todos escuchando la misma radio. Cuando nombraron las calles que recuperaron la luz, aplaudió la fila entera.', 'full'),
    neighbor(442, 'guille', 'En la puerta del parque hay dos filas. Una para cargar el celular y otra para contarle a la radio en qué cuadra hay luz y en cuál falta.', 'limited'),
    neighbor(442, 'guille', 'Seguimos sin luz junto al parque. La gente se reunió alrededor de mi bici para escuchar la radio. Me quedan pilas para una hora más.', 'off'),
    radio(452, 'region', 'El aporte volvió a subir. Conservá una cuadrilla libre si terminaste con las averías grandes.', 'success'),
    radio(504, 'vero', 'Es el último cupo del verano. Terminemos de encender las dos ciudades. Si una cuadra sigue esperando aunque el tablero esté en verde, hay que ir igual.', 'success'),
    neighbor(532, 'marta', 'En el pizarrón ya anotamos a quién le toca pasar a buscar cada cosa. El lunes lo volvemos a usar para los precios.'),
    neighbor(549, 'rocio', 'Se despejó. Desde casa veo de nuevo el Cristo. Y en el techo del vecino quedó la remera que perdí en enero.'),
    radio(571, 'lili', 'Acaba de llegar mi relevo. Me llevo una copia del cuaderno para llamar a los que quedaron anotados. Gracias por atender.', 'radio', 'norte'),
    neighbor(583, 'beto', 'Mi vieja me pide que le pregunte algo al de la guardia. En tu casa, ¿a vos ya te volvió?'),
    radio(596, 'vero', 'Acá Vero. Dejá el informe sobre la mesa y andá a desayunar. Esta vez el café lo hice yo.'),
  ],
  endings: {
    excellent: 'Tras el apagón total, la ciudad volvió a encenderse antes del relevo',
    good: 'El valle recupera sus luces por etapas tras una larga noche',
    poor: 'La primera luz del día encontró cuadras a la espera de servicio',
    bad: 'El apagón marcó el amanecer de las dos ciudades',
  },
}
