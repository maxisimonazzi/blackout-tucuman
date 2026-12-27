import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, type Game, type Message, type Story } from '../src/core'
import { advice } from '../src/coach/advice'
import { scenario, finishRecord, legacy, validRun, type HandOff, type Run } from '../src/campaign'
import { mission, missionDeadlines, summerRecord, starsFor } from '../src/missions'
import { frontPage } from '../src/phone/newsroom'
import { summerEnding } from '../src/finale/story'
import { episodes } from '../src/content'

function setup(chapter:number) {
  const ctx=scenario({chapter,seed:42,advanced:false,difficulty:'normal'})
  const {city,story,engine}=ctx
  const state=ctx.fresh()
  function mark(minute:number,zone:string,mode:NonNullable<Message['mode']>,incident?:Message['incident']){
    state.messages.push({id:state.messages.length+1,minute,zone,mode,incident,kind:'system',from:'Mesa',text:'Parte'})
  }
  function check(at:number) {
    state.minute=at
    state.finished=at===story.duration
    return mission(city,story,state,engine.metrics(state))!
  }
  return { ...ctx, state, mark, check }
}

test('Vero señala el encargo en el momento de calma y prioriza un déficit al minuto siguiente',()=>{
  const {city,story:source}=episodes[0]
  const story:Story={...source,events:[],supply:[[0,1500],[139,150]]}
  const engine=createEngine(city,story,{sources:true})
  let game=engine.createGame()
  const suggest=()=>advice({city,story,game,engine,metrics:engine.metrics(game)})
  while(game.minute<137)game=engine.step(game)
  assert.doesNotMatch(suggest()!.text,/330 min/)
  game=engine.step(game)
  const tip=suggest()!
  assert.equal(tip.key,'discover:mission')
  assert.equal(tip.focus.kind,'mission')
  assert.match(tip.text,/330 min con Centro a pleno/)
  game=engine.step(game)
  assert.notEqual(suggest()?.focus.kind,'mission')
  assert.ok(engine.metrics(game).margin<0)
})

test('Los seis encargos se anuncian a tiempo y tienen un cierre evaluable',()=>{
  const starts=[138,360,198,225,270,324]
  for(const [chapter,at] of starts.entries()){
    const {check,story,mark}=setup(chapter)
    const times=missionDeadlines(story)
    assert.equal(times.at(-1),story.duration)
    assert.deepEqual(times,[...new Set(times)].sort((a,b)=>a-b))
    assert.equal(check(at-1).secondary,undefined)
    const extra=check(at).secondary!
    assert.equal(extra.status,'open')
    assert.equal(extra.progress,0)
    assert.equal(extra.recovery,false)
    assert.ok(extra.target>0)
    mark(at,'norte','full')
    mark(at,'oeste','full')
    assert.equal(check(story.duration).secondary?.status,'won')
    assert.equal(check(story.duration).secondary?.progress,extra.target)
  }
})

test('Un corte prematuro da una oportunidad de recuperación sin regalar la segunda estrella',()=>{
  const {check,mark,state,engine,story}=setup(0)
  mark(60,'este','off','trip')
  assert.equal(check(60).status,'lost')
  const extra=check(60).secondary!
  assert.equal(extra.recovery,true)
  assert.equal(extra.zone,'este')
  assert.equal(extra.from,60)
  mark(60,'este','full')
  mark(60,'este','limited')
  mark(60,'este','off')
  assert.equal(check(90).secondary?.progress,0)
  mark(90,'este','full')
  assert.equal(check(100).secondary?.progress,10)
  const goal=check(story.duration)
  assert.equal(goal.secondary?.status,'won')
  assert.equal(goal.status,'lost')
  assert.equal(starsFor(state,goal,100,0),1)
  const summary=summerRecord(state,engine.metrics(state),engine.report(state),1,goal)
  assert.equal(summary.extra,true)
  assert.equal(finishRecord(state,60,false,summary).summary?.extra,true)
})

test('A medianoche el barrio con más espera queda fijado con el historial anterior al brindis',()=>{
  const {check,mark}=setup(1)
  mark(150,'este','limited')
  mark(202,'centro','off')
  const goal=check(360)
  assert.equal(goal.status,'lost')
  assert.equal(goal.secondary?.zone,'centro')
  mark(360,'centro','full')
  mark(360,'este','off')
  mark(370,'centro','limited')
  const later=check(480).secondary!
  assert.equal(later.zone,'centro')
  assert.equal(later.progress,10)
  assert.equal(later.status,'lost')
})

