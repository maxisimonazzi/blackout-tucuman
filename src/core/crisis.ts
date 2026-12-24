import type { City, Game, Message, Mode, Sector, Story } from './types'

export const TRAFFIC=10
export const ANTENNA=35
export const BLOCKADE=75
export const CELL_DELAY=12
export const CORRIDOR=45
const MAX_STRAIN=120
export interface CrisisZone {
  strain:number
  signals:boolean
  protest:boolean
  signalLost:boolean
}
type Waiting = {due:number;zone:string;from:string;text:string;sentAt:number}
export interface CrisisState {
  zones:Record<string,CrisisZone>
  corridor?:{zone:string;until:number}
  queued:Waiting[]
  stats:{protests:number;delayed:number;corridors:number;peak:number}
}
type Deliver=(g:Game,message:Omit<Message,'minute'|'id'>)=>void
type Post=(g:Game,kind:Message['kind'],from:string,text:string,zone?:string)=>void

function conditions(strain:number):CrisisZone{
  return {strain,signals:strain>=TRAFFIC,signalLost:strain>=ANTENNA,protest:strain>=BLOCKADE}
}
export function createCrisis(city:City):CrisisState{
 return {zones:Object.fromEntries(city.zones.map(z=>[z.id,conditions(0)])),queued:[],
   stats:{protests:0,delayed:0,corridors:0,peak:0}}
}
export function copyCrisis(c:CrisisState):CrisisState{
 return {...c,zones:{...c.zones},queued:c.queued.slice(),stats:{...c.stats}}
}
export function travelDelay(g:Game,zone:string){
 const c=g.crisis, z=c?.zones[zone]
 if(!z||c?.corridor?.zone===zone)return 0
 return (z.signals?6:0)+(z.protest?12:0)
}
export function signalDelay(g:Game,zone:string){
 return g.crisis?.zones[zone]?.signalLost?CELL_DELAY:0
}
export function activeZones(g:Game){
 return Object.values(g.crisis?.zones??{}).filter(z=>z.signals).length
}
export function corridorBlock(g:Game,id:string){
 const c=g.crisis
 if(!c?.zones[id])return 'Tránsito no está disponible.'
 if(c.corridor)return 'El operativo está asignado. Se libera en '+(c.corridor.until-g.minute)+' min.'
 if(!c.zones[id].signals)return 'Los cruces están despejados.'
 return ''
}
export function openCorridor(g:Game,sector:Sector,minutes:number,send:Post){
 const c=g.crisis!
 c.corridor={zone:sector.id,until:g.minute+minutes}
 c.stats.corridors++
 send(g,'success','Tránsito',`Corredor en ${sector.name} por ${minutes} min. Los próximos equipos pasan sin demora vial.`,sector.id)
}

/** La limitación sostiene las antenas. El cruce sigue con capacidad reducida.
 * Un minuto de pleno descarga tres minutos acumulados. Las órdenes en pausa no alteran la cuenta. */
function increment(load:number,mode:Mode){
 if(mode==='off')return Math.min(MAX_STRAIN,load+1)
 if(mode==='limited')return load>20?Math.max(20,load-1):Math.min(20,load+.5)
 return Math.max(0,load-3)
}
export function outlook(z:CrisisZone,mode:Mode):{text:string;minutes:number}|undefined{
 const n=z.strain
 if(mode==='off'||mode==='limited'&&n<TRAFFIC){
   const rate=mode==='off'?1:.5
   if(n<TRAFFIC)return {text:'Semáforos apagados',minutes:Math.ceil((TRAFFIC-n)/rate)}
   if(n<ANTENNA)return {text:'Señal intermitente',minutes:Math.ceil(ANTENNA-n)}
   if(n<BLOCKADE)return {text:'Protesta y desvíos',minutes:Math.ceil(BLOCKADE-n)}
   return
 }
 const rate=mode==='full'?3:1
 if(z.protest)return {text:'Se libera la calle',minutes:Math.floor((n-BLOCKADE)/rate)+1}
 if(z.signalLost)return {text:'Vuelve la señal',minutes:Math.floor((n-ANTENNA)/rate)+1}
 if(z.signals&&mode==='full')return {text:'Cruces despejados',minutes:Math.floor((n-TRAFFIC)/rate)+1}
}
export function enqueue(g:Game,zone:string,from:string,text:string){
 const c=g.crisis, delay=signalDelay(g,zone)
 if(!c||!delay)return false
 c.queued.push({from,text,zone,sentAt:g.minute,due:g.minute+delay})
 c.stats.delayed++
 return true
}

