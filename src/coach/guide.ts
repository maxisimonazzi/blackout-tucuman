import type { City, Game, Metrics, Preview, Command } from '../core'
import type { Layer } from '../ui'
import { decimal, signed } from '../ui'
import type { Advice, Focus } from './advice'
import type { Cue } from './narration'

export type Indicator = { target:string; title:string; text:string; action?:string }
export type Card = Indicator & { kind:'tour'|'hint'|'live'; step?:number; total?:number; cue?:Cue }
export type Stage = 'mission'|'energy'|'zone'|'preview'|'back'|'clock'
export const stages:Stage[]=['mission','energy','zone','preview','back','clock']

type Board = {
  city:City; game:Game; metrics:Metrics; selected:string; layer:Layer
  preview:(cmd:Command)=>Preview
}
const zoneButton=(id:string)=>'[data-vero-zone="'+id+'"]'
const modeButton=(mode:string)=>'[data-vero-mode="'+mode+'"]'
const back='.ops .plain.back'
const clock='[data-vero-clock]'
const gridLayer='[data-vero-layer="grid"]'

function toBoard(b:Board,title='Volvé al mapa',result=''):Indicator|undefined {
  if(b.selected)return {target:back,title,text:result+'Tocá «Tablero» en la ficha del sector para seguir.'}
  if(b.layer==='crew')return {target:'.tk-head .plain',title,text:result+'Cerrá Cuadrillas con la cruz para volver a la red.'}
  if(b.layer==='places')return {target:gridLayer,title,text:result+'Tocá «Red eléctrica» para ver los sectores.'}
}

function target(f:Focus,b:Board):string {
  switch(f.kind){
    case 'zone':return f.zone===b.selected&&f.mode ? modeButton(f.mode) : zoneButton(f.zone)
    case 'dispatch':
    case 'inspect':return f.zone===b.selected?'[data-quick="'+f.kind+'"]':zoneButton(f.zone)
    case 'crews':return '[data-vero-layer="crew"]'
    case 'energy':return '[data-generation]'
    case 'mission':return '[data-mission]'
    case 'grid':return '.gamebar .wiring'
    case 'phone':return '.gamebar .phone-toggle'
    case 'urban':return '[data-vero-urban]'
    case 'list':return '[data-vero-list]'
    case 'resume':return clock
  }
}

// El gesto sugerido tiene que existir en la vista actual. En celular la ficha
// de un sector reemplaza la barra de misión y los controles de las capas.
export function guideAdvice(b:Board,a:Advice):Indicator {
  const f=a.focus
  if(!['grid','phone','resume'].includes(f.kind)&&!('zone' in f&&f.zone===b.selected)){
    const route=toBoard(b,a.title)
    if(route)return route
  }
  return {target:target(f,b),title:a.title,text:a.text}
}

export function exampleZone(b:Board,next?:Advice) {
  const focus=next?.focus
  if(focus&&'zone' in focus)return focus.zone
  if(b.game.blackout&&b.metrics.available===0)return 'norte'
  return b.city.zones.find(z=>z.id==='centro'&&!b.game.zones[z.id].fault)?.id ??
    b.city.zones.find(z=>!b.game.zones[z.id].fault)?.id ?? b.city.zones[0].id
}

export function tourStep(stage:Stage,b:Board,zone:string,lastChange:string):Card {
  const {selected,metrics:m,game:g}=b
  const name=b.city.zones.find(z=>z.id===zone)?.name
  const status=g.zones[zone]
  function instruction():Indicator {
    if(stage==='clock'){
      if(m.margin<0)return {target:'[data-vero-help]',title:'Primero recuperemos el margen',
        text:'Todavía faltan '+decimal(-m.margin)+' MW. Tocá mi cara o apretá H y lo resolvemos en pausa.'}
      return {target:clock,title:'Te dejo la guardia',
        text:'Tocá ▶ para arrancar. Podés pausar con Espacio y pedirme una pista tocando mi cara o con H.'}
    }
    if(stage==='back')return toBoard(b,lastChange?'Así cambió el margen':'Volvamos al mapa',
      lastChange?lastChange+' ':'') ?? {target:clock,title:'Ya casi estamos',text:'Tocá ▶ para continuar.'}
    if(stage!=='preview'||zone!==selected){
      const route=toBoard(b)
      if(route)return route
    }
    switch(stage){
      case 'mission':return {target:'[data-mission]',title:'¡Buen turno! Soy Vero',
        text:'Estamos en pausa. Tocá «Misión» para ver qué tenés que lograr hoy. Después volvé al tablero.'}
      case 'energy':return {target:'[data-generation]',title:'¿De dónde viene la luz?',
        text:g.sources?.hydro?'Abrí «Energía» para revisar el refuerzo que pediste. Después cerrá con la cruz.':
          'Abrí «Energía» para ver las centrales y la reserva. Mirar no gasta el cupo. Cerrá con la cruz.'}
      case 'zone':return {target:zoneButton(zone),title:'Elegí un sector',
        text:'Tocá el cartel de '+name+' en el mapa. Ahí podés ver el consumo y decidir cuánta luz darle.'}
      case 'preview':{
        const action='Ya lo vi'
        if(status.fault)return {title:'Acá hace falta una cuadrilla',target:'.ops .fault-box h4',
          text:'Hay una avería. En esta ficha podés comparar los móviles y enviarlos. Cuando terminen, te toca reconectar.',action}
        const mode=status.mode==='limited'?'full':'limited'
        const p=b.preview({type:'mode',zone,mode})
        if(!p.ok)return {title:'Todavía no se puede conectar',target:'.ops .margin',
          text:p.reason+' Mirá el margen antes de devolver la luz.',action}
        const label=mode==='full'?'Pleno':'Limitar al 50 %'
        const amount=p.margin-m.margin
        const change=amount>0?'liberarías '+decimal(amount)+' MW':amount<0?'usarías '+decimal(-amount)+' MW de margen':'el margen no cambiaría'
        return {target:modeButton(mode),title:'Mirá la previsión',
          text:'Con «'+label+'» '+change+'. '+(p.margin<0?'Quedaría déficit. ':'')+'Para seguir sin dar la orden, tocá «Ya lo vi».',action}
      }
    }
  }
  return {...instruction(),kind:'tour',step:stages.indexOf(stage)+1,total:stages.length}
}

export function marginChange(old:number,now:number) {
  return 'Pasaste de '+signed(old)+' a '+signed(now)+' MW.'
}
