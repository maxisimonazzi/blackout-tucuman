import {createEngine, type ClaimSpec, type Game, type Story, type City} from './core'
import {episodes,prepareEpisode,type Difficulty} from './content'
import {storageRead,storageWrite} from './ui'
import {tucumanTeams} from './core/tucumanTeams'
import {scripts as familyStories} from './family/scripts'

export interface HandOff {
  episode:string
  score:number
  choices:Record<string,string>
  helped:boolean
  pledge?:'kept'|'missed'
  classic?:boolean
  summary?: SummerRecord
}
export interface SummerRecord {
  stars:number
  offline:number
  homeOutage:number
  yerbaOutage:number
  worstZone:string
  hospitalMinutes:number
  trips:number
  familyTrust?:number
  waterMinutes:number
  trust:number
}
export interface Run {
  chapter:number
  seed:number
  difficulty:Difficulty
  advanced:boolean
  handoff?:HandOff
  classic?:boolean
}
export interface Saved {
  run:Run
  raw:string
  readId:number
}
export type Playback = {run:Run; resume:boolean; start:boolean}
export const labels:Record<Difficulty,string>={tranquila:'Tranquila',normal:'Normal',brava:'Brava'}
export const numberOf=(i:number)=>String(i+1).padStart(2,'0')
const clamp=(v:number)=>Math.min(100,Math.max(0,v))
const storyId=(i:number)=>episodes[i].story.id
const slot=(i:number)=>episodes[i].city.id+'.'+storyId(i)
export const key=(i:number)=>'campaign.v2.'+slot(i)
export const bestKey=(r:Run)=>'best.'+slot(r.chapter)+(r.classic?'':'.'+r.difficulty+(r.advanced?'.grid':'.basic'))
const parse=(str:string|null)=>{try{return str?JSON.parse(str):null}catch{return null}}
export const randomSeed=()=>Math.floor(Math.random()*900000)+100000
export const recordKey=(i:number)=>'report.'+slot(i)
export const starsKey=(i:number)=>'stars.'+slot(i)
export function bestStars(i:number){
  const value=Number(storageRead(starsKey(i)))
  return Number.isInteger(value)&&value>=0&&value<=3 ? value : 0
}
function validSummary(s:SummerRecord){
  return !!s&&typeof s.worstZone==='string'&&Number.isInteger(s.stars)&&s.stars>=0&&s.stars<=3
    &&[s.offline,s.homeOutage,s.yerbaOutage,s.hospitalMinutes,s.trips,s.waterMinutes,s.trust].every(n=>Number.isFinite(n)&&n>=0)
    &&s.trust<=100&&(s.familyTrust===undefined||Number.isFinite(s.familyTrust)&&s.familyTrust>=0&&s.familyTrust<=100)
}
function validHandoff(item:HandOff|null,chapter:number):item is HandOff{
  return !!item&&!!episodes[chapter]&&item.episode===storyId(chapter)&&Number.isInteger(item.score)&&item.score>=0&&item.score<=100
    &&(item.summary===undefined||validSummary(item.summary))
    &&(item.pledge===undefined||item.pledge==='kept'||item.pledge==='missed')
    &&(item.classic===undefined||chapter===0&&item.classic===true)
    &&typeof item.helped==='boolean'&&!!item.choices&&typeof item.choices==='object'&&!Array.isArray(item.choices)
    &&Object.values(item.choices).every(c=>typeof c==='string')
}
export function completed(i:number):HandOff|undefined{
  if(!episodes[i])return
  const record=parse(storageRead(recordKey(i)))
  if(validHandoff(record,i))return record
}
export function newRun(chapter:number,difficulty:Difficulty='normal',advanced=false,seed=randomSeed()):Run{
  const handoff=completed(chapter-1)
  return {chapter,difficulty,advanced,seed,...(handoff?{handoff}:{})}
}
export function validRun(r:Run,chapter:number){
 return !!r&&r.chapter===chapter&&Number.isInteger(chapter)&&!!episodes[chapter]&&Number.isInteger(r.seed)&&r.seed>=1&&r.seed<=999999
  &&typeof r.difficulty==='string'&&Object.hasOwn(labels,r.difficulty)&&typeof r.advanced==='boolean'
  &&(r.handoff===undefined||validHandoff(r.handoff,chapter-1))
  &&(r.classic===undefined||r.classic===true&&chapter===0&&!r.advanced)
}
export function readSaved(chapter:number):Saved|undefined{
 const saved=parse(storageRead(key(chapter)))
 if(saved&&validRun(saved.run,chapter)&&typeof saved.raw==='string'&&Number.isSafeInteger(saved.readId)&&saved.readId>=0)return saved
 // La edición de una guardia usaba directamente el JSON del motor.
 const raw=chapter===0&&storageRead(slot(0))
 if(raw)return {run:{chapter:0,difficulty:'normal',advanced:false,seed:1,classic:true},raw,readId:0}
}
export function forgetSave(chapter:number){
 storageWrite(key(chapter),null)
 if(chapter===0)storageWrite(slot(0),null)
}
export function initialRun():Run{
 const q=new URLSearchParams(location.search)
 const explicit=episodes.findIndex(p=>p.story.id===q.get('episodio'))
 const last=parse(storageRead('recent'))
 const chapter=explicit>=0?explicit:last&&validRun(last,last.chapter)?last.chapter:0
 const saved=readSaved(chapter)
 if(saved)return saved.run
 const prefs=parse(storageRead('campaign.settings'))
 return newRun(chapter,prefs&&Object.hasOwn(labels,prefs.difficulty)?prefs.difficulty:'normal',prefs?.advanced===true)
}

