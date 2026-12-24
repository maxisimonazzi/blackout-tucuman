import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepareEpisode} from '../src/content'
import {createEngine,type Game} from '../src/core'
import {travelDelay} from '../src/core/crisis'
import {matchAt,hasStreets,scene,storyLine,timeOfDay} from '../src/street/model'
import {carryLights,litSince,lightWaves,LIGHT_TIME} from '../src/street/lights'
import {crossings} from '../src/terrain/crossings'

function fixture(index=0) {
  const {city,story}=prepareEpisode(index,61,'normal')
  const engine=createEngine(city,story,{urban:true})
  const game=engine.createGame()
  const look=(g:Game,id='sur')=>scene(g,engine.metrics(g),story.start,id)
  return {city,story,engine,game,look}
}

test('Siete cuadras independientes por guardia y dos estadios para el clásico',()=>{
  for(let n=0;n<6;n++){
    const {city,game,look}=fixture(n)
    const seen=new Set(city.zones.map(z=>look(game,z.id).place))
    assert.equal(seen.size,7)
    assert.equal(look(game).place,'home')
    assert.equal(look(game,'norte').place,n===3?'pitch':'clinic')
    assert.equal(look(game,'oeste').place,n===3?'screen':'shop')
    assert.equal(look(game).special,n===1?'holiday':n===3?'match':'normal')
    for(const z of city.zones)assert.ok(storyLine(look(game,z.id)).length>10)
  }
  assert.equal(hasStreets('otra'),false)
  const {game,look}=fixture()
  assert.equal(look({...game,cityId:'otra'}).place,'crossing')
})

test('El sol, la lluvia y el pitazo dependen del reloj de juego',()=>{
  assert.deepEqual([0,300,480,720,1020].map(t=>timeOfDay(13*60,t)),['day','day','night','night','night'])
  assert.equal(timeOfDay(23*60,8*60),'dusk')
  assert.deepEqual([119,120,164,165,179,180,229,230].map(matchAt),
    ['pre','playing','playing','break','break','playing','playing','exit'])
  const {game,story,look}=fixture(2)
  const at=story.weather.find(([,weather])=>weather==='storm')?.[0]
  assert.notEqual(at,undefined)
  const hill=look({...game,minute:at!},'yerba')
  assert.equal(hill.rain,true)
  assert.equal(hill.storm,true)
})

test('La casa distingue luz, limitación, avería y retorno sin alterar la red',()=>{
  const {game,look,engine}=fixture()
  const half=engine.order(game,{type:'mode',zone:'sur',mode:'limited'})
  const off=engine.order(half,{type:'mode',zone:'sur',mode:'off'})
  const back=engine.order(off,{type:'mode',zone:'sur',mode:'full'})
  assert.equal(look(game).restored,false)
  assert.equal(look(half).mode,'limited')
  assert.equal(look(off).mode,'off')
  assert.equal(look(back).restored,true)
  assert.equal(new Set([game,half,off,back].map(g=>storyLine(look(g)))).size,4)
  assert.equal(look({...back,minute:11}).restored,false)
  const broken=structuredClone(off)
  broken.zones.sur.fault={job:'Avería',since:0,repair:21}
  assert.equal(look(broken).stage,'Avería')
  assert.equal(game.zones.sur.outage,0)
})

test('Una crisis frena el tránsito y un corredor libera el paso sin prender semáforos',()=>{
  const {game,look}=fixture()
  assert.ok(game.crisis)
  game.crisis.zones.centro={strain:80,signals:true,protest:true,signalLost:true}
  const blocked=look(game,'centro')
  assert.ok(blocked.signals&&blocked.protest&&blocked.signalLost)
  assert.equal(travelDelay(game,'centro'),18)
  game.crisis.corridor={zone:'centro',until:45}
  assert.ok(look(game,'centro').corridor&&look(game,'centro').signals)
  assert.equal(travelDelay(game,'centro'),0)
  assert.doesNotMatch(storyLine(look(game,'centro')),/prendieron/)
})

test('Las luces vuelven por tandas, continúan entre minutos y no se repiten al cargar',()=>{
  const {game,engine}=fixture()
  const off=engine.order(game,{type:'mode',zone:'sur',mode:'off'})
  const full=engine.order(off,{type:'mode',zone:'sur',mode:'full'})
  carryLights(off,game,100)
  assert.equal(litSince(off,'sur'),undefined)
  carryLights(full,off,250)
  assert.equal(litSince(full,'sur'),250)
  const next=engine.step(full)
  carryLights(next,full,1250)
  assert.equal(lightWaves(next,250+LIGHT_TIME/2).sur,.5)
  assert.deepEqual(lightWaves(next,LIGHT_TIME+251),{})
  const loaded=engine.load(engine.save(full))
  assert.ok(loaded)
  carryLights(loaded,off,1400)
  assert.equal(litSince(loaded,'sur'),undefined)
  const cutAgain=engine.order(next,{type:'mode',zone:'sur',mode:'off'})
  carryLights(cutAgain,next,1600)
  assert.deepEqual(lightWaves(cutAgain,1650),{})
})

test('Solo se dibujan cruces donde se tocan vías de orientaciones distintas dentro de un sector',()=>{
  const points:[number,number][]=[[0,0],[50,0],[50,50],[0,50]]
  const nodes=crossings({roads:[
    {level:2,points:[[25,0],[25,25],[25,50]]},
    {level:2,points:[[0,25],[25,25],[50,25]]},
    {level:2,points:[[0,25],[25,25]]},
    {level:3,points:[[250,75],[250,250]]},
    {level:3,points:[[70,250],[250,250]]},
  ],areas:[],rivers:[],rails:[],landmarks:[]},{uno:points})
  assert.equal(nodes.length,1)
  assert.equal(nodes[0].zone,'uno')
  assert.deepEqual([nodes[0].x,nodes[0].y],[25,25])
})
