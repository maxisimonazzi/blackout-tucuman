import spoken from './spoken.json'
import type { Card } from './guide'

export type Cue = keyof typeof spoken
export type Situation = {target:string,step?:number,response?:Cue,advice?:string,followUp?:boolean}

/** Una indicación oral acompaña al control visible. Los MW y el tiempo quedan en la ficha en vivo. */
export function forCard({target,step,response,advice='',followUp}:Situation):Cue|undefined{
  if(response)return response
  if(target==='.ops .plain.back')return followUp&&advice.startsWith('deficit:')?'again':'back'
  if(target==='.tk-head .plain'||target.includes('vero-layer="grid'))return 'route'
  if(step){
    if(step===4)return target.includes('vero-mode')?'preview':undefined
    if(target.includes('vero-help'))return 'clock-red'
    if(target.includes('vero-clock'))return 'clock'
    if(target.includes('vero-zone'))return 'zone'
    if(step===1)return 'mission'
    if(step===2)return 'energy'
    return 'back'
  }
  const [action]=advice.split(':')
  if(target.includes('vero-mode'))return action==='restore'?(target.includes('full')?'full':'partial'):'limit'
  if(target.includes('vero-zone')){
    if(action==='deficit')return 'deficit'
    if(action==='restore')return 'restore'
    if(action==='dispatch')return 'fault'
    if(action==='inspect')return 'zone'
    return 'zone'
  }
  if(target.includes('data-quick'))return target.includes('dispatch')?'dispatch':'inspect'
  if(target.includes('data-generation'))return action==='isolated'?'no-link':action==='reserve'?'reserve':'discover-energy'
  if(target.includes('data-mission'))return 'discover-mission'
  if(target.includes('vero-clock'))return 'resume'
  if(target.includes('wiring')){
    if(action==='heat')return 'heat'
    if(action==='fuel')return 'fuel'
    if(action==='reset')return 'reset'
    if(action==='isolated')return 'isolated'
    return 'grid'
  }
  if(target.includes('phone-toggle'))return 'phone'
  if(target.includes('urban')||target.includes('ur-quick'))return 'urban'
  if(target.includes('list')||target.includes('Sectores'))return 'list'
  if(target.includes('crew'))return action==='working'?'working':action==='busy'?'busy':'crews'
}

export function cueFor(card:Card|undefined,advice:string|undefined,followUp=false){
  return card?forCard({...card,response:card.cue,advice,followUp}):undefined
}

export function sequence(){
  const alternate:Partial<Record<Cue,Cue[]>>={
    deficit:['deficit','deficit2','deficit3'],limit:['limit','limit2'],
    fault:['fault','fault2'],phone:['phone','phone2'],restore:['restore','restore2'],
    recovered:['recovered','recovered2'],clock:['clock','resume'],
  }
  const turns=new Map<Cue,number>()
  return (name:Cue)=>{
    const options=alternate[name]
    if(!options)return name
    const i=turns.get(name)??0
    turns.set(name,i+1)
    return options[i%options.length]
  }
}

export function isCue(key:string):key is Cue{return Object.hasOwn(spoken,key)}
export function emergency(key:string){return /^(heat:|deficit:|reserve:)/.test(key)}