interface LegacyEffect {text:string;trust?:number;water?:number;hospital?:number;trip?:number}
const after:Record<string,(c:Record<string,string>)=>LegacyEffect>={
 'guardia-diciembre':c=>c.madrugada==='clubes'?
  {text:'Los clubes volvieron a prestar los salones para la cena. Las familias ya conocen a los delegados.',trust:8}:
  {text:'El camión de anoche dejó dos cisternas en reserva. Arrancás con los tanques casi llenos.',water:14},
 navidad:c=>c.plaza==='salones'?
  {text:'Los clubes prestaron sus radios a los refugios. Las cuadrillas ya tienen ubicados los accesos.',trip:-3}:
  {text:'Los generadores que reservaste en Navidad llegaron a la guardia. Lili te manda las gracias.',hospital:5,trust:3},
 cerro:c=>c.refugio==='escuela'?
  {text:'Desde la escuela del pie del cerro organizaron un puesto de encuentro para la salida del clásico.',trust:9}:
  {text:'El combustible que guardaste para Lili permite prestar un móvil al operativo del partido.',trip:-3},
 clasico:c=>c.salida==='colectivos'?
  {text:'Los choferes que ayudaron a desconcentrar la cancha les marcaron los desvíos a los equipos de guardia.',trip:-4}:
  {text:'Los puestos de hidratación dejaron agua en los centros vecinales. El Oeste arranca con más reserva.',water:13,trust:2},
 madrugada:c=>c.silencio==='corregir'?
  {text:'Por reconocer los reclamos pendientes, los vecinos confían en tu parte. Beto tiene una lista de las cuadras que faltan.',trust:12}:
  {text:'Los móviles que reservaste están listos para salir. Todavía hay vecinos esperando la rectificación.',trip:-4,trust:-3},
}
export function legacy(r:Run){
 const h=r.handoff
 if(!h)return
 const base=after[h.episode]?.(h.choices)
 if(!base)return
 const social=h.classic?0:h.helped?4:-3
 return {...base,trust:(base.trust??0)+social,social}
}
export function effectText(run:Run){
 const effect=legacy(run)
 if(!effect)return ''
 return [[effect.trust,'confianza'],[effect.water,'agua'],[effect.hospital,'hospital'],[effect.trip,'min de viaje']]
 .filter(([n])=>n).map(([n,label])=>(Number(n)>0?'+':'')+n+' '+label).join(' · ')
}

