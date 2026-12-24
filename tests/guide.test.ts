import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scenario} from '../src/campaign'
import type {Command,Game} from '../src/core'
import {advice,type Advice} from '../src/coach/advice'
import {exampleZone,guideAdvice,marginChange,stages,tourStep} from '../src/coach/guide'

function shift(chapter=0,advanced=false){
  const {city,engine:e,story,fresh}=scenario({chapter,advanced,seed:42,difficulty:'normal'})
  const board=(game:Game,selected='')=>({
    game,metrics:e.metrics(game),city,selected,layer:'grid' as const,preview:(c:Command)=>e.preview(game,c),
  })
  const ask=(g:Game,selected='')=>advice({...board(g,selected),story,engine:e})
  return {e,board,fresh,ask}
}

test('Los seis pasos de las seis fechas son de lectura y respetan la falta de enlace',()=>{
  for(let i=0;i<6;i++)for(const advanced of [true,false]){
    const {fresh,e,board,ask}=shift(i,advanced)
    const game=fresh(), raw=e.save(game)
    const zone=exampleZone(board(game),ask(game))
    assert.equal(zone,i===5?'norte':'centro')
    const cards=stages.map(stage=>tourStep(stage,board(game,stage==='preview'||stage==='back'?zone:''),zone,''))
    assert.deepEqual(cards.map(c=>c.step),[1,2,3,4,5,6])
    assert.match(cards[0].target,/data-mission/)
    assert.match(cards[1].target,/data-generation/)
    assert.ok(cards[2].target.includes(zone))
    assert.match(cards[3].target,i===5?/margin/:/limited/)
    assert.match(cards[3].action!,/Ya lo vi/)
    assert.match(cards[4].target,/back/)
    assert.match(cards[5].target,/clock/)
    assert.equal(e.save(game),raw)
  }
})

test('Ante una pérdida de potencia Vero explica el siguiente gesto según lo que está a la vista',()=>{
  const {e,fresh,board,ask}=shift()
  let g=fresh()
  for(let i=0;i<55;i++)g=e.step(g)
  assert.equal(ask(g),undefined)
  g=e.order(g,{type:'choice',id:'galerias'})
  const tip=ask(g)!
  const z=exampleZone(board(g),tip)
  assert.equal(z,'centro')
  assert.match(guideAdvice(board(g),tip).target,/centro/)
  assert.match(guideAdvice(board(g,'sur'),tip).target,/back/)
  assert.match(guideAdvice({...board(g),layer:'crew'},tip).target,/tk-head/)
  assert.match(guideAdvice({...board(g),layer:'places'},tip).target,/grid/)
  assert.match(guideAdvice(board(g,z),ask(g,z)!).target,/limited/)
  assert.match(tourStep('clock',board(g),z,'').target,/vero-help/)
  assert.match(tourStep('preview',board(g,z),z,'').text,/déficit/)
  const after=e.order(g,{type:'mode',zone:z,mode:'limited'})
  const text=marginChange(e.metrics(g).margin,e.metrics(after).margin)
  assert.ok(tourStep('back',board(after,z),z,text).text.includes(text))
})

test('El recorrido se adapta a averías, órdenes bloqueadas y al desvío hacia otra ficha',()=>{
  const {fresh,e,ask,board}=shift(2)
  let g=fresh()
  while(!g.stats.faults){
    if(g.decision)g=e.order(g,{type:'choice',id:g.decision.options[0].id})
    g=e.step(g)
  }
  const fault=Object.keys(g.zones).find(id=>!!g.zones[id].fault)!
  const guided=tourStep('preview',board(g,fault),fault,'')
  assert.match(guided.target,/fault-box/)
  assert.match(guided.text,/móviles/)
  assert.match(tourStep('zone',board(g,'sur'),fault,'').target,/back/)
  const dispatch:Advice={...ask(g)!,focus:{kind:'dispatch',zone:fault}}
  assert.ok(guideAdvice(board(g),dispatch).target.includes(fault))
  assert.match(guideAdvice(board(g,fault),dispatch).target,/data-quick="dispatch"/)
  assert.match(guideAdvice(board(g,'oeste'),{...dispatch,focus:{kind:'inspect',zone:'oeste'}}).target,/data-quick="inspect"/)
})
