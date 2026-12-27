import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scenario,finishRecord,validRun} from '../src/campaign'
import type {Game,Message} from '../src/core'
import {goals,mission,starsFor,summerRecord} from '../src/missions'

function guard(chapter:number,advanced=false) {
  const ctx=scenario({chapter,seed:42,difficulty:'normal',advanced})
  const {city,story,engine:e}=ctx
  const g=ctx.fresh()
  const check=(state=g)=>mission(city,story,state,e.metrics(state))!
  const event=(minute:number,msg:Partial<Message>)=>g.messages.push({
    id:g.messages.length+1,minute,kind:'system',from:'Mesa',text:'Parte',...msg,
  })
  return {...ctx,g,check,event}
}

test('Cada guardia comienza con una misión, sin adelantar resultados ni estrellas',()=>{
  for(let i=0;i<6;i++){
    const {g,city,story,engine:e,check}=guard(i)
    assert.equal(check().status,'open')
    assert.equal(check().title,goals[story.id].title)
    assert.equal(starsFor(g,check(),95,0),0)
    assert.equal(mission({...city,id:'otra'},story,g,e.metrics(g)),undefined)
    assert.equal(mission(city,{...story,id:'otro'},g,e.metrics(g)),undefined)
  }
})

test('La siesta se resuelve a las 15:48 y el disparo siguiente no cambia ese resultado',()=>{
  const {g,check,event}=guard(0)
  g.minute=137
  assert.equal(check().status,'open')
  g.minute=138
  assert.equal(check().status,'won')
  event(139,{incident:'trip'})
  g.minute=145
  assert.equal(check().status,'won')
  g.messages.at(-1)!.minute=138
  assert.equal(check().status,'lost')
  assert.match(check().detail,/15:48/)
})

test('Los disparos reales se guardan y se pueden recuperar en las partidas previas a la v4',()=>{
  for(const advanced of [true,false]){
    const {g,engine:e,check}=guard(0,advanced)
    let state=g
    while(state.minute<140){
      if(state.decision)state=e.order(state,{type:'choice',id:state.decision.options[0].id})
      state=e.step(state)
    }
    assert.equal(check(state).status,'lost')
    const legacy=JSON.parse(e.save(state)) as Game
    delete legacy.sources
    for(const msg of legacy.messages)delete msg.incident
    const loaded=e.load(JSON.stringify(legacy))!
    assert(loaded)
    assert.equal(loaded.sources?.hydro,null)
    assert.deepEqual(check(loaded),check(state))
    assert.equal(loaded.messages.length,state.messages.length)
    assert.deepEqual(e.load(e.save(loaded)),loaded)
  }
})

test('El brindis usa el último estado anterior a las doce, con medias cargas y órdenes en pausa',()=>{
  const {g,event,check}=guard(1)
  g.minute=359
  event(359,{zone:'centro',mode:'off'})
  assert.equal(check().status,'open')
  g.minute=360
  assert.equal(check().status,'lost')
  event(359,{zone:'centro',mode:'limited'})
  assert.equal(check().status,'won')
  event(360,{zone:'centro',mode:'off'})
  event(360,{zone:'sur',mode:'off'})
  g.minute=361
  assert.equal(check().status,'won')
  const second=guard(1)
  second.event(359,{zone:'sur',mode:'off'})
  second.event(360,{zone:'sur',mode:'full'})
  second.g.minute=360
  assert.equal(second.check().status,'lost')
})

test('Tras la lluvia hay que reparar y reconectar antes del cierre',()=>{
  const {g,check,story}=guard(2)
  g.stats.faults=2
  g.stats.repairs=1
  g.minute=story.duration
  g.finished=true
  assert.equal(check().status,'lost')
  g.stats.repairs=2
  g.zones.este.mode='limited'
  assert.equal(check().status,'lost')
  g.zones.este.mode='full'
  assert.equal(check().status,'won')
})

test('En el clásico cuentan los minutos jugados, no dos órdenes instantáneas en pausa',()=>{
  for(const recovery of [120,165,166,225,226]){
    const {g,city,event,check}=guard(3)
    const at=recovery===120?119:recovery>=225?225:165
    for(const zone of city.zones)event(at,{zone:zone.id,mode:'off'})
    for(const zone of city.zones)event(recovery,{zone:zone.id,mode:'full'})
    g.minute=228
    assert.equal(check().status,recovery===166?'lost':'won')
  }
})

