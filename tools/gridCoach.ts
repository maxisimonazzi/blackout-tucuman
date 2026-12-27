/** Sigue las recomendaciones públicas con el reloj en pausa. Sin calendario ni datos de averías futuras. */
import {scenario} from '../src/campaign'
import {mission} from '../src/missions'
import {advice} from '../src/coach/advice'
import {gridPlan} from '../src/coach/gridPlan'
import type {Command} from '../src/core'

function follow(chapter:number,seed:number,every:number,advanced:boolean,response:number){
  const s=scenario({chapter,seed,difficulty:'normal',advanced})
  const e=s.engine
  let g=s.fresh(),orders=0
  const counts:Record<string,number>={}
  while(!g.finished){
    const incoming=g.decision
    if(incoming)g=e.order(g,{type:'choice',id:incoming.options[response].id})
    if(incoming||g.minute%every===0){
      const seen=new Set<string>()
      for(;;){
        const ctx={...s,game:g,metrics:e.metrics(g)}
        const tip=advice(ctx)
        if(!tip)break
        const f=tip.focus
        let command:Command|undefined
        if(f.kind==='grid')command=gridPlan(ctx)?.command
        if(f.kind==='zone'&&f.mode)command={type:'mode',zone:f.zone,mode:f.mode}
        if(f.kind==='dispatch')command={type:'dispatch',zone:f.zone}
        if(f.kind==='inspect')command={type:'inspect'}
        if(f.kind==='energy'&&tip.key.startsWith('reserve:'))command={type:'hydro',plan:tip.key==='reserve:peak'?'peak':'steady'}
        if(!command)break
        const id=JSON.stringify(command)
        if(seen.has(id)||seen.size>30||!e.preview(g,command).ok)
          throw Error('Pista repetida o inviable G'+(chapter+1)+' · semilla '+seed+' · min '+g.minute+' · '+[...seen,id].join(' '))
        seen.add(id)
        counts[command.type]=(counts[command.type]??0)+1
        g=e.order(g,command)
        orders++
      }
    }
    g=e.step(g)
  }
  const goal=mission(s.city,s.story,g,e.metrics(g))
  return {score:e.report(g).score,won:goal?.status==='won',trips:g.grid?.trips??0,orders,counts,off:e.metrics(g).offline>0,secondary:goal?.secondary}
}

const all=process.argv.includes('--todas')
const args=process.argv.slice(2).filter(x=>x!=='--todas')
const seeds=(args.length?args:['42','777','1123','17','16','91','2000','4','2026','482']).map(Number)
if(seeds.some(n=>!Number.isInteger(n)||n<1||n>999999))throw Error('Usá semillas de 1 a 999999')
const every=Number(process.env.BLACKOUT_EVERY??8)
if(!Number.isInteger(every)||every<=0)throw Error('El intervalo debe ser entero y positivo')
for(const advanced of all?[false,true]:[true])for(const response of all?[0,1]:[0]){
console.log((advanced?'Avanzado':'Simple')+' · Normal · '+seeds.length+' semillas · cada '+every+' min · opción '+(response+1)+' de cada llamada')
for(const chapter of all?[0,1,2,3,4,5]:[0,1,2,3]){
  const rows=seeds.map(seed=>follow(chapter,seed,every,advanced,response))
  const total=(key:'trips'|'orders'|'score'|'won'|'off')=>rows.reduce((a,r)=>a+Number(r[key]),0)
  const mean=(key:'score'|'orders')=>(total(key)/rows.length).toFixed(1)
  const moves=['transfer','generator','resetGrid'].map(k=>rows.reduce((a,r)=>a+(r.counts[k]??0),0))
  const extras=rows.filter(r=>r.secondary?.status==='won')
  console.log('G'+(chapter+1),'media',mean('score'),'mínimo',Math.min(...rows.map(x=>x.score)),'misiones',total('won'),'cierres incompletos',total('off'),'disparos térmicos',total('trips'),'órdenes medias',mean('orders'),'transferencias/grupo/rearme',moves.join('/'),'encargos',extras.length,'recuperaciones',extras.filter(r=>r.secondary?.recovery).length)
  if(total('score')/rows.length<80)process.exitCode=1
}
}
