/** Sigue las recomendaciones públicas con el reloj en pausa. Sin calendario ni datos de averías futuras. */
import {scenario,finishRecord,type HandOff, type Run} from '../src/campaign'
import {mission,starsFor,summerRecord} from '../src/missions'
import {advice} from '../src/coach/advice'
import {gridPlan} from '../src/coach/gridPlan'
import type {Command} from '../src/core'

function follow(chapter:number,seed:number,every:number,advanced:boolean,response:number,difficulty:Run['difficulty']='normal',handoff?:HandOff,mobile=response){
  const s=scenario({chapter,seed,difficulty,advanced,handoff})
  const e=s.engine
  let g=s.fresh(),orders=0
  const counts:Record<string,number>={}
  while(!g.finished){
    const incoming=g.decision
    if(incoming)g=e.order(g,{type:'choice',id:incoming.options[incoming.id===s.story.mobile?.call?mobile:response].id})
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
  const metrics=e.metrics(g),report=e.report(g)
  const stars=starsFor(g,goal,report.score,metrics.offline)
  const record=finishRecord(g,report.score,false,summerRecord(g,metrics,report,stars,goal))
  return {score:report.score,stars,record,won:goal?.status==='won',trips:g.grid?.trips??0,orders,counts,off:metrics.offline>0,secondary:goal?.secondary}
}

// Las cuatro llamadas originales mantienen su respuesta. Solo cambia el móvil.
function compare(count:number){
  if(!Number.isInteger(count)||count<1||count>999999)throw Error('Cantidad de semillas inválida')
  const samples=Array.from({length:count},(_,i)=>i+1)
  for(const difficulty of ['normal','brava'] as const)for(const advanced of [false,true]){
    const previous=samples.map(seed=>follow(4,seed,3,advanced,0,difficulty).record)
    for(const inherit of [false,true])for(const mobile of advanced?[0]:[0,1,2]){
      const rows=samples.map((seed,i)=>follow(5,seed,3,advanced,0,difficulty,inherit?previous[i]:undefined,mobile))
      const full=rows.filter(r=>r.won&&!r.off)
      const avg=rows.reduce((sum,r)=>sum+r.score,0)/count
      console.log(difficulty,advanced?'avanzado':['hospital','agua','madrugada'][mobile],inherit?'relevo':'aislada',
        'media',avg.toFixed(2),'misión y pleno',full.length+'/'+count,'3 estrellas',rows.filter(r=>r.stars===3).length,
        'con 85',full.filter(r=>r.score>=85).length)
      if(full.length<count)process.exitCode=1
    }
  }
}

if(process.argv[2]==='--comparar')compare(Number(process.argv[3]??60))
else {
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
}
