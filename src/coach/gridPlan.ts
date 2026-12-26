import type { Bus, City, Command, Game, GridCommand, GridMetrics, Sector, createEngine } from '../core'
import { signed } from '../ui'

export type Board = { city:City; engine:ReturnType<typeof createEngine>; game:Game; selected?:string }
type Transfer = Extract<GridCommand,{type:'transfer'}>
type Supply = Extract<Command,{type:'mode'}>
export type GridOrder = GridCommand | Supply
type Station = GridMetrics['buses'][number]
type Cue = 'transfer'|'pair'|'next'|'group'|'stop'|'reset'|'cool'|'restore'|'limit'|'train'|'ok'
export type Plan = { cue:Cue; text:string; command?:GridOrder; then?:GridOrder }
const peak = (n:GridMetrics) => Math.max(...n.buses.map(b=>b.peak))
const pct = (n:number) => (n>1?Math.ceil(n*100):Math.round(n*100))+' %'
const firstHot = (n:GridMetrics) => n.buses.filter(b=>b.tripIn!==null).sort((a,b)=>a.tripIn!-b.tripIn!)[0]
const name = (n:GridMetrics,id:Bus) => n.buses.find(b=>b.id===id)!.name

// Las dos maniobras se pronostican en la MISMA pausa. La foto intermedia
// puede tener un exceso térmico, nunca puede empeorar el déficit de potencia.
function redistribute({engine:e,game:g,city}:Board,net:GridMetrics,hot:Station):Plan|undefined {
  const minimum=Math.min(0,e.metrics(g).margin)
  type Move = {cmd:Transfer; grid:GridMetrics}
  function moves(state:Game,from:Station,grid:GridMetrics,exclude?:string) {
    const list:Move[]=[]
    for (const zone of from.zones) {
      if (zone===exclude || state.zones[zone].mode==='off') continue
      for (const dest of grid.buses) {
        if (dest.tripped || dest.id===from.id) continue
        const cmd:Transfer={type:'transfer',zone,to:dest.id}
        const p=e.preview(state,cmd)
        if (!p.ok || p.margin<minimum) continue
        list.push({cmd,grid:e.grid(state,cmd)!})
      }
    }
    return list
  }
  // A igual máximo, preferir un reparto más uniforme de la carga.
  const cost=(m:Move)=>peak(m.grid)+.01*m.grid.buses.reduce((sum,b)=>sum+b.peak*b.peak,0)
  function best(options:Move[]){
    return options.filter(o=>peak(o.grid)<=1).sort((a,b)=>cost(a)-cost(b))[0]
  }
  const label=(cmd:Transfer)=>city.zones.find(z=>z.id===cmd.zone)!.name+' a '+name(net,cmd.to)
  const fromHot=moves(g,hot,net)
  const one=best(fromHot)
  if(one)return {
    command:one.cmd,cue:'transfer',
    text:'Pasá '+label(one.cmd)+'. La carga máxima quedaría en '+pct(peak(one.grid))+'.'
  }
  // Si hay solución de dos pasos, una de las órdenes tiene que salir de
  // la estación en peligro. No se adelanta el reloj ni se leen eventos.
  let pair:{first:Move;last:Move}|undefined
  for(const first of fromHot){
    const interim=e.order(g,first.cmd)
    const danger=firstHot(first.grid)
    if(!danger)continue
    const last=best(moves(interim,danger,first.grid,first.cmd.zone))
    if(last&&(!pair||cost(last)<cost(pair.last)))pair={first,last}
  }
  if(pair)return {
    cue:'pair',command:pair.first.cmd,then:pair.last.cmd,
    text:'En pausa, pasá '+label(pair.first.cmd)+' y después '+label(pair.last.cmd)+'. Queda en rojo hasta el segundo paso. Máximo final '+pct(peak(pair.last.grid))+'.'
  }
}

