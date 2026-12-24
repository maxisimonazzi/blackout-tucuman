import type {Game, Metrics, Weather, Mode} from '../core'

type Phase='day'|'dusk'|'night'
type Match='pre'|'playing'|'break'|'exit'
export type Place='home'|'hill'|'cafe'|'pitch'|'screen'|'clinic'|'crossing'|'park'|'shop'

const stops:Record<string,[Place,string,string]>={
  sur:['home','Tu casa','El pasaje del Sur'],
  yerba:['hill','San Javier','Al pie del cerro'],
  marcos:['cafe','Marcos Paz','El café de la plaza'],
  oeste:['shop','Mate de Luna','La sanguchería'],
  norte:['clinic','La guardia','La entrada del hospital'],
  centro:['crossing','El centro','El cruce de la plaza'],
  este:['park','Parque 9 de Julio','La vuelta al lago'],
}

export const hasStreets=(city:string)=>city==='tucuman'

export interface StreetState {
  id:string
  place:Place
  title:string
  short:string
  phase:Phase
  mode:Mode
  fault:boolean
  weather:Weather
  rain:boolean
  storm:boolean
  special:'normal'|'holiday'|'match'
  match:Match
  signals:boolean
  protest:boolean
  signalLost:boolean
  corridor:boolean
  backed:boolean
  restored:boolean
  crew:boolean
  stage:string
}

/** La noche cambia con el reloj de la guardia, incluso al cruzar medianoche. */
export function timeOfDay(start:number, minute:number):Phase{
  const t=(start+minute)%1440
  return t<375||t>=1245?'night':t<455||t>=1100?'dusk':'day'
}
export function matchAt(t:number):Match {
  if(t<120)return 'pre'
  if(t>=230)return 'exit'
  if(t>=165&&t<180)return 'break'
  return 'playing'
}
function recentReturn(g:Game,id:string) {
  for(let i=g.messages.length-1;i>=0;i--){
    const msg=g.messages[i]
    if(g.minute-msg.minute>10)break
    if(msg.zone===id&&msg.mode)return msg.mode==='full'
  }
  return false
}
export function scene(g:Game, m:Metrics, start:number, id:string):StreetState {
  const match=matchAt(g.minute)
  const local=hasStreets(g.cityId)
  const special=local&&g.storyId==='clasico'?'match':local&&g.storyId==='navidad'?'holiday':'normal'
  const [place,short,title]:[Place,string,string]=
    special==='match'&&id==='norte'?['pitch','El Monumental','El Monumental José Fierro']:
    special==='match'&&id==='oeste'?['screen','Ciudadela','La pantalla de La Ciudadela']:
    local&&stops[id]?stops[id]:['crossing','La calle','La esquina del barrio']
  const {weather}=m
  const state=g.zones[id]
  const mode=state.fault?'off':state.mode
  const trouble=g.crisis?.zones[id]
  // Una batería alimenta los cruces hasta que se agota. Un corredor libera el viaje.
  const signals=trouble?.signals??false
  const corridor=g.crisis?.corridor?.zone===id
  const crew=m.zones[id]?.crew
  const fault=!!state.fault
  return {
    id,place,short,title,phase:timeOfDay(start,g.minute),mode,fault,weather,
    rain:weather==='rain'||weather==='storm',storm:weather==='storm',special,match,
    signals,protest:trouble?.protest??false,signalLost:trouble?.signalLost??false,corridor,
    backed:g.hospital>0,
    restored:mode==='full'&&recentReturn(g,id),
    crew:!!crew&&g.minute>=crew.arrive,
    stage:fault?(crew?'En reparación':'Avería'):mode==='full'?'Con luz':mode==='limited'?'Luz al 50 %':'Sin luz',
  }
}

