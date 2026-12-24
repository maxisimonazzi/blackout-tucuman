import type {City,Game,Metrics} from '../core'
import {count} from '../ui'
import type {Outlet} from './newsroom'

/** Crónica de ficción. La columna no determina responsabilidades técnicas. */
export function column(city:City,g:Pick<Game,'zones'|'pledge'|'water'|'storyId'>,m:Metrics,paper:Outlet){
  const [first]=[...city.zones].sort((a,b)=>g.zones[b.id].outage-g.zones[a.id].outage)
  const longest=g.zones[first.id].outage
  const waiting=longest?'La mayor espera acumulada figura en '+first.name+' con '+longest.toLocaleString('es-AR')+' minutos equivalentes de corte.':m.offline?'El corte acaba de empezar.':'La guardia todavía no acumula minutos de corte.'
  const status=m.offline?'A las '+m.time+', la central cuenta '+count(m.offline)+' usuarios sin luz.':'A las '+m.time+', el tablero marca servicio pleno en todos los sectores.'
  const water=Math.floor(g.water)
  const witnessed=g.pledge?.status==='missed'?'La central tampoco cumplió el horario que dio por radio.':g.pledge?.status==='kept'?'Esta vez la central cumplió el compromiso que asumió en FM.':''
  if(paper==='hora')return {
    title:'Quién responde por el servicio y qué pasa con la boleta',
    paragraphs:[
      status+' '+waiting,
      'En la mesa de emergencia, la distribuidora pidió revisar el transporte. Los transportistas reclamaron el registro de demanda. La Provincia espera el informe del ente antes de anunciar medidas. '+witnessed,
      'En la planta de agua queda un '+water+' % de reserva. Aunque vuelva la electricidad, recuperar el nivel de los tanques lleva tiempo.',
      'En los barrios repiten dos preguntas. Cuánto de la suba que ven en la boleta se explica por el consumo y cuándo se van a ver las obras anunciadas el verano pasado.',
    ]
  }
  if(paper==='vereda')return {
    title:'Otra vez el verano los agarró en diciembre',
    paragraphs:[
      status+' '+waiting+' '+witnessed,
      'Arrancamos por la Provincia. Nos mandaron al ente. En el ente pidieron el parte de la distribuidora. En la distribuidora dijeron que había que llamar a transporte. Nos atendieron en todos lados. Seguimos sin fecha para las obras.',
      g.storyId==='clasico'?'En la popular le dicen tocar para el costado. En la conferencia de prensa le dicen coordinar con Nación.':'El vecino que hace la cola con dos bidones ya conoce el recorrido. La reserva de agua figura al '+water+' %.',
      'En cambio la boleta trae el vencimiento hasta con código de barras. Si la tarifa se revisa, ¿por qué cuesta tanto publicar un calendario de obras que cualquiera pueda controlar?',
    ]
  }
  return {
    title:'¡La única que no se corta es la boleta!',
    paragraphs:[
      'Una vecina de la Mate de Luna encontró dos facturas en el cajón de los repasadores. La nueva vino más cara. El imán de la heladera ya sostiene también los papelitos con los números de reclamo.',
      'Hicimos la ronda. Uno pide un informe, el otro pide una reunión y el de la reunión dice que falta el informe. ¡Ni para echarse la culpa se ponen de acuerdo!',
      status+' '+witnessed,
      m.offline?'En la cola del hielo ya organizaron un prode. Hay que acertar a qué hora vuelve la luz y a quién van a culpar primero.':'Por las dudas, la reposera queda al lado de la puerta. Cualquier tucumano sabe que guardarla antes de tiempo es tentar a la suerte.',
    ]
  }
}