// Prioridad a hospital y agua. El pico de arranque ya está incluido en el
// pronóstico real, incluso si el grupo sólo cubre parte del sector.
export function recovery({engine:e,game:g,city,selected}:Board,allowTransfer=false){
  const candidates=city.zones.filter(z=>!g.zones[z.id].fault&&g.zones[z.id].mode!=='full')
  const out=candidates.filter(z=>z.service&&g.zones[z.id].mode==='off').length
  const priority=(z:Sector)=>{
    if(z.service)return (g.zones[z.id].mode==='off'?0:2)+(z.service==='hospital'?0:1)
    if(g.pledge?.status==='pending'&&g.pledge.zone===z.id)return 4
    return z.id===selected?5:6
  }
  candidates.sort((a,b)=>priority(a)-priority(b)||g.zones[b.id].outage-g.zones[a.id].outage)
  const net=e.grid(g)
  const margin=e.metrics(g).margin
  for (const z of candidates){
    const modes:('limited'|'full')[]=z.service&&out>1 ? ['limited','full'] : ['full','limited']
    for(const mode of modes){
      const cmd:Supply={type:'mode',zone:z.id,mode}
      const p=e.preview(g,cmd)
      if(!p.ok||p.margin<0)continue
      const branch=net?.buses.find(b=>b.zones.includes(z.id))
      if(!branch||branch.flow+margin-p.margin<=Math.min(branch.line.rating,branch.transformer.rating))
        return {z,mode,p,cmd}
      if(!allowTransfer||!net)continue
      for(const b of net.buses){
        if(b.id===branch.id||b.tripped)continue
        const first:Transfer={type:'transfer',zone:z.id,to:b.id}
        const move=e.preview(g,first)
        if(!move.ok||move.margin<0)continue
        const interim=e.order(g,first)
        const next=e.preview(interim,cmd)
        if(next.ok&&next.margin>=0&&peak(e.grid(e.order(interim,cmd))!)<=1)
          return {z,mode,p:next,cmd,first}
      }
    }
  }
}

function relieve({engine:e,game:g,city}:Board,hot?:Station):Plan|undefined {
  const margin=e.metrics(g).margin
  const candidates=city.zones.flatMap(z=>{
    if(hot&&!hot.zones.includes(z.id)||g.zones[z.id].mode!=='full')return []
    const command:Supply={type:'mode',zone:z.id,mode:'limited'}
    const p=e.preview(g,command)
    if(!p.ok||p.margin<=margin)return []
    const after=e.grid(e.order(g,command))!
    const pressure=hot?after.buses.find(b=>b.id===hot.id)!.peak:0
    return [{z,command,pressure,p}]
  }).sort((a,b)=>Number(!!a.z.service)-Number(!!b.z.service)||a.pressure-b.pressure||b.p.margin-a.p.margin)
  const pick=candidates[0]
  if(!pick)return
  return {
    cue:'limit',command:pick.command,
    text:'Limitá '+pick.z.name+' al 50 %. '+(hot?hot.name+' quedaría al '+pct(pick.pressure)+'. ':'')+'Margen previsto '+signed(pick.p.margin)+' MW.'
  }
}

