import {createEngine, type Game, type Story, type City} from './core'
import {episodes,prepareEpisode,type Difficulty} from './content'
import {storageRead,storageWrite} from './ui'
import {tucumanTeams} from './core/tucumanTeams'
import {scripts as familyStories} from './family/scripts'
import {claimFor,handover,neighbors} from './content/tucuman/relevo'
import {familyMemory} from './content/tucuman/familia'
import {mobileTeam} from './content/tucuman/blackout'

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
  starTarget?:Story['starTarget']
  extra?:boolean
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
  radioRead?:number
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
type Division=Pick<Run,'difficulty'|'advanced'>
// Las marcas antiguas no registraban la categoría. Conservamos su álbum aparte.
export const starsKey=(i:number,division?:Division)=>'stars.'+slot(i)+(division?'.'+division.difficulty+(division.advanced?'.grid':'.basic'):'')
export function bestStars(i:number,division?:Division){
  const value=Number(storageRead(starsKey(i,division)))
  return Number.isInteger(value)&&value>=0&&value<=3 ? value : 0
}
function validSummary(s:SummerRecord){
  return !!s&&(s.extra===undefined||typeof s.extra==='boolean')&&typeof s.worstZone==='string'&&Number.isInteger(s.stars)&&s.stars>=0&&s.stars<=3
    &&(s.starTarget===undefined||s.starTarget===83||s.starTarget===85)
    &&[s.offline,s.homeOutage,s.yerbaOutage,s.hospitalMinutes,s.trips,s.waterMinutes,s.trust].every(n=>Number.isFinite(n)&&n>=0)
    &&s.trust<=100&&(s.familyTrust===undefined||Number.isFinite(s.familyTrust)&&s.familyTrust>=0&&s.familyTrust<=100)
}
export function validHandoff(item:HandOff|null,chapter:number):item is HandOff{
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
export function variantOf(run:Run):Run{
 const seed=randomSeed()
 return {...run,seed:seed!==run.seed?seed:seed===999999?100000:seed+1}
}
export function validRun(r:Run,chapter:number){
 return !!r&&r.chapter===chapter&&Number.isInteger(chapter)&&!!episodes[chapter]&&Number.isInteger(r.seed)&&r.seed>=1&&r.seed<=999999
  &&typeof r.difficulty==='string'&&Object.hasOwn(labels,r.difficulty)&&typeof r.advanced==='boolean'
  &&(r.handoff===undefined||validHandoff(r.handoff,chapter-1))
  &&(r.classic===undefined||r.classic===true&&chapter===0&&!r.advanced)
}
export function readSaved(chapter:number):Saved|undefined{
 const saved=parse(storageRead(key(chapter)))
 if(saved&&validRun(saved.run,chapter)&&typeof saved.raw==='string'&&Number.isSafeInteger(saved.readId)&&saved.readId>=0
   &&(saved.radioRead===undefined||Number.isSafeInteger(saved.radioRead)&&saved.radioRead>=0))return saved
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
 const recent=last&&validRun(last,last.chapter)?last:undefined
 let chapter:number=explicit>=0?explicit:recent?.chapter??0
 const saved=readSaved(chapter)
 if(saved)return saved.run
 if(explicit<0&&recent&&completed(chapter)){
   const next=chapter+1
   const pending=episodes.findIndex((_,i)=>!!readSaved(i)||!completed(i))
   chapter=episodes[next]?next:pending>=0?pending:chapter
   const nextSave=readSaved(chapter)
   if(nextSave)return nextSave.run
 }
 const prefs=parse(storageRead('campaign.settings'))
 return newRun(chapter,prefs&&Object.hasOwn(labels,prefs.difficulty)?prefs.difficulty:recent?.difficulty??'normal',prefs?prefs.advanced===true:recent?.advanced??false)
}

export {claimFor}

export function legacy(r:Run){
 if(r.handoff&&episodes[r.chapter]?.city.id==='tucuman')return handover(r.handoff)
}

export function effectText(run:Run){
 const effect=legacy(run)
 if(!effect)return ''
 return [[effect.trust,'confianza'],[effect.water,'agua'],[effect.hospital,'hospital'],[effect.trip,'min de viaje']]
 .filter(([n])=>n).map(([n,label])=>(Number(n)>0?'+':'')+n+' '+label).join(' · ')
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
      text:neighbors(run.handoff!)}]}
 }
 const local=city.id==='tucuman'&&!run.classic
 if(local&&!run.advanced&&story.id==='blackout')story=mobileTeam(story,run.seed)
 const claim=local?claimFor(story.id,run.seed):undefined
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
     const previous=run.handoff
     const text=previous&&familyMemory(previous.episode,previous.summary?.familyTrust)
     if(g.family&&text)g.family.entries.push({at:0,received:0,from:'mama',text})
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
