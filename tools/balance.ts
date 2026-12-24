/** Jugador de referencia que solo conoce el estado público. Ejecutar con npm run balance. */
import { scenario, finishRecord, type Run, type HandOff } from '../src/campaign'
import { mission, starsFor, summerRecord } from '../src/missions'
import { episodes } from '../src/content'
import type { Command } from '../src/core'

function shift(run:Run,active:boolean) {
  const {engine:e,fresh,city,story}=scenario(run)
  let g=fresh()
  const order=(command:Command)=>{if(e.preview(g,command).ok)g=e.order(g,command)}
  const ids=city.zones.map(z=>z.id)
  const residential=ids.filter(id=>id!=='norte'&&id!=='oeste')
  let dark=0, minHospital=100, marginAtToast=0
  const cooling=new Set<string>()
  while(!g.finished){
    if(g.decision){
      const d=g.decision
      const selected=d.options.find(o=>o.id==='reserva'||o.id==='galerias'||o.id==='sala'||o.id==='servicios')??d.options[0]
      order({type:'choice',id:selected.id})
    }
    if(active){
      const priority=['norte','oeste',...residential.slice().sort((a,b)=>g.zones[b].outage-g.zones[a].outage)]
      for(const zone of priority){
        if(!g.zones[zone].fault||g.crews.some(c=>c.zone===zone))continue
        order({type:'dispatch',zone})
      }
      if(g.claim?.status==='pending')order({type:'inspect'})
      if(g.minute%4===0||e.metrics(g).margin<0){
        for(const bus of e.grid(g)?.buses??[]){
          if(bus.tripped){if(!bus.coolIn)order({type:'resetGrid',station:bus.id});continue}
          if(Math.max(bus.line.heat,bus.transformer.heat)<30)cooling.delete(bus.id)
          if(bus.tripIn!==null&&bus.tripIn<=12){
            cooling.add(bus.id)
            const zone=priority.slice().reverse().find(id=>bus.zones.includes(id)&&g.zones[id].mode!=='off')
            if(zone)order({type:'mode',zone,mode:g.zones[zone].mode==='full'?'limited':'off'})
          }
        }
        const toast=run.chapter===1&&g.minute>=342&&g.minute<360
        const ordered=toast?['sur','norte','oeste','centro','yerba','marcos','este']:priority
        for(const mode of ['limited','off'] as const)for(const zone of ordered.slice().reverse()){
          if(e.metrics(g).margin>=0)break
          if(g.zones[zone].mode!=='off'&&g.zones[zone].mode!==mode)order({type:'mode',zone,mode})
        }
        for(const zone of ordered){
          if(g.grid&&cooling.has(g.grid.routes[zone]))continue
          for(const mode of ['full','limited'] as const){
            if(g.zones[zone].mode==='full'||g.zones[zone].mode===mode)continue
            const cmd={type:'mode',zone,mode} as const
            const p=e.preview(g,cmd)
            if(!p.ok)continue
            if(p.margin<0 && p.margin>=-15 && (toast||run.chapter===5&&g.minute>500))order({type:'hydro',plan:'peak'})
            if(e.preview(g,cmd).margin>=0)order(cmd)
          }
        }
      }
    }
    if(g.minute===359)marginAtToast=e.metrics(g).margin
    if(e.metrics(g).offline===e.metrics(g).users)dark++
    g=e.step(g)
    minHospital=Math.min(minHospital,g.hospital)
  }
  const r=e.report(g),m=e.metrics(g)
  const task=mission(city,story,g,m)!
  const saved=e.load(e.save(g))
  if(!saved||mission(city,story,saved,e.metrics(saved))?.status!==task.status||e.report(saved).score!==r.score)
    throw new Error('El cierre cambió al guardar '+story.id+' con semilla '+run.seed)
  return {score:r.score,stars:starsFor(g,task,r.score,m.offline),ok:task.status==='won',
    note:task.detail, record:finishRecord(g,r.score,false,summerRecord(g,m,r,starsFor(g,task,r.score,m.offline))),offline:m.offline,
    dark,minHospital:Math.round(minHospital),trips:g.stats.trips,marginAtToast:Math.floor(marginAtToast)}
}
const seeds=(process.argv.slice(2).length?process.argv.slice(2):['42','777','1123']).map(Number)
let issues=0
for(const difficulty of ['tranquila','normal','brava'] as const)for(const advanced of [false,true]){
  const data=episodes.map(()=>({scores:[] as number[],success:0,stars:0,passive:0}))
  for(const seed of seeds)for(const active of [true,false]){
    let handoff:HandOff|undefined
    for(const chapter of episodes.keys()){
      const result=shift({chapter,difficulty,advanced,seed,handoff},active)
      handoff=result.record
      const bin=data[chapter]
      if(!active){bin.passive+=result.score;continue}
      bin.success+=Number(result.ok);bin.stars+=result.stars;bin.scores.push(result.score)
      if(!result.ok||result.offline>0||chapter===1&&result.marginAtToast<0){
        console.log(difficulty,advanced?'avanzado':'simple',seed,chapter+1,result.note,result.offline,'sin luz',chapter===1?result.marginAtToast+' MW':'')
        issues++
      }
    }
  }
  const avg=(n:number)=>Math.round(n/seeds.length)
  console.log(difficulty,advanced?'avanzado':'simple',data.map(d=>d.success+'/'+seeds.length+' ('+avg(d.scores.reduce((a,b)=>a+b))+' vs '+avg(d.passive)+')').join('  '))
}
console.log(seeds.length*72,'turnos simulados. Resultados para revisar',issues)
if(issues)process.exitCode=1
