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