const complaints:Record<string,[number,string,string,string]>={
 'guardia-diciembre':[755,'sur','Beto · Sur','Me dicen que ya volvió. ¿Dónde, chango? Cruzando la calle está prendido hasta el arbolito. De este lado seguimos con la linterna.'],
 navidad:[360,'centro','Marta · Centro','Feliz Navidad, che. Desde la puerta de la galería veo los balcones prendidos. En los negocios de esta cuadra no arranca ni una heladera.'],
 cerro:[342,'marcos','Rocío · Marcos Paz','¿Me escuchás? En la plaza ya están prendidas las farolas, pero acá cerca de Anzorena seguimos sin luz. ¿Nos tenés anotados?'],
 clasico:[296,'norte','Nico · Norte','Salió la gente del Monumental. Se ven las luces desde acá, pero en nuestra cuadra ni se distingue el número de las casas.'],
 madrugada:[205,'oeste','Lili · Enfermería','Me pasaron otra dirección por la Mate de Luna. La vereda de la parada sigue apagada. Recién dijeron por radio que estaba todo bien.'],
 blackout:[475,'sur','Beto · Sur','¿Te acordás de la cuadra del arbolito? Acabo de cruzar a pedir señal. Acá dicen que volvió en todo el Sur. En casa, nada.'],
}
export function claimFor(id:string,seed:number):ClaimSpec|undefined{
 const item=complaints[id]
 if(!item)return
 const [at,zone,from,text]=item
 const n=(seed*3253+at*11)%997
 return {at,zone,from,text,real:n<710,repair:17+n%19}
}
export function scenario(run:Run){
 const pack=run.classic?{...episodes[run.chapter],forecast:[]}:prepareEpisode(run.chapter,run.seed,run.difficulty)
 const effect=legacy(run)
 let city:City=pack.city
 let story:Story=pack.story
 if(effect){
   if(effect.trip)city={...city,zones:city.zones.map(z=>({...z,travel:Math.max(1,z.travel+effect.trip!)}))}
   story={...story,events:[...story.events,
     {at:0,type:'message',kind:'system',from:'Libro de guardia',text:effect.text+' '+effectText(run)+'.'},
     {at:Math.min(7,story.duration-1),type:'message',kind:'neighbor',from:'Red de vecinos',
      text:run.handoff?.classic?'Ya tenemos anotado el número de la guardia. Cualquier cosa les avisamos.':
        run.handoff?.helped?'La vez pasada mandaron a revisar hasta la última cuadra. Gracias por escucharnos.':'La cuadra del turno anterior quedó en la lista. Esta vez avisen antes de dar todo por resuelto.'}]}
 }
 const claim=run.classic?undefined:claimFor(story.id,run.seed)
 const local=city.id==='tucuman'&&!run.classic
 const engine=createEngine(city,story,{
   advanced:run.advanced,claim,blackout:story.id==='blackout',
   sources:local,urban:local,family:local&&Object.hasOwn(familyStories,story.id),
   teams:local?tucumanTeams:undefined,
 })
 function fresh():Game{
   const g=engine.createGame()
   if(effect){
     g.water=clamp(g.water+(effect.water??0))
     g.hospital=clamp(g.hospital+(effect.hospital??0))
     g.trust=clamp(g.trust+effect.trust)
   }
   return g
 }
 return {city,story,forecast:pack.forecast,engine,fresh,claim}
}
export function finishRecord(game:Game,score:number,classic=false,summary?:SummerRecord):HandOff{
 const result=game.pledge?.status
 return {
   episode:game.storyId,score,choices:{...game.choices},helped:['fixed','clear'].includes(game.claim?.status??''),
   ...(summary?{summary}:{}),
   ...(result==='kept'||result==='missed'?{pledge:result}:{}),...(classic?{classic:true}:{})
 }
}
