import {test} from 'node:test'
import assert from 'node:assert/strict'
import {city,story} from '../src/content'
import {createEngine,timeline,type Game} from '../src/core'

const engine=createEngine(city,story)

function checkTimes(g:Game){
  for(const z of city.zones){
    const track=timeline(g,z.id)
    let prev=0, outage=0
    for (const p of track){
      assert.equal(p.from,prev)
      assert.ok(p.to>p.from)
      prev=p.to
      outage+=(p.to-p.from)*(p.mode==='limited'?0.5:p.mode==='off'?1:0)
    }
    assert.equal(prev,g.minute)
    assert.equal(outage,g.zones[z.id].outage,z.name)
  }
}

test('La repetición conserva minutos y cortes aunque se ordene varias veces en pausa',()=>{
  let g=engine.createGame()
  g=engine.order(g,{type:'mode',zone:'centro',mode:'off'})
  g=engine.order(g,{type:'mode',zone:'centro',mode:'limited'})
  g=engine.step(g)
  g=engine.order(g,{type:'mode',zone:'centro',mode:'full'})
  g=engine.step(g)
  assert.deepEqual(timeline(g,'centro'),[{from:0,to:1,mode:'limited'},{from:1,to:2,mode:'full'}])
  checkTimes(g)
})

test('El informe reproduce las protecciones, las averías y la reconexión tras cargar',()=>{
  let g=engine.createGame()
  while(!g.finished){
    if(g.decision)g=engine.order(g,{type:'choice',id:g.decision.options[0].id})
    if(g.minute===357)g=engine.order(g,{type:'dispatch',zone:'marcos'})
    if(g.minute===420)g=engine.order(g,{type:'mode',zone:'marcos',mode:'full'})
    g=engine.step(g)
  }
  assert.ok(g.stats.trips>0)
  assert.equal(g.stats.repairs,1)
  const loaded=engine.load(engine.save(g))!
  checkTimes(loaded)
  const events=timeline(loaded,'marcos')
  assert.equal(events.find(p=>p.from<=400&&400<p.to)?.mode,'off')
  assert.equal(events.find(p=>p.from<=420&&420<p.to)?.mode,'full')
})
