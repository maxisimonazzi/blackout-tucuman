import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scenario } from '../src/campaign'
import { createEngine, type City, type Game, type Story } from '../src/core'
import { story } from '../src/content'
import { mission, starsFor } from '../src/missions'

// En esta ciudad de prueba, con 100 MW de demanda constante, se ve exactamente
// cuánto suministro queda sin respaldo y cuándo vuelve a enfriarse el relé.
function constant(available:number,service?:'hospital'|'water') {
  const city:City={
    id:'prueba',name:'Prueba',crewCount:1,
    zones:[{id:'unica',service,name:'Única',description:'Barrio',users:100,baseMW:100,travel:1,profile:[[0,1],[1440,1]]}],
  }
  const episode:Story={...story,duration:60,events:[],supply:[[0,available]],
    temperature:[[0,28]],weather:[[0,'clear']]}
  const e=createEngine(city,episode)
  function until(t:number,g=e.createGame()){
    while(!g.finished&&g.minute<t)g=e.step(g)
    return g
  }
  return {e,until}
}

test('Cinco minutos para reaccionar, después pesa cuánto faltó y por cuánto tiempo',()=>{
  const mild=constant(95), severe=constant(60)
  const early=severe.until(5)
  assert.equal(early.stats.deficitMinutes,5)
  assert.equal(early.stats.deficitExposure,0)
  assert.equal(severe.e.report(early).score,mild.e.report(mild.until(5)).score)
  const late=severe.until(18,early)
  assert.equal(late.stats.trips,0)
  assert.ok(Math.abs(late.stats.deficitExposure-13*.4)<1e-8)
  const score=severe.e.report(late)
  assert.ok(score.score<severe.e.report(early).score)
  assert.ok(score.score<mild.e.report(mild.until(18)).score)
  assert.match(score.summary,/18 min en rojo/)
  assert.deepEqual(severe.e.load(severe.e.save(late)),late)
})

test('Limitar un instante enfría la protección sin borrar el déficit ya acumulado',()=>{
  const {e,until}=constant(60)
  const late=until(18)
  const cooled=until(28,e.order(late,{type:'mode',zone:'unica',mode:'limited'}))
  assert.equal(cooled.overload,0)
  assert.equal(cooled.stats.deficitMinutes,18)
  assert.equal(cooled.stats.deficitExposure,late.stats.deficitExposure)
  const next=e.step(e.order(cooled,{type:'mode',zone:'unica',mode:'full'}))
  assert.equal(next.overload,1)
  assert.equal(next.stats.deficitMinutes,19)
  assert.ok(next.stats.deficitExposure>cooled.stats.deficitExposure)
})

test('Las reservas y la confianza dejan de crecer como si sobrara energía al pasar la tolerancia',()=>{
  for(const service of ['hospital','water'] as const){
    const {e,until}=constant(50,service)
    const start=e.createGame()
    start[service]=50
    const grace=until(5,start)
    const rate=service==='hospital'?1.28:1.14, use=service==='hospital'?.9:.78
    assert.ok(Math.abs(grace[service]-(50+5*(rate-use)))<1e-6)
    const sustained=e.step(grace)
    assert.ok(Math.abs(sustained[service]-grace[service]-(.5*rate-use))<1e-6)
    assert.ok(sustained.trust<grace.trust)
    const full=e.order(sustained,{type:'mode',zone:'unica',mode:'limited'})
    assert.ok(e.metrics(full).margin>=0)
    assert.ok(Math.abs(e.step(full)[service]-full[service]-(.5*rate-use))<1e-6)
    assert.deepEqual(e.load(e.save(sustained)),sustained)
  }
})

function passive(chapter:number,advanced:boolean) {
  const {city,story,engine:e,fresh}=scenario({chapter,advanced,difficulty:'normal',seed:42})
  let g:Game=fresh()
  while(!g.finished){
    if(g.decision)g=e.order(g,{type:'choice',id:g.decision.options[0].id})
    g=e.step(g)
  }
  const m=e.metrics(g), r=e.report(g), goal=mission(city,story,g,m)!
  assert.deepEqual(e.load(e.save(g)),g)
  return {goal,r,stars:starsFor(g,goal,r.score,m.offline)}
}

test('En el clásico ya no alcanza con responder llamadas para ganar la misión',()=>{
  for(const advanced of [false,true]){
    const {goal,stars}=passive(3,advanced)
    assert.equal(goal.status,'lost')
    assert.equal(stars,1)
  }
})

test('Diez horas de apagón dan cero en Equidad aunque todos esperen lo mismo',()=>{
  const {r,stars}=passive(5,false)
  assert.equal(r.averageOutage,600)
  assert.equal(r.parts.find(p=>p.label==='Equidad')!.points,0)
  assert.equal(r.score,0)
  assert.equal(stars,1)
})