test('El clásico admite quince minutos acumulados bajo el piso y cuenta medias cargas',()=>{
  for(const delay of [5,6]){
    const {g,city,event,check}=guard(3)
    for(const z of city.zones)event(120,{zone:z.id,mode:'limited'})
    event(130,{zone:'centro',mode:'full'})
    event(190,{zone:'centro',mode:'limited'})
    event(190+delay,{zone:'centro',mode:'full'})
    g.minute=225
    assert.equal(check().status,delay===5?'won':'lost')
    if(delay===5)assert.match(check().detail,/90 min/)
  }
})

test('El clásico pide devolver luz a la avería de la previa antes del silbato, no a la del cierre',()=>{
  for(const recovery of [119,224,225,undefined]){
    const {g,story,event,check}=guard(3)
    const fault=story.events.find(e=>e.type==='fault'&&e.zone==='este')!
    event(fault.at,{zone:'este',mode:'off'})
    if(recovery===119)event(recovery,{zone:'este',mode:'limited'})
    event(215,{zone:'oeste',mode:'off'})
    if(recovery===undefined){
      event(224,{zone:'este',mode:'full'})
      event(224,{zone:'este',mode:'off'})
    }else if(recovery!==119)event(recovery,{zone:'este',mode:'limited'})
    g.minute=226
    assert.equal(check().status,recovery!==undefined&&recovery<225?'won':'lost')
  }
})

test('El respaldo del hospital debe durar todo el partido, incluso después de retomar',()=>{
  for(const at of [119,120,210,225,226]){
    const {g,event,check}=guard(3)
    event(at,{incident:'hospital'})
    event(at+1,{incident:'hospitalBack'})
    g.minute=228
    assert.equal(check().status,at>=120&&at<=225?'lost':'won')
  }
  for(const recoveredAt of [119,121,undefined]){
    const {g,event,check}=guard(3)
    event(112,{incident:'hospital',recoveredAt})
    g.minute=226
    assert.equal(check().status,recoveredAt===119?'won':'lost')
  }
})

test('La última cuadra acepta tanto un reclamo descartado como una reparación completa',()=>{
  const {g,check}=guard(4)
  for(const status of ['pending','checking','repairing','fixed','clear'] as const){
    g.claim={zone:'oeste',at:205,from:'Lili',text:'¿Llegaron?',status}
    const resolved=status==='fixed'||status==='clear'
    g.finished=false
    assert.equal(check().status,resolved?'won':'open')
    g.finished=true
    assert.equal(check().status,resolved?'won':'lost')
  }
})

test('En la sexta guardia el margen y el suministro se comprueban al momento del relevo',()=>{
  const {g,city,story,check,engine:e}=guard(5)
  Object.assign(g,e.order(g,{type:'choice',id:'hospital'}))
  assert.match(check().phase,/Sin enlace/)
  assert.deepEqual(check().recovery,{regional:0,first:'20:12',hospital:0,pumps:0})
  g.minute=12
  assert.match(check(g).phase,/Reposición/)
  const fed=e.order(g,{type:'mode',zone:'norte',mode:'limited'})
  assert.equal(check(fed).recovery!.hospital,50)
  assert.ok(check(fed).recovery!.regional>0)
  g.minute=262
  assert.match(check(g).phase,/Segundo corte/)
  g.minute=story.duration
  for(const z of city.zones)g.zones[z.id].mode='full'
  assert.equal(check().status,'open')
  g.finished=true
  assert.equal(check().status,'won')
  const m=e.metrics(g)
  assert.equal(mission(city,story,g,{...m,margin:-.1})!.status,'lost')
  assert.equal(mission(city,story,g,{...m,margin:0})!.status,'won')
  g.zones.centro.mode='limited'
  assert.equal(check().status,'lost')
})

test('La nota, la misión y el servicio distinguen las tres estrellas y el relevo guarda el último resultado',()=>{
  const {g,check,engine:e,story}=guard(0)
  g.finished=true
  g.minute=story.duration
  const goal=check()
  assert.equal(starsFor(g,undefined,100,0),0)
  assert.equal(starsFor(g,{...goal,status:'lost'},100,0),1)
  assert.equal(starsFor(g,goal,84,0),2)
  assert.equal(starsFor(g,goal,85,1),2)
  assert.equal(starsFor(g,goal,85,0),3)
  g.zones.marcos.outage=133
  g.zones.yerba.outage=50
  const summary=summerRecord(g,e.metrics(g),e.report(g),3)
  assert.equal(summary.yerbaOutage,133)
  const handoff=finishRecord(g,89,false,summary)
  const run={chapter:1,difficulty:'normal',seed:48,advanced:false,handoff} as const
  assert.equal(validRun(run,1),true)
  assert.equal(validRun({...run,handoff:{...handoff,summary:{...summary,stars:4}}},1),false)
  assert.equal(validRun({...run,handoff:{...handoff,summary:undefined}},1),true)
})
