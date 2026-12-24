import type {Call} from './inbox'

/** Titulares propios del diario ficticio tucumano. El cuerpo viene del parte
 * efectivamente recibido. La llamada conserva su texto y su costo originales. */
const editor:Record<string,Record<string,string>>={
  'guardia-diciembre':{
    'siesta.galerias':'Las galerías del Centro bajan el consumo en plena siesta',
    'siesta.combustible':'Entran los grupos móviles y la guardia pierde parte de su reserva',
    'comunicado.barrios':'Los barrios con más reclamos reciben un cupo de energía',
    'comunicado.ahorro':'Los locales del Centro apagan carteles y vidrieras',
    'tormenta.tanques':'El último camión tomó el camino de los tanques',
    'tormenta.guardia':'Llegaron combustible y un generador para el hospital',
    'madrugada.clubes':'Agua y ventiladores en los clubes del barrio',
    'madrugada.camion':'El hospital y la planta recuperan parte de sus reservas',
  },
  navidad:{
    'frio.camara':'Una galería guarda las fuentes de la cena de Nochebuena',
    'frio.retiro':'Con el repasador en la mano, los vecinos adelantan la cena',
    'combustible.hospital':'El camión de combustible se queda en el Norte',
    'combustible.moviles':'Los barrios reciben combustible de la reserva sanitaria',
    'plaza.salones':'Los clubes abren sus salones para el brindis',
    'plaza.reserva':'La ciudad reserva los generadores y brinda en la vereda',
  },
  cerro:{
    'parte.suspender':'Los puesteros levantan la feria antes de tiempo',
    'parte.resguardo':'Los feriantes se refugian en los clubes',
    'refugio.escuela':'Una escuela recibe a familias del pie del cerro',
    'refugio.guardia':'El combustible va al hospital y la escuela recibe linternas',
    'cisternas.barrio':'Con bidones en la Mate de Luna, así se organiza el reparto',
    'cisternas.planta':'La planta de agua recibe el cargamento de las cisternas',
  },
  clasico:{
    'previa.publico':'Refuerzan la atención a los hinchas en la previa',
    'previa.pantallas':'Los generadores ponen en marcha las pantallas del clásico',
    'descanso.tandas':'A la fila del sánguche también le dan tiempo de descuento',
    'descanso.patio':'Dos patios para esperar el segundo tiempo a la sombra',
    'salida.colectivos':'Colectivos de refuerzo a la salida del clásico',
    'salida.puestos':'Puestos de agua para las familias que vuelven de la cancha',
  },
  madrugada:{
    'silencio.corregir':'La radio rectifica el parte y reabre la línea de reclamos',
    'silencio.esperar':'Los vecinos siguen esperando una aclaración de la central',
    'relevo.turno':'El relevo llegó a la guardia y descansan los del turno noche',
    'relevo.tanque':'El personal del hospital llega en remises para ahorrar combustible',
    'cisterna.agua':'Los encargados reparten agua piso por piso',
    'cisterna.hielo':'Los kioscos tendrán que esperar el primer reparto de hielo',
  },
  blackout:{
    'prioridad.pozos':'Las bombas reciben apoyo para volver a llenar los tanques',
    'prioridad.sala':'El hospital recibe la primera entrega de combustible',
    'promesa.cuadra':'Una cuadra por vez, la radio verifica qué barrios tienen luz',
    'promesa.prioridad':'La central posterga el parte para reforzar la guardia y las bombas',
    'prestamo.todos':'La galería presta todos los generadores a la ciudad',
    'prestamo.vecinos':'Una galería se convierte en punto de carga de celulares',
    'amanecer.servicios':'La planta y el hospital reciben reservas para el relevo',
    'amanecer.clubes':'Los clubes se hacen cargo del reparto de equipos',
  },
}

export function pressTitle(city:string,story:string,call:Call) {
  const heading=city==='tucuman'?editor[story]?.[call.id+'.'+call.chosen]:undefined
  return heading||call.answer
}