export function gridPlan(ctx:Board):Plan|undefined {
  const {engine:e,game:g,city}=ctx
  if(!g.grid||g.finished||g.decision)return
  const net=e.grid(g)!
  const margin=e.metrics(g).margin
  const ready=net.buses.find(b=>b.tripped&&!b.coolIn)
  if(ready)return {cue:'reset',command:{type:'resetGrid',station:ready.id},
    text:'Rearmá '+ready.name+'. Ya se enfrió. Después revisá dónde quedó cada sector.'}
  const hot=firstHot(net)
  if(hot){
    const transfer=redistribute(ctx,net,hot)
    if(transfer)return transfer
    const cmd:GridCommand={type:'generator',at:hot.id}
    const p=e.preview(g,cmd)
    if(p.ok&&p.margin>=Math.min(0,margin)){
      const after=e.grid(g,cmd)!
      const b=after.buses.find(st=>st.id===hot.id)!
      if(b.peak<hot.peak&&peak(after)<peak(net))
        return {cue:'group',command:cmd,text:(g.grid.generator?'Trasladá':'Activá')+' el grupo en '+hot.name+'. Bajaría al '+pct(b.peak)+'. Tenés '+g.grid.fuel+' min de combustible.'}
    }
    const reduced=relieve(ctx,hot)
    if(reduced)return reduced
    return {cue:'limit',text:'Todavía se calienta '+hot.name+'. Volvé al mapa y revisá el suministro de '+hot.zones.map(id=>city.zones.find(z=>z.id===id)!.name).join(', ')+'.'}
  }
  if(margin<0)return relieve(ctx)??{cue:'limit',text:'Falta potencia. Volvé al mapa para comparar sectores y reserva.'}
  const waiting=net.buses.filter(b=>b.coolIn).sort((a,b)=>a.coolIn-b.coolIn)[0]
  if(waiting)return {cue:'cool',text:'Cerrá el diagrama y reanudá el reloj. '+waiting.name+' se enfría en '+waiting.coolIn+' min. Después podrás rearmarla.'}
  if(g.blackout&&net.upstream===0&&!g.grid.generator&&g.grid.fuel){
    for(const z of city.zones.filter(z=>z.service).sort((a,b)=>Number(a.service==='water')-Number(b.service==='water'))){
      const at=g.grid.routes[z.id]
      const command:GridCommand={type:'generator',at}
      if(!e.preview(g,command).ok)continue
      const interim=e.order(g,command)
      const after=e.preview(interim,{type:'mode',zone:z.id,mode:'limited'})
      if(after.ok&&after.margin>=0)return {cue:'group',command,text:'Activá el grupo en '+name(net,at)+' para alimentar '+z.name+' al 50 %. Tenés '+g.grid.fuel+' min de combustible.'}
    }
  }
  const restore=recovery(ctx)??recovery(ctx,true)
  if(restore){
    const {z,mode,cmd,first,p}=restore
    const amount=mode==='full'?'a pleno':'al 50 %'
    if(first)return {cue:'transfer',command:first,then:cmd,
      text:'Pasá '+z.name+' a '+name(net,first.to)+' para que el arranque entre sin sobrecarga. Después devolvé la luz '+amount+'.'}
    return {cue:'restore',command:cmd,text:'Devolvé la luz en '+z.name+' '+amount+'. Con el arranque quedarían '+signed(p.margin)+' MW de margen.'}
  }
  // El reloj y la meta de cobertura están en Misión. Se consulta el estado
  // actual, sin usar la hora de la próxima falla ni el próximo cupo.
  const m=e.metrics(g)
  const toast=g.storyId==='navidad'&&m.time>='23:40'&&m.time<'24:00'
  if(toast&&m.coverage<90&&!g.grid.generator&&g.grid.fuel>=60-Number(m.time.slice(3))){
    const groups=net.buses.flatMap(b=>{
      const command:GridCommand={type:'generator',at:b.id}
      const p=e.preview(g,command)
      if(!p.ok||p.margin<=margin)return []
      const after=e.order(g,command)
      const next=recovery({...ctx,game:after})
      if(!next)return []
      return [{command,station:b.name,room:p.margin,zone:next.z.name}]
    }).sort((a,b)=>b.room-a.room)
    if(groups.length){
      const opt=groups[0]
      return {cue:'group',command:opt.command,text:'Falta para el 90 % del brindis. Activá el grupo en '+opt.station+' para recuperar servicio en '+opt.zone+'. Tenés '+g.grid.fuel+' min de combustible.'}
    }
  }
  if(g.grid.generator&&net.upstream>0&&!toast){
    const stop:GridCommand={type:'generator',at:null}
    const p=e.preview(g,stop)
    if(p.ok&&p.margin>=0&&peak(e.grid(g,stop)!)<=1)
      return {cue:'stop',command:stop,text:'Apagá el grupo en '+name(net,g.grid.generator)+' para ahorrar combustible. Quedarían '+signed(p.margin)+' MW de margen.'}
  }
}

export function sameOrder(a:GridOrder|undefined,b:Command) {
  if(!a)return false
  switch(a.type){
    case 'transfer':return b.type===a.type&&a.zone===b.zone&&a.to===b.to
    case 'generator':return b.type===a.type&&a.at===b.at
    case 'resetGrid':return b.type===a.type&&a.station===b.station
    case 'mode':return b.type===a.type&&a.zone===b.zone&&a.mode===b.mode
  }
}
