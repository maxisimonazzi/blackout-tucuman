/** Jugador de referencia que solo conoce el estado público. Ejecutar con npm run balance. */
import { scenario, finishRecord, type Run, type HandOff } from '../src/campaign'
import { mission, starsFor, summerRecord } from '../src/missions'
import { episodes } from '../src/content'
import type { Command } from '../src/core'

type Strategy = 'referencia'|'atento'|'periodico'|'pasivo'|{delay:number}

function shift(run:Run,strategy:Strategy) {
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
    if(strategy!=='pasivo'&&(strategy!=='periodico'||g.minute%6===0)){
      const priority=['norte','oeste',...residential.slice().sort((a,b)=>g.zones[b].outage-g.zones[a].outage)]
      for(const zone of priority){
        if(!g.zones[zone].fault||g.crews.some(c=>c.zone===zone))continue
        order({type:'dispatch',zone})
      }
      if(g.claim?.status==='pending')order({type:'inspect'})
      if(strategy!=='referencia'||g.minute%4===0||e.metrics(g).margin<0){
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
        // La demora explota los 20 min del relé. Vuelve a conectar al enfriarse
        // apenas un instante y regulariza la entrega en los últimos 16 minutos.
        const wait=typeof strategy==='object'&&g.overload<strategy.delay&&g.minute<story.duration-16
        if(!wait)for(const mode of ['limited','off'] as const)for(const zone of ordered.slice().reverse()){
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
            if((wait&&e.metrics(g).available>0)||e.preview(g,cmd).margin>=0)order(cmd)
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
  const reloaded=saved&&mission(city,story,saved,e.metrics(saved))
  if(!saved||reloaded?.status!==task.status||JSON.stringify(reloaded.secondary)!==JSON.stringify(task.secondary)||e.report(saved).score!==r.score)
    throw new Error('El cierre cambió al guardar '+story.id+' con semilla '+run.seed)
  return {score:r.score,stars:starsFor(g,task,r.score,m.offline),ok:task.status==='won',
    note:task.detail, record:finishRecord(g,r.score,false,summerRecord(g,m,r,starsFor(g,task,r.score,m.offline),task)),offline:m.offline,
    dark,minHospital:Math.round(minHospital),trips:g.stats.trips,marginAtToast:Math.floor(marginAtToast),
    deficit:g.stats.deficitMinutes,equity:r.parts.find(p=>p.label==='Equidad')!.points}
}

function compare(seeds:number[]) {
  // Las tres estrategias comparten decisiones y semilla. Se aísla cada guardia
  // para que un relevo distinto no falsee la diferencia entre dos notas.
  let issues=0
  for(const chapter of episodes.keys()){
    let wins=0, active=0, red=0, waiting=0, passive=0, full=0, goals=0
    for(const seed of seeds){
      const run:Run={chapter,seed,difficulty:'normal',advanced:false}
      const a=shift(run,'atento'), b=shift(run,{delay:18}), c=shift(run,'pasivo')
      active+=a.score
      red+=b.deficit
      waiting+=b.score
      passive+=c.score
      wins+=Number(a.score>b.score)
      goals+=Number(a.ok)
      full+=Number(!a.offline)
      if(a.score<=b.score)console.log('G'+(chapter+1),'semilla',seed,'atento',a.score,'demora',b.score)
      if(a.score<b.score)issues++
      if(chapter===3&&c.ok)issues++
      if(chapter===5&&c.equity!==0)issues++
    }
    const mean=(n:number)=>(n/seeds.length).toFixed(1)
    if(active<=waiting||active<=passive||full!==seeds.length)issues++
    console.log('G'+(chapter+1),'atento',mean(active),'demora',mean(waiting),
      '('+mean(red)+' min en rojo)','pasivo',mean(passive),'atento gana',wins+'/'+seeds.length,
      'misiones',goals+'/'+seeds.length,'cierres plenos',full+'/'+seeds.length)
  }
  console.log(seeds.length*episodes.length*3,'turnos sin relevo en Normal simple. Resultados para revisar',issues)
  return issues
}

function pace(seeds:number[]) {
  const delays=[2,17,19]
  let issues=0
  for(const chapter of episodes.keys()){
    const sums=delays.map(()=>({wins:0,score:0}))
    let human=0,goals=0,full=0,minutes=0
    for(const seed of seeds){
      const run:Run={chapter,seed,difficulty:'normal',advanced:false}
      const attentive=shift(run,'atento')
      const periodic=shift(run,'periodico')
      human+=periodic.score
      minutes+=periodic.deficit
      goals+=Number(periodic.ok)
      full+=Number(!periodic.offline)
      delays.forEach((delay,i)=>{
        // Con dos en rojo y uno en verde el relé se enfría por completo.
        const wait=shift(run,{delay})
        sums[i].score+=wait.score
        sums[i].wins+=Number(attentive.score>wait.score)
        if(attentive.score<=wait.score)console.log('G'+(chapter+1),'semilla',seed,
          'demora de',delay,'min',wait.score,'atento',attentive.score)
        if(attentive.score<wait.score)issues++
      })
    }
    const mean=(n:number)=>(n/seeds.length).toFixed(1)
    if(goals<seeds.length||full<seeds.length)issues++
    console.log('G'+(chapter+1),'cada 6 min',mean(human),'en rojo',mean(minutes),
      'misiones',goals+'/'+seeds.length,'cierres plenos',full+'/'+seeds.length,
      ...sums.map((d,i)=>delays[i]+' min '+mean(d.score)+' (atento gana '+d.wins+'/'+seeds.length+')'))
  }
  console.log(seeds.length*episodes.length*(2+delays.length),'turnos en Normal simple. Resultados para revisar',issues)
  return issues
}

function campaigns(seeds:number[]) {
  let issues=0
  for(const difficulty of ['tranquila','normal','brava'] as const)for(const advanced of [false,true]){
    const data=episodes.map(()=>({scores:[] as number[],success:0,stars:0,passive:0}))
    for(const seed of seeds)for(const active of [true,false]){
      let handoff:HandOff|undefined
      for(const chapter of episodes.keys()){
        const result=shift({chapter,difficulty,advanced,seed,handoff},active?'referencia':'pasivo')
        handoff=result.record
        const bin=data[chapter]
        if(!active){
          bin.passive+=result.score
          if(chapter===3&&result.ok||chapter===5&&result.equity>0)issues++
          continue
        }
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
  return issues
}

const args=process.argv.slice(2)
const mode=args[0]==='fair'||args[0]==='ritmo'?args.shift():'campaña'
const baseline=[42,777,1123,17,16,91,2000,4,2026,482]
const seeds=args.length?args.map(Number):mode==='campaña'?baseline.slice(0,3):baseline
if(seeds.some(n=>!Number.isInteger(n)||n<1||n>999999))throw new Error('Usá semillas enteras de 1 a 999999.')
const simulate=mode==='fair'?compare:mode==='ritmo'?pace:campaigns
if(simulate(seeds))process.exitCode=1
