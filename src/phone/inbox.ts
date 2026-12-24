import type { City, ClaimState, Game, Message, Metrics, Pledge, Story } from '../core'

export type Channel = 'crews' | 'weather' | 'fm' | 'central' | 'contact'
export interface Conversation {
  key: string
  title: string
  detail: string
  channel: Channel
  entries: Message[]
}
export interface Forecast { at: number; text: string }

function address(m:Message): Omit<Conversation, 'entries'> {
  const name = m.from.trim()
  if (/^(?:Cuadrilla|Avería|Brigada|Inspector|Equipo de calle)/i.test(name))
    return {key:'teams', title:'Cuadrillas', detail:'Personal en calle', channel:'crews'}
  if (/^(?:Observatorio|Meteorología)/i.test(name))
    return {key:'weather', title:'Observatorio', detail:'Tiempo y alertas', channel:'weather'}
  if (/^(?:FM |Radio )/.test(name))
    return {key:'radio.'+name, title:name, detail:'Redacción', channel:'fm'}
  if (m.mode || /^(?:Despacho|Protección|Sistema|Red eléctrica|Centro de control)/.test(name))
    return {key:'log', title:'Registro de red', detail:'Maniobras y avisos', channel:'central'}
  const [title,place] = name.split(/\s+·\s+/)
  return {
    key:'contact.'+name,
    title,
    detail:place || (m.kind==='neighbor' ? 'Contacto vecinal' : 'Parte de guardia'),
    channel:'contact',
  }
}

/** Cada aviso del motor tiene un solo lugar de lectura, incluso las órdenes propias. */
export function conversations(entries:Message[], minute:number) {
  const groups = new Map<string,Conversation>()
  for (const entry of entries) {
    if(entry.minute>minute) continue
    const header=address(entry)
    const thread=groups.get(header.key) ?? {...header,entries:[]}
    thread.entries.push(entry)
    groups.set(thread.key,thread)
  }
  if (!groups.has('teams')) {
    groups.set('teams',{key:'teams',title:'Cuadrillas',detail:'Personal en calle',channel:'crews',entries:[]})
  }
  return [...groups.values()].sort((a,b)=>(b.entries.at(-1)?.id??-1)-(a.entries.at(-1)?.id??-1))
}

export function newCount(thread:Conversation, after:number) {
  return thread.entries.reduce((total,m)=>total+Number(m.id>after),0)
}

/** Las predicciones se publican en el minuto indicado, nunca al generar la partida. */
export function published(items:Forecast[], minute:number) {
  return items.filter(f=>f.at<=minute).sort((a,b)=>b.at-a.at)
}

/** Solo usamos la opción ya elegida. El resto del guion queda fuera de la vista. */
export function callsFor(story:Story, state:Pick<Game,'minute'|'choices'>) {
  return story.events.flatMap(event=>{
    if(event.at>state.minute || event.type!=='decision') return []
    const d=event.decision
    const chosen=d.options.find(opt=>opt.id===state.choices[d.id])
    return chosen ? [{
      id:d.id, at:event.at, from:d.from, title:d.title, text:d.text,
      chosen:chosen.id, answer:chosen.label, result:chosen.result, detail:chosen.detail,
    }] : []
  }).sort((a,b)=>b.at-a.at)
}

export type Call=ReturnType<typeof callsFor>[number]

/** La central evalúa la promesa al vencimiento, incluso si volvió antes la luz. */
export function pledgeSummary(pledge:Pledge, minute:number) {
  if(pledge.status==='kept')return {title:'Promesa cumplida',detail:'La luz volvió a tiempo.'}
  if(pledge.status==='missed')return {title:'Promesa incumplida',detail:'Faltó suministro a la hora pactada.'}
  const left=Math.max(0,pledge.due-minute)
  return {title:'Promesa al aire',detail:'Luz al 100 % en '+left+' min.'}
}

export function claimTitle(claim:ClaimState) {
  switch(claim.status) {
    case 'pending': return 'Reclamo pendiente'
    case 'checking': return 'Verificación en curso'
    case 'repairing': return 'Reparación en curso'
    case 'fixed': return 'Reparación terminada'
    case 'clear': return 'Cuadra verificada'
  }
}

