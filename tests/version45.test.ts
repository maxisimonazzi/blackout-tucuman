import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scenario, finishRecord } from '../src/campaign'
import { mission, starsFor, summerRecord } from '../src/missions'
import { summerEnding } from '../src/finale/story'
import { distribution } from '../src/power/distribution'
import { untilIncident } from '../src/rhythm/advance'

const simple={chapter:5,seed:42,difficulty:'normal',advanced:false} as const

test('Próximo aviso sale del cero y avisa de nuevo al cruzar cada umbral por separado',()=>{
  const s=scenario({...simple,chapter:0})
  for(const key of ['water','hospital'] as const){
    const g=s.fresh()
    g[key]=0
    const restored=untilIncident(s,s.engine.load(s.engine.save(g))!)
    assert.ok(restored.elapsed>0 && restored.game[key]>0)
    const zone=s.city.zones.find(z=>z.service===key)!.id
    const low=s.engine.order(g,{type:'mode',zone,mode:'off'})
    low[key]=1.5
    const first=untilIncident(s,low)
    assert.equal(first.elapsed,1)
    assert.match(first.reason,/al límite/)
    const second=untilIncident(s,first.game)
    assert.equal(second.elapsed,1)
    assert.equal(second.game[key],0)
    assert.match(second.reason,/sin reserva/)
    const next=untilIncident(s,second.game)
    assert.equal(next.elapsed,5)
    assert.match(next.reason,/sigue sin reserva/)
    const other=key==='water'?'hospital':'water'
    const both=s.engine.order(next.game,{type:'mode',zone:s.city.zones.find(z=>z.service===other)!.id,mode:'off'})
    both[other]=1.5
    assert.equal(untilIncident(s,both).elapsed,1)
  }
})

test('Cada dificultad conserva su meta al cerrar, con misión y pleno obligatorios',()=>{
  for (const difficulty of ['tranquila','normal','brava'] as const) for(const advanced of [false,true]){
    const s=scenario({...simple,chapter:0,difficulty,advanced})
    const g=s.fresh()
    g.finished=true
    g.minute=s.story.duration
    const m=s.engine.metrics(g),goal=mission(s.city,s.story,g,m)!
    const min=difficulty==='brava'?83:85
    assert.equal(starsFor(g,goal,min-1,0),2)
    assert.equal(starsFor(g,goal,min,0),3)
    assert.equal(starsFor(g,goal,100,1),2)
    assert.equal(starsFor(g,{...goal,status:'lost'},100,0),1)
    const summary=summerRecord(g,m,s.engine.report(g),3,goal)
    assert.equal(summary.starTarget??85,min)
  }
})

test('El fin del verano reconoce los seis cierres de 83 en Brava, sin recalcular informes viejos',()=>{
  const records=Array.from({length:6},(_,chapter)=>{
    const s=scenario({...simple,chapter,difficulty:'brava'})
    const g=s.fresh(),m=s.engine.metrics(g)
    const summary=summerRecord(g,m,s.engine.report(g),3,mission(s.city,s.story,g,m))
    return finishRecord(g,83,false,{...summary,offline:0,worstZone:'yerba',yerbaOutage:150})
  })
  assert.equal(summerEnding(records)?.kind,'heroe')
  for(const r of records)delete r.summary!.starTarget
  assert.equal(summerEnding(records)?.kind,'yerba')
})

test('El móvil protege un único servicio doce minutos sin energizar barrios ni duplicar ayuda',()=>{
  const s=scenario(simple),e=s.engine
  const start=s.fresh()
  assert.deepEqual(e.load(e.save(start)),start)
  assert.equal(e.step(start),start)
  assert.equal(untilIncident(s,start).elapsed,0)
  for(const id of ['water','hospital'] as const){
    let g=e.order(start,{type:'choice',id})
    assert.equal(e.preview(g,{type:'choice',id:'later'}).ok,false)
    for(let i=0;i<12;i++){
      const metrics=e.metrics(g)
      assert.equal(metrics.available,0)
      assert.equal(metrics.coverage,0)
      assert.equal(e.preview(g,{type:'hydro',plan:'peak'}).ok,false)
      assert.equal(distribution(s.story,g,metrics,0).mobile?.service,id)
      g=e.step(g)
      if(i===5)g=e.load(e.save(g))!
    }
    const other=id==='hospital'?'water':'hospital'
    assert.equal(g[id],start[id])
    assert.ok(g[other]<start[other])
    assert.equal(e.metrics(g).coverage,0)
    assert.ok(e.step(g)[id]<g[id])
  }
  const advanced=scenario({...simple,advanced:true}).fresh()
  assert.ok(advanced.grid)
  assert.equal(advanced.decision,null)
})

test('La llamada local varía el pedido, anticipa la confianza y mantiene las opciones de cada semilla',()=>{
  const winners=new Set<string>()
  for(const seed of [1,2,3]){
    const first=scenario({...simple,seed})
    const g=first.fresh()
    const d=g.decision!
    assert.deepEqual(d,scenario({...simple,seed}).fresh().decision)
    for(const opt of d.options){
      const next=first.engine.order(g,{type:'choice',id:opt.id})
      assert.equal(next.trust-g.trust,opt.trust)
      assert.ok(opt.detail.includes('+'+opt.trust+' de confianza'))
      if(opt.trust===9)winners.add(opt.id)
    }
  }
  assert.equal(winners.size,3)
})

test('La reserva nocturna empieza a las 00:22 y termina a las 00:34, aun al cargar',()=>{
  const s=scenario(simple),e=s.engine
  let g=e.order(s.fresh(),{type:'choice',id:'later'})
  for(let i=0;i<=274;i++){
    if(g.decision)g=e.order(g,{type:'choice',id:g.decision.options[0].id})
    if(i===268)g=e.load(e.save(g))!
    const m=e.metrics(g),flow=distribution(s.story,g,m,0)
    assert.equal(g.minute,i)
    assert.equal(m.available,flow.total)
    assert.equal(flow.mobile?.mw,i>=262&&i<274?30:0)
    g=e.step(g)
  }
  assert.ok(g.messages.some(m=>m.minute===269&&m.kind==='alert'&&m.from==='Defensa Civil'))
})

test('Un turno anterior a la llamada del móvil conserva el progreso y carece del refuerzo',()=>{
  const s=scenario(simple),e=s.engine
  const old=s.fresh()
  old.decision=null
  old.messages=old.messages.filter(m=>m.from!=='Defensa Civil')
  const onLoad=e.load(e.save(old))!
  assert.deepEqual(onLoad,old)
  const later=e.load(e.save(e.step(onLoad)))!
  assert.ok(later.hospital<old.hospital && later.water<old.water)
  assert.equal(later.choices.movil,undefined)
  const forged=s.fresh()
  forged.decision=null
  assert.equal(e.load(e.save(forged)),null)
})
