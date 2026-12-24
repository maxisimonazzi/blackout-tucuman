import {test} from 'node:test'
import assert from 'node:assert/strict'
import {begin,choose,engine,lesson,steps,type Practice} from '../src/training/practice'

const route=['deficit','centro-half','next','send','arrive','fix','sur-half','cool','sur-full','support','centro-full']
const walk=(state:Practice,to:string)=>{
  let p=state
  for(const id of route.slice(steps.indexOf(state.step))){
    if(p.step===to)break
    p=choose(p,id)
  }
  assert.equal(p.step,to)
  return p
}

test('La práctica usa el motor en una partida aislada y avanza solo con cada acción del jugador',()=>{
  let p=begin()
  const original=begin()
  const reference=engine.save(p.game)
  assert.equal(engine.metrics(p.game).margin,-14)
  assert.notEqual(p.game,original.game)
  for(const [i,id] of route.entries()){
    const old=engine.save(p.game)
    const copy=p
    assert.equal(copy.step,steps[i])
    assert.equal(lesson(copy).choices.filter(a=>!a.hint).length,1)
    assert.equal(choose(copy,'otra'),copy)
    for(const action of lesson(copy).choices.filter(a=>a.hint)){
      assert.equal(choose(copy,action.id),copy)
      assert.ok(action.hint)
    }
    p=choose(copy,id)
    assert.equal(engine.save(copy.game),old)
    assert.equal(p.step,steps[i+1])
    assert.equal(p.game.zones.norte.mode,'full')
    assert.equal(p.game.stats.trips,0)
  }
  assert.equal(p.step,'done')
  assert.equal(lesson(p).choices.length,0)
  assert.equal(choose(p,'centro-full'),p)
  assert.equal(engine.metrics(p.game).coverage,100)
  assert.equal(engine.metrics(p.game).margin,5)
  assert.equal(engine.save(original.game),reference)
  assert.equal(engine.save(begin().game),reference)
})

test('El viaje, el arreglo y la puesta en servicio son etapas distintas',()=>{
  const stable=walk(begin(),'stable')
  assert.equal(engine.metrics(stable.game).margin,6)
  const broken=choose(stable,'next')
  assert.ok(broken.game.zones.sur.fault)
  assert.equal(engine.metrics(broken.game).margin,46)
  const crew=choose(broken,'send')
  assert.equal(crew.game.crews[0].arrive,10)
  assert.equal(crew.game.crews[0].end,17)
  const repair=choose(crew,'arrive')
  assert.equal(repair.game.minute,10)
  assert.ok(!engine.preview(repair.game,{type:'mode',zone:'sur',mode:'full'}).ok)
  assert.equal(choose(repair,'sur-full'),repair)
  const ready=choose(repair,'fix')
  assert.equal(ready.game.minute,17)
  assert.equal(ready.game.stats.repairs,1)
  assert.equal(ready.game.zones.sur.fault,null)
  assert.equal(ready.game.zones.sur.mode,'off')
})

test('El pico impide volver sin déficit de golpe. Las dos esperas permiten recuperar la carga completa',()=>{
  const ready=walk(begin(),'start')
  const reconnect={type:'mode',zone:'sur',mode:'full'} as const
  assert.equal(engine.preview(ready.game,reconnect).margin,-4)
  const half=choose(ready,'sur-half')
  assert.equal(engine.metrics(half.game).zones.sur.surgeMW,5)
  assert.equal(engine.preview(half.game,reconnect).margin,-4)
  const cooled=choose(half,'cool')
  assert.equal(engine.metrics(cooled.game).zones.sur.surgeMW,0)
  assert.equal(engine.preview(cooled.game,reconnect).margin,1)
  const reserve=choose(cooled,'sur-full')
  assert.equal(engine.preview(reserve.game,{...reconnect,zone:'centro'}).margin,-24)
  const last=choose(reserve,'support')
  assert.equal(engine.metrics(last.game).time,'21:03')
  assert.equal(engine.metrics(last.game).margin,30)
})
