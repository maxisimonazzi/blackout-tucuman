import test from 'node:test'
import assert from 'node:assert/strict'
import {createEngine,type City} from '../src/core'
import { scenario } from '../src/campaign'
import { gridPlan } from '../src/coach/gridPlan'
import { advance, begin, lab, steps } from '../src/coach/gridPractice'
import { advice } from '../src/coach/advice'

test('El clásico a las 17:56 necesita dos transferencias y cada orden queda a cargo del jugador',()=>{
  for(const seed of [1,2,42,777,1123]){
    const s=scenario({chapter:3,seed,difficulty:'normal',advanced:true})
    const e=s.engine
    let g=s.fresh()
    while(g.minute<56)g=g.decision?e.order(g,{type:'choice',id:g.decision.options[0].id}):e.step(g)
    const raw=e.save(g)
    const first=gridPlan({...s,game:g})!
    assert.equal(first.cue,'pair')
    assert.deepEqual(first.command,{type:'transfer',zone:'norte',to:'B'})
    assert.deepEqual(first.then,{type:'transfer',zone:'sur',to:'C'})
    const tip=advice({...s,game:g,metrics:e.metrics(g)})!
    assert.equal(tip.focus.kind,'grid')
    assert.match(tip.text,/Norte a Bruma y después Sur a Cuarzo/)
    assert.equal(e.save(g),raw)
    const interim=e.order(g,first.command!)
    assert(e.grid(interim)!.buses.some(b=>b.tripIn))
    const last=gridPlan({...s,game:interim})!
    assert.deepEqual(last.command,first.then)
    const result=e.order(interim,last.command!)
    assert.equal(result.minute,56)
    assert(e.grid(result)!.buses.every(b=>b.peak<=1))
    assert.equal(e.metrics(g).coverage,e.metrics(result).coverage)
    assert.equal(e.metrics(g).margin,e.metrics(result).margin)
    assert.equal(e.save(g),raw)
    assert.equal(gridPlan({...s,game:result}),undefined)
  }
})

test('La práctica usa la red real en un ensayo propio y rechaza órdenes fuera del ejercicio',()=>{
  const s=scenario({chapter:3,seed:42,difficulty:'normal',advanced:true})
  const live=s.fresh(),raw=s.engine.save(live)
  let p=begin()
  assert.equal(advance(p,{type:'generator',at:'A'}),p)
  assert.equal(advance(p),p)
  assert.equal(lab.engine.grid(p.game)?.buses[1].tripIn,13)
  const original=p
  const before=lab.engine.save(p.game)
  for(const [i,step] of steps.entries()){
    assert.equal(p.step,i)
    if(i===1)assert.equal(p.game.grid!.routes.centro,'A')
    if(i===2){
      assert.equal(p.game.grid!.generator,'C')
      assert.equal(p.game.grid!.fuel,original.game.grid!.fuel-3)
    }
    if(i===3)assert.equal(p.game.grid!.generator,null)
    if(i===4){
      assert.equal(lab.engine.grid(p.game)!.buses[2].coolIn,20)
      assert.equal(advance(p,{type:'resetGrid',station:'C'}),p)
      assert.equal(gridPlan({...lab,game:p.game})?.cue,'cool')
    }
    if(i===5){
      assert.equal(lab.engine.grid(p.game)!.buses[2].coolIn,0)
      assert.equal(gridPlan({...lab,game:p.game})?.cue,'reset')
    }
    if(i===6)assert.ok(lab.engine.grid(p.game)!.buses.every(b=>!b.tripped))
    const after=advance(p,step.command)
    if(i===steps.length-1)assert.equal(after,undefined)
    else p=after!
  }
  assert.equal(lab.engine.save(original.game),before)
  assert.equal(s.engine.save(live),raw)
})

test('La central local permite devolver la luz por etapas sin enlace, respetando las cargas de la rama',()=>{
  const s=scenario({chapter:5,seed:42,difficulty:'normal',advanced:true})
  const e=s.engine
  let g=s.fresh()
  const gen=gridPlan({...s,game:g})!
  assert.equal(gen.cue,'group')
  g=e.order(g,gen.command!)
  const tip=gridPlan({...s,game:g})!
  assert.equal(tip.cue,'restore')
  assert.deepEqual(tip.command,{type:'mode',zone:'norte',mode:'limited'})
  g=e.order(g,tip.command!)
  assert.equal(e.metrics(g).margin,0)
  assert.equal(gridPlan({...s,game:g})?.command,undefined)
})

test('Con una sola maniobra segura evita gastar combustible o limitar sectores',()=>{
  const p=begin()
  const tip=gridPlan({...lab,game:p.game})!
  assert.equal(tip.cue,'transfer')
  const fixed=lab.engine.order(p.game,tip.command!)
  assert.equal(fixed.grid!.fuel,p.game.grid!.fuel)
  assert(lab.engine.grid(fixed)!.buses.every(b=>b.peak<=1))
})

test('Vero reserva el grupo para el brindis y verifica que permita reconectar con el pico de arranque',()=>{
  const city:City={...lab.city,zones:lab.city.zones.map(z=>({...z,profile:[[0,1]]}))}
  const engine=createEngine(city,{
    ...scenario({chapter:1,seed:42,advanced:true,difficulty:'normal'}).story,
    start:23*60+39,duration:180,events:[],temperature:[[0,28]],weather:[[0,'clear']],supply:[[0,116]]
  },{advanced:true})
  const g=engine.order(engine.createGame(),{type:'mode',zone:'sur',mode:'limited'})
  assert.equal(gridPlan({engine,city,game:g}),undefined)
  const now=engine.step(g)
  const group=gridPlan({engine,city,game:now})!
  assert.equal(group.cue,'group')
  const supported=engine.order(now,group.command!)
  const restore=gridPlan({engine,city,game:supported})!
  assert.equal(restore.cue,'restore')
  const result=engine.order(supported,restore.command!)
  assert.equal(engine.metrics(result).coverage,100)
  assert.ok(engine.metrics(result).margin>=0)
  assert.equal(gridPlan({engine,city,game:result}),undefined)
})

test('La ayuda se retira en modo simple, mientras se atiende y al entregar la guardia',()=>{
  for(const advanced of [false,true]){
    const s=scenario({chapter:3,seed:42,difficulty:'normal',advanced})
    let g=s.fresh()
    if(!advanced)assert.equal(gridPlan({...s,game:g}),undefined)
    while(!g.finished){
      if(g.decision){
        assert.equal(gridPlan({...s,game:g}),undefined)
        g=s.engine.order(g,{type:'choice',id:g.decision.options[0].id})
      }
      g=s.engine.step(g)
    }
    assert.equal(gridPlan({...s,game:g}),undefined)
  }
})
