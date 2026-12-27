import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createEngine, type Message, type Story } from '../src/core'
import { city, story } from '../src/content'
import { scenario } from '../src/campaign'
import { untilIncident } from '../src/rhythm/advance'
import { bulletin, groupMessages } from '../src/rhythm/radio'

function fixture(changes: Partial<Story> = {}) {
  const episode:Story = {
    ...story, id: 'ensayo', duration: 200, events: [], supply: [[0, 5000]],
    temperature: [[0, 28]], weather: [[0, 'clear']], ...changes,
  }
  const engine = createEngine(city, episode)
  return { city, story: episode, engine, start:engine.createGame() }
}

test('La radio retiene las alertas sin leer y agrupa sin perder partes ni zonas', () => {
  const notes: Message[] = [
    { id: 1, minute: 2, from: 'Agua', kind:'alert', text: 'Revisá el tanque' },
    { id: 2, minute: 3, from: 'Guardia', kind:'alert', text: 'Poco combustible', zone:'norte' },
    { id: 3, minute: 4, from: 'Beto', kind:'neighbor', text: '¿Ya volvió?' },
    { id: 4, minute: 6, from: 'FM', kind:'radio', text:'Seguimos al aire' },
    { id: 5, minute: 9, from: 'FM', kind:'radio', text:'Calor' },
  ]
  const fresh = bulletin(notes, 0)
  assert.equal(fresh?.alerts, 2)
  assert.equal(fresh?.message.zone, 'norte')
  assert.equal(bulletin(notes,2)?.grouped, 2)
  assert.equal(bulletin(notes,5)?.alerts, 0)
  const list = groupMessages(notes)
  assert.deepEqual(list.map(g=>g.items.length), [3,1,1])
  assert.deepEqual(list.flatMap(g=>g.items), notes.slice().reverse())
  assert.equal(bulletin([],0), undefined)
})

test('El salto atraviesa mensajes de color y frena en el primer déficit sin órdenes ni minutos extra', () => {
  const ctx = fixture({supply:[[0,5000],[43,0]],events:[
    { at:3, from:'Nico',type:'message',kind:'neighbor',text:'Estoy en la plaza.' },
    { at:12,from:'FM',type:'message',kind:'radio',text:'Seguimos.' },
  ]})
  const result = untilIncident(ctx,ctx.start)
  let manual = ctx.start
  for(let i=0;i<43;i++) manual=ctx.engine.step(manual)
  assert.equal(result.elapsed,43)
  assert.deepEqual(result.game,manual)
  assert.equal(result.game.stats.deficitMinutes,0)
  assert.equal(untilIncident(ctx,result.game).elapsed,0)
  assert.deepEqual(ctx.engine.load(ctx.engine.save(result.game)),manual)
})

test('La llamada detiene el reloj y queda pendiente aunque haya un parte posterior en el mismo minuto', () => {
  const event = story.events.find(e=>e.type==='decision')!
  const ctx = fixture({events:[{...event,at:22},{at:22,type:'message',kind:'neighbor',from:'Lili',text:'Hola'}]})
  const {game, elapsed}=untilIncident(ctx,ctx.start)
  assert.equal(elapsed,22)
  assert.ok(game.decision)
  assert.equal(untilIncident(ctx,game).elapsed,0)
})

test('Se detiene al aparecer una avería y al terminar el arreglo, sin reconectar por cuenta propia', () => {
  const ctx = fixture({events:[{type:'fault',at:15,zone:'sur',repair:5,job:'Falla'}]})
  const {game}=untilIncident(ctx,ctx.start)
  assert.equal(game.minute,15)
  const out=ctx.engine.order(game,{type:'dispatch',zone:'sur'})
  const done=untilIncident(ctx,out)
  assert.equal(done.game.minute,out.crews[0].end)
  assert.equal(done.game.zones.sur.fault,null)
  assert.equal(done.game.zones.sur.mode,'off')
})

test('Hay preaviso y se conserva el último minuto antes de una misión y del relevo', () => {
  const ctx = fixture({id:'navidad',duration:480})
  const first = untilIncident(ctx,ctx.start)
  assert.equal(first.game.minute,350)
  const last = untilIncident(ctx,first.game)
  assert.equal(last.game.minute,359)
  assert.equal(untilIncident(ctx,last.game).elapsed,0)
  const assignment=untilIncident(ctx,ctx.engine.step(last.game))
  assert.match(assignment.reason,/objetivos/)
  assert.ok(assignment.game.minute>360&&assignment.game.minute<470)
  const done=untilIncident(ctx,assignment.game)
  assert.equal(done.game.minute,470)
  assert.equal(untilIncident(ctx,done.game).game.minute,479)
})

test('Las seis guardias paran ante un riesgo sin pasar el comienzo de un calentamiento o el vencimiento de la familia', () => {
  let tested=0
  for (let chapter=0;chapter<6;chapter++) {
    const ctx=scenario({chapter,difficulty:'normal',seed:42,advanced:true})
    let g=ctx.fresh()
    while(!g.finished) {
      if(g.decision)g=ctx.engine.order(g,{type:'choice',id:g.decision.options[0].id})
      const hasRisk=ctx.engine.grid(g)?.buses.some(b=>b.tripIn!==null)
      const family=g.family?.talks.some(t=>t.until===g.minute+1&&!t.answer)
      if(hasRisk || family){
        assert.equal(untilIncident(ctx,g).elapsed,0)
        tested++
        if(family)break
      }
      g=ctx.engine.step(g)
    }
  }
  assert.ok(tested>0)
})