test('El clásico guarda el minuto exacto del fracaso aunque el encargo se consulte sólo al final',()=>{
  const {check,mark,city}=setup(3)
  for(const z of city.zones)mark(120,z.id,z.id==='norte'?'full':'off')
  assert.equal(check(135).secondary,undefined)
  const goal=check(136)
  assert.equal(goal.secondary?.from,136)
  assert.equal(goal.secondary?.recovery,true)
  mark(185,goal.secondary!.zone,'full')
  assert.equal(check(420).secondary?.from,136)
  assert.equal(check(420).secondary?.status,'won')
})

test('El encargo del clásico cuenta solamente minutos simultáneos con semáforos en ambos sectores',()=>{
  const {check,mark}=setup(3)
  mark(225,'norte','off')
  mark(230,'centro','off')
  mark(230,'norte','limited')
  mark(245,'centro','limited')
  assert.equal(check(246).secondary?.progress,1)
  assert.equal(check(380).secondary?.status,'won')
})

test('Una inspección terminada activa la avenida sin cambiar después el comienzo ni la misión principal',()=>{
  const {check,state}=setup(4)
  state.claim={at:205,zone:'oeste',status:'fixed',from:'Lili',text:'Aviso',verifiedAt:220,endedAt:243}
  assert.equal(check(243).secondary?.from,243)
  assert.equal(check(270).secondary?.from,243)
  state.claim.endedAt=312
  assert.equal(check(312).secondary?.from,270)
  assert.equal(check(360).status,'won')
})

test('Retomar un turno no duplica minutos, ni depende del texto de los mensajes',()=>{
  const {city,story,engine,fresh}=setup(0)
  let g=fresh()
  while(g.minute<450){
    if(g.decision)g=engine.order(g,{type:'choice',id:g.decision.options[0].id})
    g=engine.step(g)
  }
  const check=(s:Game)=>mission(city,story,s,engine.metrics(s))?.secondary
  assert.equal(check(g)?.recovery,true)
  const restored=engine.load(engine.save(g))!
  assert.deepEqual(check(restored),check(g))
  for(const m of restored.messages)m.text='Parte actualizado'
  assert.deepEqual(check(restored),check(g))
})

function next(tweaks:Partial<HandOff>={},bond=75,extra:boolean|undefined=true):Run {
  const handoff:HandOff={episode:'guardia-diciembre',score:76,choices:{madrugada:'camion'},helped:true,
    summary:{stars:2,offline:0,worstZone:'este',homeOutage:0,yerbaOutage:5,hospitalMinutes:0,trips:1,waterMinutes:0,
      trust:60,familyTrust:bond,extra},...tweaks}
  return {chapter:1,difficulty:'normal',seed:42,advanced:false,handoff}
}

test('El relevo acredita la palabra, la inspección y el encargo por separado, una sola vez',()=>{
  const ordinary=next()
  const kept=next({pledge:'kept'})
  const missed=next({pledge:'missed'})
  assert.equal(legacy(kept)?.trust,16)
  assert.equal(legacy(missed)?.trust,4)
  assert.equal(legacy(ordinary)?.trust,10)
  assert.equal(legacy(next({helped:false}))?.trust,-1)
  assert.equal(legacy(next({},75,false))?.trust,6)
  const prior=next()
  delete prior.handoff!.summary!.extra
  assert.equal(legacy(prior)?.trust,4)
  const {engine,fresh}=scenario(kept)
  const g=fresh()
  assert.equal(g.trust,92)
  assert.deepEqual(engine.load(engine.save(g)),g)
  assert.ok(validRun(ordinary,1))
  assert.ok(!validRun(JSON.parse(JSON.stringify(ordinary).replace('"extra":true','"extra":1')),1))
})

test('Los recuerdos de casa cambian el chat y el final familiar, nunca los diarios o la confianza pública',()=>{
  const a=scenario(next({},75)),b=scenario(next({},46))
  const x=a.fresh(),y=b.fresh()
  assert.notDeepEqual(x.family!.entries,y.family!.entries)
  assert.deepEqual({...x,family:undefined},{...y,family:undefined})
  assert.deepEqual(frontPage(a.city,a.story,x,a.engine.metrics(x)),frontPage(b.city,b.story,y,b.engine.metrics(y)))
  const ending=(bond:number)=>summerEnding(episodes.map(({story})=>({...next({},bond).handoff!,episode:story.id})))!
  assert.notEqual(ending(75).family[2].text,ending(46).family[2].text)
  assert.deepEqual(ending(75).news,ending(46).news)
  assert.match(ending(75).news.hora,/6 de 6 encargos/)
})
