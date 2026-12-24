import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, HYDRO, type Command, type Game, type Story } from '../src/core'
import { city } from '../src/content/tucuman/city'
import { story } from '../src/content/tucuman/guardia'
import { blackout } from '../src/content/tucuman/blackout'
import { distribution } from '../src/power/distribution'

const base: Story = {
  ...story, duration: 140, supply: [[0,650]], temperature: [[0,38]], weather: [[0,'sun']], events: [],
}
const peak = { type: 'hydro', plan: 'peak' } as const
const steady = { type: 'hydro', plan: 'steady' } as const
type Engine = ReturnType<typeof createEngine>
function advance(e: Engine, to: number, g = e.createGame()) {
  while(g.minute < to && !g.finished) {
    if(g.decision) g = e.order(g, { type:'choice',id:g.decision.options[0].id })
    g = e.step(g)
  }
  return g
}
const near=(n:number,want:number)=>assert.ok(Math.abs(n-want)<1e-8, `${n} ≠ ${want}`)

test('Cada opción entrega 5 MWh, avisa antes del vencimiento y deja un solo registro', () => {
  const e = createEngine(city, base, { sources:true })
  for (const cmd of [peak,steady]) {
    const start = e.createGame()
    const prev = e.preview(start,cmd)
    const plan = HYDRO[cmd.plan]
    assert.equal(prev.minutes, plan.minutes)
    near(prev.margin, e.metrics(start).margin + plan.mw)
    let g = e.order(start,cmd)
    assert.equal(start.sources!.hydro,null)
    assert.equal(e.preview(g,cmd).ok,false)
    assert.equal(e.order(g,peak),g)
    assert.equal(e.order(g,steady),g)
    assert.deepEqual(e.load(e.save(g)),g)
    let energy=0
    for(let i=0;i<plan.minutes;i++){
      energy += (e.metrics(g).available - 650) / 60
      g=e.step(g)
      if(i===plan.minutes-6)g=e.load(e.save(g))!
    }
    near(energy, 5)
    assert.equal(e.metrics(g).available,650)
    assert.equal(e.order(g,steady),g)
    assert.deepEqual(g.messages.filter(m=>m.hydro).map(m=>m.hydro), [cmd.plan,'reminder','end'])
    assert.deepEqual(e.load(e.save(g)),g)
  }
})

test('No hay refuerzo sin enlace, durante una decisión ni después del relevo', () => {
  const dark = createEngine(city, blackout, {sources:true,blackout:true,advanced:true})
  const start = dark.createGame()
  assert.equal(dark.metrics(start).available,0)
  assert.match(dark.preview(start,steady).reason,/enlace/)
  assert.equal(dark.order(start,peak),start)
  const joined = advance(dark,12)
  assert.equal(dark.preview(joined,steady).ok,true)
  const e = createEngine(city, story, {sources:true})
  assert.match(e.preview(advance(e,55),peak).reason,/radio/)
  const test = createEngine(city, base, {sources:true})
  assert.equal(test.preview(advance(test,80),steady).ok,true)
  assert.equal(test.preview(advance(test,81),steady).ok,false)
  assert.equal(test.preview(advance(test,120),peak).ok,true)
  assert.equal(test.preview(advance(test,121),peak).ok,false)
  assert.equal(test.preview(advance(test,140),peak).ok,false)
  const invalid={ type:'hydro',plan:'otro' } as unknown as Command
  assert.equal(test.preview(test.createGame(),invalid).ok,false)
})

test('Sin enlace se exige respaldo local para toda la carga y para el pico de arranque', () => {
  const cmd = { type:'mode',zone:'oeste',mode:'limited' } as const
  for (const advanced of [false,true]) {
    const e=createEngine(city,blackout,{advanced,blackout:true,sources:true})
    const dark=advance(e,11)
    assert.match(e.preview(dark,cmd).reason,/enlace/)
    assert.equal(e.order(dark,cmd),dark)
    assert(e.preview(e.step(dark),cmd).ok)
    if(!advanced)continue
    const at=dark.grid!.routes.oeste
    const local=e.order(dark,{type:'generator',at})
    assert.equal(e.preview(local,cmd).ok,true)
    assert.equal(e.preview(local,{...cmd,mode:'full'}).ok,false)
    const powered=e.order(local,cmd)
    assert.equal(e.metrics(powered).margin,0)
    assert.equal(e.preview(powered,{type:'generator',at:null}).ok,false)
    assert.equal(e.preview(powered,{type:'transfer',zone:'oeste',to:at==='A'?'B':'A'}).ok,false)
    assert.equal(e.preview(powered,{...cmd,zone:'norte'}).ok,false)
    assert.equal(e.preview(e.step(powered),{type:'generator',at:null}).ok,true)
    assert.equal(e.preview(powered,{...cmd,mode:'off'}).ok,true)
    assert.deepEqual(e.load(e.save(powered)),powered)
  }
})

