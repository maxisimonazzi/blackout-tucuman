import { formatTime, type City, type Story, type Game, type Metrics, type Report } from './core'
import { decimal } from './ui'
import { current } from './core/sources'
import type { SummerRecord } from './campaign'

const kickoff=120, whistle=225
const matchFloor=55, lowAllowance=15

export const goals:Record<string,{title:string;goal:string;tip:string}> = {
  'guardia-diciembre':{
    title:'La siesta de las 14:25', goal:'Llegá a las 15:48 sin cortes automáticos.',
    tip:'Seguí el margen. Podés limitar varios sectores al 50 % y rotarlos para que el costo de la siesta se reparta.',
  },
  navidad:{
    title:'El brindis', goal:'Llegá a las 00:00 con luz para al menos el 90 % de los usuarios.',
    tip:'El 50 % de un barrio suma la mitad de sus usuarios. Dejá cubierto el pico de los equipos antes de que den las doce.',
  },
  cerro:{
    title:'Después de la lluvia', goal:'Repará todas las averías y dejá los siete sectores a pleno a las 23:00.',
    tip:'Un móvil tarda más bajo la lluvia. Cuando te avise que terminó, volvé al sector para darle luz.',
  },
  clasico:{
    title:'Hasta el silbato',
    goal:`De 19:00 a 20:45 evitá el apagón total y mantené la reserva del hospital. Sostené al menos un ${matchFloor} % de cobertura durante ${whistle-kickoff-lowAllowance} min. Devolvé la luz a los sectores averiados en la previa.`,
    tip:'Mandá una cuadrilla si se corta un sector antes del partido. Al terminar el arreglo, alcanza con darle media carga antes del silbato.',
  },
  madrugada:{
    title:'La última cuadra', goal:'Verificá el reclamo de Lili y resolvé la avería si hay daño.',
    tip:'Hacé lugar en una cuadrilla para una inspección. El equipo arregla lo que encuentre en el mismo viaje.',
  },
  blackout:{
    title:'Antes del amanecer', goal:'Entregá los siete sectores a pleno y sin déficit a las 06:00.',
    tip:'Primero cuidá el agua y el hospital. Guardá un refuerzo para el arranque de las últimas cuadras.',
  },
}

type Status = 'open'|'won'|'lost'
export interface Mission {
  title:string; goal:string; tip:string; status:Status; detail:string; phase:string
  recovery?:{regional:number; first:string; hospital:number; pumps:number}
}

// El intervalo que terminó a una hora dada ya quedó jugado, aunque en pausa
// haya órdenes de ese mismo minuto. El historial conserva el resultado al cargar.
function coverageAt(city: City, g: Game, before: number) {
  const levels = new Map<string, number>()
  for (const msg of g.messages) {
    if (msg.minute >= before) break
    if (msg.zone && msg.mode) levels.set(msg.zone, msg.mode==='off'?0:msg.mode==='limited'?.5:1)
  }
  let total=0, served=0
  for (const z of city.zones) {
    total+=z.users
    served+=z.users*(levels.get(z.id)??1)
  }
  return served*100/total
}

// Solo se integran los intervalos ya jugados entre cambios de estado. Las
// órdenes en pausa no cuentan y un arreglo posterior al silbato no altera la meta.
function matchProgress(city:City, story:Story, g:Game) {
  const levels=new Map<string,number>()
  const pending=new Set<string>()
  const total=city.zones.reduce((n,z)=>n+z.users,0)
  let low=0, since=0, empty=false
  function played(until:number) {
    if(until>since)for(const id of pending)if(levels.get(id))pending.delete(id)
    const minutes=until-Math.max(kickoff,since)
    since=until
    if(minutes<=0)return
    if(empty)return 'Se agotó el respaldo de la guardia.'
    const served=city.zones.reduce((n,z)=>n+z.users*(levels.get(z.id)??1),0)
    if(served===0)return 'La ciudad se apagó durante el clásico.'
    if(served*100<matchFloor*total)low+=minutes
    if(low>lowAllowance)return 'La cobertura estuvo más de '+lowAllowance+' min por debajo del '+matchFloor+' %.'
  }
  for(const msg of g.messages) {
    if(msg.minute>whistle)break
    if(!msg.mode&&!msg.incident)continue
    const failure=played(msg.minute)
    if(failure)return {failure,low,pending}
    if(msg.incident==='hospital'){
      if(msg.minute>=kickoff)return {failure:'Se agotó el respaldo de la guardia.',low,pending}
      empty=(msg.recoveredAt??Infinity)>kickoff
    }
    if(msg.incident==='hospitalBack')empty=false
    if(msg.mode&&msg.zone&&msg.minute<whistle) {
      levels.set(msg.zone,msg.mode==='off'?0:msg.mode==='limited'?.5:1)
      // Solo entran averías que se anunciaron antes de que empezara el partido.
      // El corte del Oeste cerca del final no exige un arreglo imposible.
      if(msg.mode==='off'&&msg.minute<kickoff&&story.events.some(
        e=>e.type==='fault'&&e.zone===msg.zone&&e.at===msg.minute))pending.add(msg.zone)
    }
  }
  const failure=played(Math.min(g.minute,whistle))
  return {failure:failure??(empty&&g.minute>=kickoff?'Se agotó el respaldo de la guardia.':undefined),low,pending}
}

