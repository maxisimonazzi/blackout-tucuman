import {formatTime, type City, type Game, type Metrics, type Story} from '../core'
import {count,decimal} from '../ui'
import {headline} from './inbox'

export const papers={hora:'La Garcheta',vereda:'el tucumeño',arde:'Sintexto Tucumán'} as const
export type Outlet=keyof typeof papers
type Copy=[section:string,head:string,body:string]
function edition(topic:string,zone:string,hora:Copy,vereda:Copy,arde:Copy){
  const column=([section,head,body]:Copy)=>({section,head,body})
  return {topic,zone,hora:column(hora),vereda:column(vereda),arde:column(arde)}
}

/** La selección ocurre una sola vez para las tres redacciones. El guion futuro,
 * la correspondencia privada y el resultado de una inspección no se consultan. */
export function frontPage(city:City,story:Story,g:Game,m:Metrics){
  if(city.id!=='tucuman'){
    const lead=headline(city,g,m)
    const standard:Copy=['Ciudad',lead.head,lead.body]
    return edition('local','',standard,standard,standard)
  }
  const places:Record<string,string>={sur:'el Sur',centro:'el Centro',norte:'el Norte',oeste:'el Oeste',este:'el Este',yerba:'el oeste de Yerba Buena',marcos:'el este de Yerba Buena'}
  const where=(id:string)=>places[id]??city.zones.find(z=>z.id===id)?.name??'la ciudad'
  const ofArea=(area:string)=>area.startsWith('el ')?'del '+area.slice(3):'de '+area
  const areas=city.zones.filter(z=>g.zones[z.id].mode!=='full')
  const h=Math.round(m.temperature)
  const offline=count(m.offline)
  const now=(id:string)=>g.zones[id].mode==='full'?'tiene luz':g.zones[id].mode==='limited'?'está al 50 %':'está a oscuras'
  const latest=g.messages.slice().reverse().find(msg=>msg.zone&&msg.mode)
  const c=g.crisis
  const p=g.pledge
  const blackout=m.coverage===0
  const active=c?.corridor
  const problems=city.zones.filter(z=>c?.zones[z.id].protest)
  const match=g.storyId==='clasico'&&g.minute<230
  const resolve=p&&p.status!=='pending'&&g.minute-p.due<=20
  if(p&&(resolve||p.status==='pending'&&(p.at===g.minute||p.due-g.minute<=10))){
    const area=where(p.zone), hour=formatTime(story,p.due)
    const present='Ahora '+area+' '+now(p.zone)+'.'
    if(p.status==='pending')return edition('promise',p.zone,
      ['Servicios','La central anunció suministro pleno en '+area+' para las '+hour,'El compromiso se hizo por FM del Parque. La emisora volverá a consultar a la hora acordada. '+present],
      ['Palabra pública','¿Esta vez se puede confiar en el horario que dieron al aire?','Anotá la hora. A las '+hour+' vamos a ver si la respuesta de la central llega a cada cuadra '+ofArea(area)+'. '+present],
      ['Cuenta regresiva','¡Pusieron hora! Mirá cuándo prometen luz en '+area,'A las '+hour+' se termina la espera, según anunciaron por la radio. '+present+' ¿Le creés a la central?'])
    if(p.status==='kept')return edition('kept',p.zone,
      ['Compromiso cumplido','Hubo luz plena en '+area+' a la hora anunciada','El parte de las '+hour+' confirmó el cumplimiento del compromiso público. '+present],
      ['Control vecinal','Cumplieron en '+area+'. ¿Y si dan la cara cada vez que cortan?','La central dio una hora y la respetó. Los demás barrios también merecen saber a qué atenerse. '+present],
      ['A la hora señalada','¡Le pegaron al horario! A las '+hour+' había luz en '+area,'Esta vez coincidieron el reloj de la radio y el del microondas. '+present])
    return edition('missed',p.zone,
      ['Servicios','La central incumplió el horario de reposición en '+area,'A las '+hour+' el sector aún no tenía suministro pleno. '+present],
      ['Lo dijeron al aire','¿Quién responde por la promesa que le hicieron a la gente?','A las '+hour+' faltaba luz en '+area+'. ¿Le alcanza al Gobierno con dar el próximo parte? '+present],
      ['Papelón en vivo','¡Sonó el despertador y faltaba luz en '+area+'!','Lo escuchó toda la audiencia. Prometieron el 100 % a las '+hour+' y fallaron. '+present])
  }
  if(active&&c?.zones[active.zone]?.signals){
    const id=active.zone,area=where(id),until=formatTime(story,active.until)
    const minutes=c.zones[id].protest?18:6
    return edition('corridor',id,
      ['Tránsito','Abrieron un corredor para las cuadrillas en '+area,'Hasta las '+until+', los nuevos viajes al sector se acortan '+minutes+' minutos. Se mantienen los horarios de los equipos que ya salieron.'],
      ['Prioridades','El operativo fue para '+area+'. ¿Cómo eligieron el barrio?','El Gobierno tiene personal para despejar un solo recorrido. ¿Dónde se necesita más? El próximo envío a la zona ahorra '+minutes+' minutos.'],
      ['Paso libre','¡Permiso que va la cuadrilla! El atajo que todos quieren en '+area,'Son '+minutes+' minutos menos para los móviles que salgan de ahora en más. La vía libre dura hasta las '+until+'.'])
  }
  if(blackout&&!problems.length)return edition('blackout','centro',
    ['Edición especial','El apagón alcanza a San Miguel de Tucumán y Yerba Buena','La central registra '+offline+' usuarios sin servicio en los siete sectores. El restablecimiento depende de la potencia disponible y del orden de reconexión.'],
    ['¿Y el Gobierno?','Ni una zona con luz y otra vez los barrios tienen que esperar','De la Aconquija al parque, '+offline+' usuarios comparten la misma pregunta. ¿Quién decide dónde empieza la vuelta de la luz?'],
    ['Último momento','¡Se apagó TODO! Ni una cuadra con luz de red','Los siete sectores a oscuras y '+h+' grados en Tucumán. ¿Dónde va a prender el primer foquito?'])
  if(problems.length){
    const id=problems.find(z=>z.id==='centro')?.id??problems[0].id
    const area=where(id)
    const many=problems.length>1
    return edition('protest',id,
      ['Tránsito',many?'Hay protestas por los cortes en '+problems.length+' sectores':'Una protesta por los cortes complica el tránsito en '+area,'En '+area+' los desvíos y los cruces sin semáforos suman 18 minutos al viaje de las cuadrillas.'],
      ['La calle reclama','¿Hay que salir con un cartel para que el Gobierno te escuche?','En '+area+' el reclamo llegó a la calle. La espera se alarga hasta para el móvil que tiene que llegar a reparar.'],
      ['Bronca en la calle',many?'¡Estalló la bronca en '+problems.length+' sectores de Tucumán!':'¡Se plantaron en la esquina! La bronca ganó la calle en '+area,'Carteles en alto en '+area+' y un viaje que se estira 18 minutos entre los semáforos apagados y el desvío.'])
  }
  if(g.hospital===0 && g.zones.norte.mode!=='full')return edition('hospital','norte',
    ['Salud','Se agotó el respaldo eléctrico del hospital','La guardia del Norte se quedó sin reserva de combustible y todavía no recuperó el suministro pleno.'],
    ['Servicios esenciales','El Gobierno tiene que explicar por qué la guardia se quedó sin reserva','El tablero marca cero en el hospital. ¿Qué prioridad tuvo el Norte cuando se repartió la energía?'],
    ['Alerta en el Norte','¡La aguja en CERO! El hospital se quedó sin respaldo','La reserva de combustible se agotó y el Norte todavía no tiene luz al 100 %.'])
  if(g.water===0)return edition('water','oeste',
    ['Abastecimiento','La red de agua se quedó sin reservas','El nivel de los tanques llegó a cero. El bombeo de la ciudad depende del suministro eléctrico del Oeste.'],
    ['La otra factura','¿Quién le explica al vecino por qué también tiene que acarrear agua?','Los tanques se vaciaron. La gestión tiene que dar cuenta de qué hizo para sostener las bombas del Oeste.'],
    ['Hasta la última gota','¡Secos! Ahora el drama también está en la canilla','Los tanques tocaron fondo. Todas las miradas apuntan a las bombas del Oeste.'])
  const stadium=match?['norte','oeste'].find(id=>g.zones[id].mode!=='full'):undefined
  if(stadium){
    const north=stadium==='norte',dark=g.zones[stadium].mode==='off'
    const venue=north?'el Monumental':'La Ciudadela'
    const what=north?'los reflectores':'la pantalla'
    const status=dark?'sin luz':'con luz a medias'
    return edition('stadium',stadium,
      ['El clásico','El sector de '+(north?'la cancha de Atlético':venue)+' está '+status,'La restricción en '+where(stadium)+' afecta a '+what+'. En esa misma zona '+(north?'funciona la guardia del hospital.':'están las bombas de agua.')],
      ['Tribuna y barrio','¿Qué plan tenía el Gobierno para bancar el clásico?','En '+venue+' están '+status+'. En esta parte de la ciudad también depende de la red '+(north?'la guardia del hospital.':'el bombeo de agua.')],
      ['Se picó el clásico',dark?'¡Se apagó '+(north?'el Monumental':'la pantalla de La Ciudadela')+'!':'¡A media luz! Así se vive el clásico en '+venue,'La radio a pilas vuelve a ser figura. El sector '+now(stadium)+' y en la tribuna miran '+(north?'hacia las torres.':'la pantalla.')])
  }
  const issue=city.zones.find(z=>c?.zones[z.id].signalLost)??city.zones.find(z=>c?.zones[z.id].signals)
  if(issue){
    const area=where(issue.id)
    if(c?.zones[issue.id].signalLost)return edition('signal',issue.id,
      ['Comunicaciones','La señal de celular es intermitente en '+area,'Se agotó la batería de respaldo de las antenas. Los mensajes particulares pueden tardar hasta 12 minutos. Las alertas de la central siguen activas.'],
      ['Servicios bajo la lupa','¿Cómo hacés el reclamo si tampoco te anda el teléfono?','En '+area+' los mensajes particulares tardan hasta 12 minutos. El Gobierno también tiene que explicar qué pasó con el respaldo de las antenas.'],
      ['Sin batería','¡Clavados con una sola tilde! Qué pasa con los chats en '+area,'La batería de las antenas dijo basta. Tu mensaje puede dar vueltas hasta 12 minutos antes de llegar.'])
    return edition('traffic',issue.id,
      ['Movilidad','Los semáforos '+ofArea(area)+' quedaron sin servicio','La central calcula seis minutos adicionales para los nuevos viajes a la zona. Un operativo de tránsito puede despejar el paso.'],
      ['En la esquina','Se apagaron los semáforos. ¿Y el operativo de tránsito?','En '+area+' faltan señales para cruzar. Hasta las cuadrillas pierden seis minutos en cada salida a la zona. ¿Quién se hace cargo?'],
      ['Ojo al cruzar','¡Ni rojo ni verde! Mirá cómo quedó el tránsito en '+area,'Los semáforos se apagaron. Ahora las cuadrillas necesitan seis minutos más para llegar.'])
  }
  if(areas.length){
    const z=areas.find(z=>g.zones[z.id].fault)??areas.find(z=>z.id===latest?.zone)??areas[0]
    const area=where(z.id),state=g.zones[z.id],half=state.mode==='limited'
    const repair=state.fault?(m.zones[z.id].crew?'Ya hay un móvil asignado.':'Todavía falta asignar una cuadrilla.'):''
    const more=areas.length>1?'Hay restricciones en '+areas.length+' sectores.':'El resto de los sectores tiene suministro pleno.'
    const scope=offline+' usuarios sin luz en el área metropolitana.'
    const gap=half?'luz al 50 %':'un corte'
    return edition(state.fault?'fault':half?'limited':'cut',z.id,
      ['Servicios',state.fault?'Una avería interrumpió el servicio en '+area:half?'El suministro se redujo a la mitad en '+area:'Se interrumpió el suministro eléctrico en '+area,more+' La central registra '+scope+' '+repair],
      ['El costo del ajuste',(state.fault?'¿Qué respuesta tiene el Gobierno para la gente '+ofArea(area)+'?':'¿Quién decidió que en '+area+' se queden '+(half?'con media luz':'sin luz')+'?'),'El Gobierno tendrá que explicar cómo reparte la espera. Hay '+scope+' '+repair],
      ['Ahora en Tucumán',half?'¡Media cuadra sí, media cuadra no! Así están en '+area:'¡Se apagó '+area+'! '+(h>=35?'Y el termómetro marca '+h+' grados':'La postal del corte en Tucumán'),'Con '+gap+' en '+area+', ya son '+scope+' '+repair])
  }
  if(m.margin<0)return edition('overload','centro',
    ['Energía','El consumo supera el aporte de la red en '+decimal(-m.margin)+' MW','Todos los sectores tienen luz. Si el déficit se sostiene, se activarán las protecciones de la central.'],
    ['Al límite','¿El Gobierno va a esperar que salte la protección para reaccionar?','La cuenta ya da en rojo. Faltan '+decimal(-m.margin)+' MW para cubrir el consumo actual.'],
    ['Al rojo vivo','¡La red en rojo! Mirá cuánto falta para cubrir el consumo','Todavía hay luz en los siete sectores. La diferencia es de '+decimal(-m.margin)+' MW y el reloj sigue corriendo.'])
  const restored=latest?.mode==='full'&&latest.zone
  if(restored&&(g.minute-latest.minute<35||!match)){
    const area=where(restored)
    return edition('return',restored,
      ['Normalización','Volvió la luz en '+area+' y los siete sectores tienen servicio','La central informó que el suministro volvió al 100 % en el tablero metropolitano. Los reclamos de cuadra se verifican por separado.'],
      ['Después del corte','Volvió la luz. ¿Quién le devuelve el tiempo al barrio?','En '+area+' se restableció el servicio. La gestión tendrá que contar cómo piensa evitar la próxima interrupción.'],
      ['De punta a punta','¡Volvióooo! '+(restored==='sur'?'Arrancó el ventilador y gritó todo el pasaje':'El grito que se escuchó en '+area),'Los siete sectores están con luz. Ahora llega la parte más difícil. Poner en hora todos los relojes de la casa.'])
  }
  if(match)return edition('match','norte',
    ['Deportes','El clásico concentra las miradas en el Monumental y La Ciudadela','La cancha de Atlético y la pantalla de La Ciudadela tienen suministro. La central vigila el consumo de ambos sectores.'],
    ['La otra tribuna','La cancha tiene luz. ¿Quién cuida a los que se quedaron en casa?','La gestión tiene dos frentes. El Norte comparte la demanda con el hospital y en el Oeste están las bombas de agua. Por ahora hay luz en todos los sectores.'],
    ['Santo y Decano','¡Tucumán partido en dos! Hasta la luz se juega en el clásico','La cancha encendida, la pantalla lista y cada radio en un relato distinto. Por ahora hay luz para las dos hinchadas.'])
  const wet=['storm','rain'].includes(m.weather)
  if(wet||g.storyId==='cerro')return edition('cerro','yerba',
    ['Yerba Buena',wet?'Llueve sobre San Javier y la red sigue en servicio':'La central sigue las condiciones al pie de San Javier','El último registro de la guardia confirma suministro pleno en los siete sectores. La temperatura es de '+h+' grados.'],
    ['Al pie del cerro','¿Qué respuesta tiene el Gobierno para los barrios más alejados?','En el oeste de Yerba Buena hay luz. También es el sector que exige el viaje más largo desde la central. ¿Está listo el operativo?'],
    ['Desde el oeste',wet?'¡Se largó! La postal de San Javier bajo el agua':'Todas las miradas al cerro. ¿Aguantará la luz?','Así está el pie de San Javier. Son '+h+' grados y los siete sectores siguen encendidos.'])
  if(g.storyId==='navidad')return edition('christmas','sur',
    ['Fiestas','Las familias preparan la mesa con luz en los siete sectores','La central registra '+h+' grados y mantiene en observación la demanda de los hogares durante las fiestas.'],
    ['El brindis','¿Hace falta un operativo para poder cenar con luz?','La mesa está puesta y por ahora hay suministro en toda la ciudad. ¿Qué garantías da la Provincia para el resto de la noche?'],
    ['Mesa larga','¡Ni se te ocurra abrir la heladera! La cábala de Nochebuena','Las fuentes al frío, las sillas al patio y un ojo en la lamparita. A esta hora hay luz en los siete sectores.'])
  if(g.storyId==='madrugada')return edition('night','norte',
    ['Turno noche','El hospital y las bombas de agua tienen suministro pleno','La central confirma que la red abastece a los siete sectores de la zona metropolitana.'],
    ['Durante la madrugada','La ciudad baja la persiana. ¿Quién controla la guardia?','Con los siete sectores encendidos, la Provincia tiene que mirar también las reservas del hospital y los tanques de agua.'],
    ['A deshora','Mientras vos dormís, así se ve la guardia en el Norte','Una luz que se mira de reojo toda la noche. Hay suministro en el hospital y en los otros seis sectores de la ciudad.'])
  if(h>=35)return edition('heat','oeste',
    ['Sociedad','Con '+h+' grados, la central vigila el consumo en el Gran Tucumán','Hay suministro en los siete sectores. El margen disponible es de '+decimal(m.margin)+' MW. La demanda de los hogares y los comercios marca el ritmo de la guardia.'],
    ['El verano de siempre',h+' grados en Tucumán. ¿Qué hizo el Gobierno para que aguante la luz?','Por ahora en la Mate de Luna hay hasta para prender la plancha. Que el tablero esté en verde a esta hora no responde qué va a pasar en el pico.'],
    ['Calorón','¡'+h+' grados en Tucumán! En la Mate de Luna se cocina hasta la vereda','Si salís por una milanesa, pedí que te guarden un lugar al lado del ventilador. A esta hora hay luz en los siete sectores.'])
  return edition('calm','este',
    ['Ciudad','La central registra suministro pleno en el área metropolitana','La temperatura es de '+h+' grados y el aporte alcanza para cubrir la demanda de los siete sectores.'],
    ['Servicios','Hay luz en todos los barrios. ¿Cuánto va a durar el respiro?','El Gobierno tiene margen para anticiparse. La diferencia entre el aporte y el consumo es de '+decimal(m.margin)+' MW.'],
    ['Un respiro','¡Un respiro! Así está la ciudad a esta hora','Con '+h+' grados en Tucumán, el tablero marca siete sectores con suministro pleno.'])
}
