import {formatTime, type City, type Game, type Story} from '../../core'
import type {Assignment, Mission} from '../../missions'
import {deadlines} from './misiones'

interface Request {
  from:number
  title:string
  zones:string[]
  minutes:number
  context:string
  recovery?:boolean
  limited?:boolean
}

// Si se cortó justo al empezar, importa la situación del minuto previo.
// Una orden al abrir el encargo no puede cambiar cuáles zonas lo pidieron.
function longestWait(city:City, g:Game, until:number, options=city.zones.map(z=>z.id)){
  const wait=options.map(zone=>{
    let at=0, missing=0, total=0
    for(const msg of g.messages){
      if(msg.minute>=until)break
      if(msg.zone!==zone||!msg.mode)continue
      total+=missing*(msg.minute-at)
      at=msg.minute
      missing=msg.mode==='off'?1:msg.mode==='limited'?.5:0
    }
    return {zone,total:total+missing*(until-at)}
  })
  return wait.reduce((a,b)=>a.total>=b.total?a:b).zone
}

function request(city:City,g:Game,goal:Mission):Request|undefined{
  const times=deadlines[g.storyId]
  if(!times)return
  // La siesta y el partido pueden perderse antes de su hora prevista.
  // Si eso pasa, el nuevo pedido comienza inmediatamente.
  const from=goal.resolvedAt??times.at(-1)!
  if(goal.status==='lost'&&['guardia-diciembre','navidad','clasico'].includes(g.storyId)){
    const trip=g.storyId==='guardia-diciembre'?g.messages.find(m=>m.incident==='trip')?.zone:undefined
    return {from,title:trip?'Volvé a esa cuadra':'Los que más esperaron',
      zones:[trip??longestWait(city,g,from)],recovery:true,
      minutes:g.storyId==='guardia-diciembre'?340:g.storyId==='navidad'?55:85,
      context:trip?'El automático dejó a estos vecinos sin luz.':'En este sector se acumuló la mayor espera hasta perder la misión.'}
  }
  switch(g.storyId){
    case 'guardia-diciembre':
      if(goal.status==='won')return {from,title:'Las heladeras del Mercado',zones:['centro'],minutes:330,
        context:'Los puesteros del Mercado del Norte juntaron las conservadoras. Necesitan frío para llegar a la madrugada.'}
      break
    case 'navidad':
      if(goal.status==='won')return {from,title:'Sobremesa en el Sur',zones:['sur'],minutes:100,
        context:'En el club estiraron la mesa hasta la vereda. Les falta prender los ventiladores del salón.'}
      break
    case 'cerro':
      if(g.minute>=from)return {from,title:'Refugio de la Aconquija',zones:[longestWait(city,g,from,['yerba','marcos'])],minutes:240,
        context:'El centro vecinal de la zona de Yerba Buena con más cortes presta el salón para secar ropa y cargar celulares.'}
      break
    case 'clasico':
      if(goal.status==='won')return {from,title:'La salida del Monumental',zones:['norte','centro'],minutes:135,limited:true,
        context:'Al terminar el partido, el operativo necesita semáforos en los dos sectores al mismo tiempo.'}
      break
    case 'madrugada':{
      const start=Math.min(from,g.claim?.endedAt??Infinity)
      return {from:start,title:'El primer colectivo',zones:['oeste'],minutes:80,
        context:'Empieza a llegar gente a las paradas de la Mate de Luna. El móvil de Lili se ocupa de la cuadra, vos de la avenida.'}
    }
    case 'blackout':return {from:times[1],title:'Agua para la guardia',zones:['oeste','norte'],minutes:225,
      context:'Las bombas de la SAT y el hospital necesitan funcionar al mismo tiempo después del segundo corte.'}
  }
}

// Integrar entre cambios de modo evita guardar otro contador. Los mensajes
// de órdenes, averías y protecciones permiten retomar incluso una v4.3.
export function assignment(city:City,story:Story,g:Game,goal:Mission):Assignment|undefined{
  const item=request(city,g,goal)
  if(!item||g.minute<item.from)return
  const {from,title,zones,limited,context,minutes:target}=item
  const receiving=new Set(g.blackout?[]:zones)
  let elapsed=0,at=from
  function advance(until:number){
    if(until<=at)return
    if(receiving.size===zones.length)elapsed+=until-at
    at=until
  }
  for(const msg of g.messages){
    if(msg.minute>g.minute)break
    if(!msg.zone||!msg.mode||!zones.includes(msg.zone))continue
    advance(msg.minute)
    if(msg.mode==='full'||(limited&&msg.mode==='limited'))receiving.add(msg.zone)
    else receiving.delete(msg.zone)
  }
  advance(g.minute)
  const names=zones.map(id=>city.zones.find(z=>z.id===id)?.name??id).join(' y ')
  const progress=Math.min(target,elapsed)
  const left=target-progress
  const status=!left?'won':g.finished||story.duration-g.minute<left?'lost':'open'
  const phase=progress+' / '+target+' min'
  const detail=status==='won'?'Pedido cumplido.':status==='lost'?'Se acabó el tiempo disponible para este pedido.':
    (receiving.size===zones.length?'Sumando minutos. ':'En espera. ')+(left===1?'Falta 1 min.':'Faltan '+left+' min.')
  const level=limited?'al 50 % o más':'a pleno'
  return {
    id:story.id+':'+from+':'+zones.join('+'),title,status,detail,phase,from,
    progress,target,recovery:!!item.recovery,zone:zones[0],
    goal:'Acumulá '+target+' min con '+names+' '+level+', de '+formatTime(story,from)+' a '+formatTime(story,story.duration)+'.',
    tip:context,
  }
}