// Las tres redacciones reciben el mismo parte. Solo cambia el titular.
type Angles = [vereda: string, arde: string]
const angles: Record<string, Record<string, Angles>> = {
  'guardia-diciembre': {
    'siesta.galerias': [
      'Las galerías ya hicieron su parte. ¿Qué aporta la Provincia?',
      '¡Qué siesta! El Centro ahorra y las sillas ganan la vereda',
    ],
    'siesta.combustible': [
      'La central usa la reserva del hospital. ¿Quién la repone?',
      '¡Ojo al Norte! Arrancan los grupos y baja la reserva de la guardia',
    ],
    'comunicado.barrios': [
      '¿Cuánto hay que reclamar para entrar en el cupo de la central?',
      '¡Tanto insistir sirvió! Hay cupo para los barrios con más reclamos',
    ],
    'comunicado.ahorro': [
      'El ahorro que pide la central también alcanza a la refrigeración',
      '¡Hasta el frío entra en el recorte! Se apagan carteles en el Centro',
    ],
    'tormenta.tanques': [
      'El último camión reforzó los tanques. ¿Qué plan queda para la guardia?',
      '¡Llegó el último camión! Un respiro para los tanques del barrio',
    ],
    'tormenta.guardia': [
      'Generador para la guardia. ¿Cómo va a sostener la central el bombeo?',
      '¡Ya está en marcha! El generador del hospital llegó con combustible',
    ],
    'madrugada.clubes': [
      'Los clubes abren de madrugada. ¿Qué respaldo les da la Provincia?',
      '¿Buscás un poco de fresco? ¡La radio pasa las direcciones de los clubes!',
    ],
    'madrugada.camion': [
      'La gestión repuso solo parte de las reservas de agua y salud',
      '¡Un respiro de madrugada para las bombas y la guardia!',
    ],
  },
  navidad: {
    'frio.camara': [
      'Marta organiza la cámara de frío. ¿Qué apoyo recibe de la Provincia?',
      '¡Marta lleva la cuenta hasta de las fuentes de Nochebuena!',
    ],
    'frio.retiro': [
      'La central gana margen y los vecinos hacen fila para retirar la cena',
      '¡Agarrá el repasador! Se armó la cola de las fuentes en la vereda',
    ],
    'combustible.hospital': [
      'La guardia conserva el combustible. ¿Qué les ofrecen a los barrios?',
      '¡Papá Noel viene en camioneta! El combustible se queda en el Norte',
    ],
    'combustible.moviles': [
      'El refuerzo barrial sale de la reserva sanitaria del Norte',
      '¡Rumbo a los barrios! Mirá de dónde sale el combustible de los grupos',
    ],
    'plaza.salones': [
      'El municipio elige el brindis en los clubes y la red pierde respaldo',
      '¡Llevá el vaso! Los clubes abrieron para brindar en Nochebuena',
    ],
    'plaza.reserva': [
      'La central se guarda los equipos y las familias brindan en la calle',
      '¡Corré la reposera! El brindis se muda a la vereda',
    ],
  },
  cerro: {
    'parte.suspender': [
      'La feria levantó. ¿Quién responde por lo que quedó sin vender?',
      '¡Se levantó la feria! A varios les quedó mercadería para todo el finde',
    ],
    'parte.resguardo': [
      'Ante los partes cruzados, los clubes dan techo a los feriantes',
      '¡Adentro con todo! Los puesteros encontraron techo en los clubes',
    ],
    'refugio.escuela': [
      'La escuela pone las mantas y los vecinos organizan la vuelta a casa',
      '¡El barrio se mueve! Hay mantas y una lista para volver a casa',
    ],
    'refugio.guardia': [
      'El hospital recibe el equipo y a la escuela le tocan linternas',
      '¡A linterna en la escuela! El generador fue a la guardia',
    ],
    'cisternas.barrio': [
      'Postas en la Mate de Luna. ¿Quién lleva agua a los que no pueden ir?',
      '¡Buscá el bidón! Ya hay postas de agua en la Mate de Luna',
    ],
    'cisternas.planta': [
      'Toda la carga fue a la planta. ¿Cuándo llega el agua a las casas?',
      '¡Todo al tanque! La planta recibió la carga entera de las cisternas',
    ],
  },
  clasico: {
    'previa.publico': [
      'Abrieron puestos en las dos puntas. ¿Alcanza la sombra para la gente?',
      '¡La sombra le gana a la tribuna en la previa del clásico!',
    ],
    'previa.pantallas': [
      'El generador va a las pantallas y los puestos se arreglan como pueden',
      '¡Hay imagen para el clásico! El grupo grande juega para las pantallas',
    ],
    'descanso.tandas': [
      'La central gana margen y el que espera es el último de la fila',
      '¡Hasta la fila del sánguche pide siete de descuento!',
    ],
    'descanso.patio': [
      'Los patios ya tienen gente. ¿Previó la central el salto del consumo?',
      '¡Cambio en el entretiempo! Entran los patios y sube la carga',
    ],
    'salida.colectivos': [
      'Hay refuerzos en las avenidas. ¿Hasta qué barrios llegan?',
      '¡Salí con la camiseta puesta! Hay bondis de refuerzo por las dos avenidas',
    ],
    'salida.puestos': [
      'Hay agua y luz para esperar. ¿Qué pasa con la vuelta a los barrios?',
      '¡Tiempo de hidratación! Esta vez les toca a las hinchadas',
    ],
  },
  madrugada: {
    'silencio.corregir': [
      'Corrigen el parte y son los vecinos quienes ordenan los reclamos',
      '¿Todo normal? ¡La radio tuvo que aclarar que siguen los reclamos!',
    ],
    'silencio.esperar': [
      'La central reserva los móviles y deja a los oyentes sin aclaración',
      '¡Qué madrugada! Hay móviles para verificar y la aclaración se hace esperar',
    ],
    'relevo.turno': [
      'Llegó el relevo a costa de la reserva. ¿Qué transporte prevé la gestión?',
      '¡Por fin a descansar! Ya llegó el relevo de enfermería',
    ],
    'relevo.tanque': [
      'Tanque lleno en la guardia y el personal consigue sus propios remises',
      '¡Dos remises para el relevo y el tanque de la guardia hasta el tope!',
    ],
    'cisterna.agua': [
      'Donde falta presión, los encargados suben bidones piso por piso',
      '¡El agua sube a brazo! Los encargados reparten bidones por piso',
    ],
    'cisterna.hielo': [
      'La central gana potencia y los kioscos reciben el hielo más tarde',
      '¡Justo con este calor! Se demora el hielo en los kioscos',
    ],
  },
  blackout: {
    'prioridad.pozos': [
      'El móvil sostiene las bombas. ¿Qué respaldo queda para el hospital?',
      '¡Arriba el agua! Con el apoyo móvil ya se empieza a llenar el tanque',
    ],
    'prioridad.sala': [
      'El combustible llegó al hospital. ¿Cómo va a sostener la central el agua?',
      '¡Llegó el combustible a la guardia y quedaron bidones para el apoyo!',
    ],
    'promesa.cuadra': [
      'La central informa por barrio. ¿Cuándo podrá dar plazos concretos?',
      '¡Buscá tu barrio! La radio abre la línea sin dar una hora para todos',
    ],
    'promesa.prioridad': [
      'La central refuerza los servicios y posterga la explicación pública',
      '¡El parte se hace esperar! El apoyo sigue en la guardia y las bombas',
    ],
    'prestamo.todos': [
      'Una galería presta todos sus equipos. ¿Qué reserva tiene la Provincia?',
      '¡Prestaron todos los grupos! Mirá dónde guardó Marta las llaves',
    ],
    'prestamo.vecinos': [
      'Una galería recibe reclamos y presta enchufes. ¿Dónde está la gestión?',
      '¿Te queda poca batería? ¡Ya hay cola para cargar en la galería!',
    ],
    'amanecer.servicios': [
      'El relevo recibe reservas. ¿Quién lleva los equipos a los barrios?',
      '¡Con agua y combustible! Así llegan la planta y la guardia al relevo',
    ],
    'amanecer.clubes': [
      'Los clubes se hacen cargo del reparto. ¿Qué pone el Gobierno provincial?',
      '¡Volvió a sonar el teléfono del almacén! Los clubes reparten equipos',
    ],
  },
}

export function callHeadline(outlet:'hora'|'vereda'|'arde',city:string,story:string,call:Call):string {
  if (outlet === 'hora') return pressTitle(city,story,call)
  const pair = city === 'tucuman' ? angles[story]?.[call.id+'.'+call.chosen] : undefined
  return pair?.[outlet === 'vereda' ? 0 : 1] ?? call.answer
}