/** Una línea de color local para la imagen actual. No anticipa hechos del guion. */
export function storyLine(s:StreetState) {
  if(s.protest)return s.corridor?'En la esquina, los vecinos dejaron paso para la cuadrilla.':'Con los carteles en alto, los vecinos piden una respuesta en la esquina.'
  if(s.crew&&s.fault)return 'Se ve la baliza de la cuadrilla entre las casas. Ya están trabajando en la falla.'
  const pick=(before:string,half:string,dark:string,back:string)=>
    s.mode==='off'?dark:s.mode==='limited'?half:s.restored?back:before
  switch(s.place) {
    case 'home':
      if(s.special==='match')return pick(
        s.match==='pre'?'El tele ya está en el canal del partido. Nadie quiere perderse el arranque.':s.match==='exit'?'En la galería siguen discutiendo el empate.':'En casa se ve el clásico. Afuera se escucha hasta al relator.',
        'Hay luz de un solo lado del pasaje. Se arriman los vecinos a mirar juntos.',
        'En la vereda, todos pegados a la radio a pilas. El tele del comedor quedó negro.',
        'Volvió la tele. Desde la vereda preguntan si se perdieron un gol.')
      if(s.special==='holiday')return pick(
        'La mesa ya está afuera. Mamá puso la botella en el freezer y pidió que le avisen.',
        'Media cuadra sin luz y la mesa cada vez más larga. Siguen llegando sillas.',
        'Se apagaron las guirnaldas. La familia se acomodó alrededor de una luz a pilas.',
        'Prendieron las guirnaldas. Mamá se acordó de la botella en el freezer.')
      return pick(
        s.rain?'La lluvia golpea el toldo de casa. Hoy se toma el mate bajo la galería.':'Mamá ceba un mate en la galería. El ventilador gira, pero del calor ni noticias.',
        'Enfrente se apagaron las luces. Ya asoma la primera reposera en la vereda.',
        'Sacaron las reposeras y la radio a la vereda. El gato se quedó con la única silla libre.',
        'Primero arrancó el ventilador. Después, el grito de «¡Volvió!» de toda la cuadra.')
    case 'hill':return pick(
      s.storm?'Los relámpagos recortan la silueta de San Javier. Desde el mirador apenas se ve la ciudad.':'Por entre las tipas se ven las últimas casas de Yerba Buena, justo donde empieza la subida.',
      'Entre los árboles del cerro se ven manzanas encendidas y otras a oscuras.',
      'El camino se quedó sin faroles. Solo se ven los autos doblando entre los árboles.',
      'Los faroles volvieron uno por uno hasta la curva de la subida.')
    case 'park':return pick(
      s.rain?'Las gotas dibujan círculos en el lago del parque. Se vació el paseo.':'Una vuelta al lago San Miguel y otra para que baje el calor.',
      'En una orilla se ven los faroles. En la otra, apenas su reflejo.',
      'Sin los faroles de la costanera, cuesta distinguir el muelle de su reflejo.',
      'Se volvió a marcar el borde del lago. Las luces se estiran hasta la otra orilla.')
    case 'shop':
    case 'cafe':return pick(
      s.place==='shop'?'Sale otra milanesa completa. En la Mate de Luna la fila da vuelta la esquina.':'Las mesas de Marcos Paz se llenan. El mozo cruza con dos cortados y una soda.',
      'La mitad de la cuadra quedó a oscuras. En el local solo mantienen lo imprescindible.',
      'El motor del generador tapa las conversaciones. Por lo menos la heladera sigue andando.',
      'Se apagó el generador. Ahora se escucha clarito la charla del mostrador.')
    case 'clinic':return pick(
      'Bajo la marquesina de la guardia esperan a la ambulancia. El grupo de respaldo está en reserva.',
      s.backed?'La guardia sostiene los servicios esenciales con el respaldo.':'La reserva de la guardia se agotó con el barrio todavía limitado.',
      s.backed?'En la calle no queda una ventana encendida. La guardia depende del combustible de reserva.':'El respaldo de la guardia se agotó y el barrio sigue a oscuras.',
      'La red volvió a la guardia. Por fin descansa el grupo de respaldo.')
    case 'pitch':
    case 'screen':return pick(
      s.match==='break'?'Entretiempo. Los puestos de comida se llenan en dos minutos.':
      s.match==='exit'?'Terminó uno a uno. Ahora el partido se juega en la parada del colectivo.':
      s.match==='pre'?'Falta para el pitazo inicial y las banderas ya se mueven al ritmo de la tribuna.':
      s.place==='pitch'?'Todo el Monumental de pie. La pelota vuelve al área y se levanta la popular.':'Miran la proyección del clásico en La Ciudadela. El de la radio canta la jugada antes que la pantalla.',
      'Varias luces de la tribuna quedaron apagadas. La radio se escucha cada vez más fuerte.',
      'Se apagaron los focos. En medio de la tribuna aparecieron cientos de linternas de celulares.',
      'Los focos se encendieron por tandas. Se escucha la ovación desde varias cuadras.')
    case 'crossing':
      if(s.corridor)return 'Los agentes despejaron el cruce para la cuadrilla. Se escucha un silbato en la esquina.'
      if(s.signals)return 'Se apagaron los semáforos. En cada esquina, los conductores esperan que el otro les dé paso.'
      return pick('Cambia el semáforo. Un taxi pasa frente a la cúpula y vuelve a llenarse el cruce.',
        'Un lado de la avenida sigue iluminado. Los semáforos todavía ordenan el paso.',
        'El cruce conserva los semáforos por ahora. A los costados ya se apagaron las vidrieras.',
        'Se encendieron las vidrieras del centro. Parece que la avenida volviera a ensancharse.')
  }
}
