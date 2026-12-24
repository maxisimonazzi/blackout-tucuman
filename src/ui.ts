import type {Game, Weather,Mode} from './core'
export type Layer='grid'|'crew'|'places'
export const temps:Record<Weather,string>={sun:'Calor extremo',cloud:'Nublado',rain:'Lluvia',storm:'Tormenta',clear:'Despejado'}
export const modes:Record<Mode,string>={full:'Pleno',limited:'Limitado',off:'Sin luz'}
export const roundMW=(x:number)=>Math.round(x)
export const decimal=(x:number)=>x.toFixed(1).replace('.',',')
export const signed=(x:number)=>(x>0?'+':'')+decimal(x)
export const count=(x:number)=>Math.round(x).toLocaleString('es-AR')
export const duration=(x:number)=>Math.round(x)<60?Math.round(x)+' min':Math.floor(Math.round(x)/60)+' h '+String(Math.round(x)%60).padStart(2,'0')+' min'
export const zoneMode=(g:Game,id:string)=>g.zones[id].fault?g.crews.some(c=>c.zone===id)?'En reparación':'Avería':modes[g.zones[id].mode]
export function storageRead(k:string){try{return localStorage.getItem('blackout.'+k)}catch{return null}}
export function storageWrite(k:string,value:string|null){
 try{
   if(value===null) localStorage.removeItem('blackout.'+k)
   else localStorage.setItem('blackout.'+k,value)
   return true
 }catch{return false}
}