export function mission(city: City, story: Story, g: Game, m: Metrics): Mission|undefined {
  const spec=goals[story.id]
  if(city.id!=='tucuman'||!spec) return
  const result=(status:Status,detail:string,phase='')=>({...spec,status,detail,phase})
  const end=(ok:boolean):Status=>g.finished?(ok?'won':'lost'):'open'
  const now=g.minute
  const full=city.zones.filter(z=>m.zones[z.id].fraction===1).length
  switch(story.id){
    case 'guardia-diciembre':{
      const trip=g.messages.find(msg=>msg.incident==='trip'&&msg.minute<=138)
      if(trip)return result('lost','La protección actuó a las '+formatTime(story,trip.minute)+'.')
      if(now>=138)return result('won','Superaste la primera restricción sin disparos.')
      return result('open',now<55?'Prepará la red para la siesta.':(138-now)+' min para el próximo cupo.', 'Hasta las 15:48')
    }
    case 'navidad':{
      const done=now>=360
      const pct=done?coverageAt(city,g,360):m.coverage
      const rounded=Math.floor(pct*10+1e-7)/10
      return result(done?(pct>=90?'won':'lost'):'open',decimal(rounded)+' % con luz '+(done?'al brindar.':'ahora.'),'Meta 90 % · 00:00')
    }
    case 'cerro':
      return result(end(m.offline===0 && g.stats.repairs===g.stats.faults),
        g.stats.faults?g.stats.repairs+' de '+g.stats.faults+' averías reparadas.':'Todavía no hay averías.',full+' de '+city.zones.length+' a pleno')
    case 'clasico':{
      const {failure,low,pending}=matchProgress(city,story,g)
      if(failure)return result('lost',failure)
      const names=city.zones.filter(z=>pending.has(z.id)).map(z=>z.name).join(', ')
      if(now>=whistle)return pending.size?result('lost','Faltó reconectar antes del silbato · '+names):
        result('won','Se sostuvo la guardia. '+(whistle-kickoff-low)+' min con al menos '+matchFloor+' % de cobertura.')
      const repair=pending.size?' · Falta reponer en '+names:''
      return result('open','Hospital al '+Math.ceil(g.hospital)+' % · '+low+' de '+lowAllowance+' min bajo el '+matchFloor+' %'+repair,
        now<kickoff?'Inicio 19:00':'En juego · hasta 20:45')
    }
    case 'madrugada':{
      const state=g.claim?.status
      if(!state)return result(end(false),'Esperá el aviso de la cuadra.','Hasta las 06:00')
      if(state==='clear')return result('won','La cuadrilla verificó la cuadra. No había daño.')
      if(state==='fixed')return result('won','La cuadrilla encontró la avería y la reparó.')
      return result(end(false),state==='pending'?'Mandá un equipo al Oeste.':state==='checking'?'Equipo en camino.':'Cuadrilla reparando.', 'Hasta las 06:00')
    }
    case 'blackout':{
      const ready=!m.offline && m.margin>=0
      const regional=current(story.supply,now)
      const first=formatTime(story,story.supply.find(([,mw])=>mw>0)?.[0]??0)
      const hospital=m.zones.norte.fraction*100, pumps=m.zones.oeste.fraction*100
      const phase=g.finished?'Relevo de las 06:00':!regional?'Sin enlace · '+first:now<262?'Reposición por etapas':now<324?'Segundo corte regional':now<504?'Vuelve el aporte':'Último cupo · 06:00'
      const detail=ready?(g.finished?'Entregaste toda la ciudad con luz.':'Toda la ciudad con luz. Sostené el margen.'):
        !regional?'Primer cupo de El Bracho a las '+first+'.':full+' de '+city.zones.length+' sectores a pleno'+(m.margin<0?' · hay déficit.':'.')
      const tip=!regional
        ? g.grid?'En el unifilar podés usar el grupo local. Revisá si alcanza para levantar medio sector antes de que vuelva el enlace.':'Ubicá el hospital en el Norte y las bombas en el Oeste. Cuando llegue el primer cupo, probá devolverles la luz por mitades.'
        : m.margin<0?'Bajá la carga antes de que actúe la protección. Revisá el pico de arranque y el margen al retirar los apoyos.'
        : !hospital||!pumps?'Fijate cuánto aguantan el hospital y el agua. Al 50 % podés ganar tiempo para los dos servicios.'
        : ready?'Antes de irte revisá los avisos de cuadra. A veces el tablero se enciende y la casa de Beto sigue a oscuras.'
        : g.stats.faults>g.stats.repairs?'Quedan averías. Mandá una cuadrilla y acordate de reconectar el sector cuando te avisen.'
        : g.sources?.hydro?'Ya pediste el refuerzo de esta noche. Esperá que pase el pico de arranque antes de sumar otra cuadra.':spec.tip
      return {...result(end(ready),detail,phase),tip,recovery:{regional,first,hospital,pumps}}
    }
  }
}

export function starsFor(g: Game, goal: Mission|undefined, score:number, offline:number){
  if(!g.finished||!goal)return 0
  if(goal.status!=='won')return 1
  return score>=85&&!offline?3:2
}

export function summerRecord(g:Game,m:Metrics,r:Report,stars:number):SummerRecord{
  return {stars,offline:m.offline,homeOutage:g.zones.sur?.outage??0,
    yerbaOutage:Math.max(g.zones.yerba?.outage??0,g.zones.marcos?.outage??0),worstZone:r.worstZone,
    hospitalMinutes:g.stats.emergencyMinutes,waterMinutes:g.stats.dryMinutes,trips:g.stats.trips,
    trust:g.trust,...(g.family?{familyTrust:g.family.bond}:{})}
}