/** Se integra el modo con el que transcurrió el minuto, antes de disparos y averías. */
export function stepCrisis(g:Game,city:City,story:Story,deliver:Deliver){
 const c=g.crisis!
 if(c.corridor&&g.minute>=c.corridor.until){
    const zone=c.corridor.zone
    delete c.corridor
    if(g.minute<story.duration)deliver(g,{kind:'system',from:'Tránsito',text:'Terminó el operativo. Podés abrir otro corredor.',zone})
 }
 const changes=new Map<string,string[]>()
 const note=(text:string,zone:string)=>{
   if(!changes.has(text))changes.set(text,[])
   changes.get(text)!.push(zone)
 }
 for(const {id} of city.zones){
   const old=c.zones[id]
   const n=increment(old.strain,g.zones[id].mode)
   if(n===old.strain)continue
   const z=c.zones[id]=conditions(n)
   if(z.protest&&!old.protest){
     c.stats.protests++
     note('Protesta vecinal. Desvíos y semáforos suman 18 min de viaje sin corredor.',id)
   }else if(!z.protest&&old.protest)note('Se despejó la protesta. Siguen los cruces sin semáforos.',id)
   if(z.signalLost!==old.signalLost)note(z.signalLost?'Se agotó el respaldo de antenas. Los chats pueden tardar 12 min.':'Se recuperó la señal de celular.',id)
   if(z.signals!==old.signals)note(z.signals?'Semáforos apagados. Viajes con 6 min extra. Podés abrir un corredor.':'Cruces despejados. El tránsito se normalizó.',id)
 }
 for(const [text,ids] of changes){
   const places=ids.length===city.zones.length?'Toda la ciudad':city.zones.filter(z=>ids.includes(z.id)).map(z=>z.name).join(', ')
   deliver(g,{kind:'system',from:'Guardia urbana',text:places+' · '+text,...(ids.length===1?{zone:ids[0]}:{})})
 }
 c.stats.peak=Math.max(c.stats.peak,activeZones(g))
 // Se conserva la hora de origen. Si vuelve la señal se vacía la cola en orden de redacción.
 c.queued=c.queued.filter(({due,zone,from,text,sentAt})=>{
   if(g.minute<due&&g.minute<story.duration&&signalDelay(g,zone))return true
   deliver(g,{kind:'neighbor',zone,from,text,sentAt})
   return false
 })
}

export function validCrisis(g:Game,city:City,story:Story){
 const c=g.crisis
 const whole=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 if(!c||!c.zones||Object.keys(c.zones).length!==city.zones.length||!Array.isArray(c.queued)||!c.stats)return false
 for(const {id} of city.zones){
  const z=c.zones[id]
  if(!z||!Number.isFinite(z.strain)||!whole(z.strain*2,Math.min(MAX_STRAIN,g.minute)*2))return false
  const actual=conditions(z.strain)
  if(z.signals!==actual.signals||z.protest!==actual.protest||z.signalLost!==actual.signalLost)return false
 }
 const s=c.stats
 if(!whole(s.protests,city.zones.length*g.minute)||!whole(s.delayed,story.events.length)
   ||!whole(s.corridors,1+Math.floor(g.minute/CORRIDOR))||!whole(s.peak,city.zones.length)||s.peak<activeZones(g))return false
 if(c.corridor!==undefined&&(!c.corridor||!s.corridors||!Object.hasOwn(c.zones,c.corridor.zone)
   ||!whole(c.corridor.until,Math.min(story.duration,g.minute+CORRIDOR))||c.corridor.until<=g.minute))return false
 const remaining=new Map<string,number>()
 const token=(at:number,zone:string,from:string,text:string)=>JSON.stringify([at,zone,from,text])
 for(const e of story.events)if(e.type==='message'&&e.kind==='neighbor'&&e.zone&&e.at<=g.minute){
   const k=token(e.at,e.zone,e.from,e.text)
   remaining.set(k,(remaining.get(k)??0)+1)
 }
 const take=(at:number,zone:string,from:string,text:string)=>{
   const k=token(at,zone,from,text)
   const n=remaining.get(k)??0
   if(n<1)return false
   remaining.set(k,n-1)
   return true
 }
 if(c.queued.length>s.delayed||g.finished&&c.queued.length)return false
 for(const q of c.queued){
   if(!q||!whole(q.sentAt,g.minute)||q.due!==q.sentAt+CELL_DELAY||q.due<=g.minute
     ||!signalDelay(g,q.zone)||!take(q.sentAt,q.zone,q.from,q.text))return false
 }
 let arrived=0
 for(const m of g.messages)if(m.sentAt!==undefined){
   if(m.kind!=='neighbor'||!m.zone||!whole(m.sentAt,m.minute-1)||m.minute-m.sentAt>CELL_DELAY||!take(m.sentAt,m.zone,m.from,m.text))return false
   arrived++
 }
 return arrived+c.queued.length===s.delayed
}