test('La tormenta limita nuevos picos. La autorización previa sobrevive al cambio de clima', () => {
  const e = createEngine(city, {...base,weather:[[0,'cloud'],[8,'storm'],[25,'rain']]}, {sources:true})
  const storm = advance(e,8)
  assert.match(e.preview(storm,peak).reason,/tormenta/)
  assert.equal(e.preview(storm,steady).ok,true)
  const active = advance(e,9,e.order(e.createGame(),peak))
  assert.equal(e.metrics(active).available,665)
  assert.deepEqual(e.load(e.save(active)),active)
  assert.equal(e.preview(advance(e,25),peak).ok,true)
})

test('Se conservan partidas anteriores y se rechazan reembolsos o refuerzos inventados', () => {
  const off = createEngine(city, base)
  const e = createEngine(city, base, {sources:true})
  const old = advance(off,19)
  assert.equal(old.sources,undefined)
  assert.equal(off.order(old,peak),old)
  const ready = e.load(off.save(old))!
  assert.deepEqual(ready, {...old,sources:{hydro:null}})
  const g = e.order(ready,steady)
  assert.equal(off.load(e.save(g)),null)
  const h = g.sources!.hydro!
  for (const sources of [undefined,null,{}, {hydro:null}, {hydro:{...h,until:123}}, {hydro:{...h,at:18}}, {hydro:{...h,plan:'bad'}}]){
    assert.equal(e.load(JSON.stringify({...g,sources})),null)
  }
  assert.equal(e.load(e.save({...g,messages:g.messages.filter(m=>!m.hydro)})),null)
  const spent=advance(e,100,g)
  assert.equal(e.load(e.save({...spent,sources:{hydro:null}})),null)
})

test('El esquema suma exactamente la energía del tablero con bonos, reserva y grupo local', () => {
  for (const advanced of [false,true]) {
    const e = createEngine(city,story,{sources:true,advanced})
    let g = advance(e,55)
    g=e.order(g,{type:'choice',id:'galerias'})
    g=e.order(g,peak)
    if(advanced)g=e.order(g,{type:'generator',at:'A'})
    const m=e.metrics(g)
    const flow=distribution(story,g,m,e.grid(g)?.injection??0)
    near(flow.bracho+flow.national+flow.independencia+flow.escaba+flow.cadillal+flow.pueblo, flow.supply)
    near(flow.link,flow.bracho+flow.national)
    near(flow.total,m.available)
    near(flow.agreements,42)
    near(flow.boost,15)
    assert.equal(flow.local > 0,advanced)
    assert.deepEqual(e.load(e.save(g)),g)
  }
})

test('Los disparos generales, térmicos y los cambios de respaldo identifican sus minutos', () => {
  const e=createEngine(city,{...base,supply:[[0,0]]})
  const trip=advance(e,20)
  assert.equal(trip.messages.find(m=>m.incident==='trip')?.minute,20)
  const grid=createEngine(city,{...base,weather:[[0,'storm']],temperature:[[0,43]],supply:[[0,1700]]},{advanced:true})
  const hot=advance(grid,100)
  assert.ok(hot.grid!.trips>0)
  assert.equal(hot.messages.filter(m=>m.incident==='trip').length,hot.stats.trips)
  const hospital=createEngine(city,base)
  const first=hospital.order(hospital.createGame(),{type:'mode',zone:'norte',mode:'off'})
  const lost=advance(hospital,110,first)
  assert.equal(lost.messages.find(m=>m.incident==='hospital')?.minute,106)
  const back=hospital.step(hospital.order(lost,{type:'mode',zone:'norte',mode:'full'}))
  assert.equal(back.messages.find(m=>m.incident==='hospitalBack')?.minute,111)
  for(const [engine,g] of [[e,trip],[grid,hot],[hospital,lost]] as const){
    const withoutTags=JSON.stringify(g,(key,value)=>key==='incident'?undefined:value)
    assert.deepEqual(engine.load(withoutTags),g)
  }
})

test('Un turno anterior recupera el primer minuto de respaldo comprobable sin alterar sus mensajes', () => {
  const e=createEngine(city,base,{sources:true})
  const off=e.order(e.createGame(),{type:'mode',zone:'norte',mode:'off'})
  const atZero=advance(e,110,off)
  const full=e.order(atZero,{type:'mode',zone:'norte',mode:'full'})
  const old=(g:Game)=>JSON.stringify({...g,sources:undefined,
    messages:g.messages.filter(m=>m.incident!=='hospitalBack').map(({incident,...m},i)=>({...m,id:i+1})),
  })
  const m=advance(e,119,full)
  const raw=old(m)
  const restored=e.load(raw)!
  assert.equal(restored.messages.find(m=>m.incident==='hospital')?.recoveredAt,111)
  assert.deepEqual(restored.messages.map(({incident,recoveredAt,...m})=>m),JSON.parse(raw).messages)
  assert.deepEqual(e.load(e.save(restored)),restored)
  assert.deepEqual(e.load(e.save(m)),m)
  const again=e.order(full,{type:'mode',zone:'norte',mode:'off'})
  for (const g of [full,advance(e,119,again)]) {
    const resumed=e.load(old(g))!
    assert.equal(resumed.messages.find(m=>m.incident==='hospital')?.recoveredAt,undefined)
  }
  restored.messages.find(m=>m.incident==='hospital')!.recoveredAt=112
  assert.equal(e.load(e.save(restored)),null)
})