export function claimNote(claim:ClaimState, game:Game) {
  const on=game.zones[claim.zone]?.mode==='full'
  const suffix=on ? '' : ' El sector todavía tiene restricciones.'
  switch(claim.status) {
    case 'pending': return claim.text
    case 'checking': return 'La cuadrilla '+claim.crewId+' salió a comprobar qué pasa en la cuadra.'
    case 'repairing': return 'La cuadrilla '+claim.crewId+' confirmó una falla local y ya está trabajando.'
    case 'fixed': return 'La cuadrilla resolvió el problema de la cuadra.'+suffix
    case 'clear': return 'La cuadrilla no encontró una falla local activa.'+suffix
  }
}

/** Edición actual. Se redacta a partir de hechos que el operador ya conoce. */
export function headline(city:City, g:Game, m:Metrics) {
  const faults=city.zones.filter(z=>g.zones[z.id].fault)
  const hot=Math.round(m.temperature)
  const district=(id:string)=>city.zones.find(z=>z.id===id)?.name||'la zona'
  if(g.claim && ['fixed','clear'].includes(g.claim.status))
    return {head:'La última cuadra de '+district(g.claim.zone)+' recibió respuesta',body:claimNote(g.claim,g)}
  if (m.coverage<.01)
    return {head:'Apagón general en plena guardia',body:'El suministro se interrumpió en toda la ciudad. La recuperación depende de cuánto aporte vuelva a la red y del orden de las reconexiones.'}
  if(g.water===0)
    return {head:'Las bombas no dan abasto y baja la presión',body:'La reserva de agua se agotó. Los vecinos esperan que el bombeo vuelva a llenar los tanques.'}
  if (faults.length>1)
    return {head:faults.length+' sectores con averías en simultáneo',body: 'El último parte incluye a '+faults.map(z=>z.name).join(', ')+'. Tras cada reparación, la central tiene que autorizar el regreso de la luz.'}
  if (faults.length===1)
    return {head:'Una avería dejó sin servicio a '+faults[0].name,body:m.zones[faults[0].id].crew?'Una cuadrilla está asignada al caso. Todavía no hay horario de reconexión confirmado.':'El reclamo sigue a la espera de una cuadrilla.'}
  if (m.coverage<99.99)
    return {head:'Los cortes cambian la rutina de los barrios',body:'La cobertura ronda el '+Math.floor(m.coverage)+' %. Los sectores con restricciones aguardan el próximo parte de la central.'}
  if(m.margin<0)
    return {head:'La demanda supera el aporte de energía',body:'La red sigue en servicio, pero los operadores necesitan bajar el consumo para evitar una interrupción automática.'}
  if(g.stats.trips+g.stats.repairs>0)
    return {head:'Después de los cortes, vuelve la luz a los barrios',body:'La central registra otra vez suministro pleno. Las cuadrillas siguen atentas a reclamos puntuales.'}
  if(m.weather==='storm'||m.weather==='rain')
    return {head:'La ciudad sigue encendida bajo la lluvia',body:'Las cuadrillas siguen de guardia. Hasta este momento, la central registra suministro pleno en todos los sectores.'}
  return hot>=35
    ? {head: hot+' grados y una pregunta en cada casa',body:'«¿Aguantará la luz?» Los comercios cuidan la cadena de frío. Por ahora todos los sectores tienen suministro.'}
    : {head:'Un respiro para la red de la ciudad',body:'La central informa que todos los sectores cuentan con suministro y que el consumo está dentro del margen disponible.'}
}

const localHumor: Record<string,[string,string]> = {
  'guardia-diciembre':['El aire de la Mate','¿Frío o calor? Sabor a asfalto.'],
  navidad:['El pan dulce leudó solo.','Estaba arriba del módem.'],
  cerro:['¿Vieron San Javier?','Hace un ratito lo dejé ahí.'],
  clasico:['Los dos del barrio gritan gol.','Uno escucha la radio con demora.'],
  madrugada:['Se despertó toda la cuadra.','Volvió a cantar el microondas.'],
  blackout:['Si prende una sola cosa…','Que sea la plancha de los sánguches.'],
}

export function cartoon(cityId:string, storyId:string, m:Pick<Metrics,'coverage'|'weather'|'temperature'>) {
  if(m.coverage<55) return ['¿Te llegó el mensaje?','Sí. Lo que no llegó fue la luz.']
  if(m.weather==='storm' || m.weather==='rain') return ['Guardé el tender.','Ya puede salir el sol.']
  if(cityId==='tucuman' && storyId in localHumor) return localHumor[storyId]
  return m.temperature>=34 ? ['Puse el ventilador al máximo.','Ahora sí, horno con convección.']
    : ['En casa tenemos luz.','Por las dudas, dejo el mate listo.']
}
