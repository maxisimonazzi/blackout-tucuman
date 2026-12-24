import {test} from 'node:test'
import assert from 'node:assert/strict'
import {episodes,prepareEpisode} from '../src/content'
import {createEngine,type Message} from '../src/core'
import {callsFor,cartoon,claimNote,claimTitle,conversations,headline,newCount,pledgeSummary,published} from '../src/phone/inbox'
import {pressTitle} from '../src/phone/vereda'

test('Bandeja de guardia ordenada, sin avisos duplicados, con novedades por conversación',()=>{
  const entries:Message[]=[
    {id:1,minute:0,kind:'radio',from:'Vero · Despacho',text:'Inicio'},
    {id:2,minute:20,kind:'neighbor',from:'Beto · Sur',text:'Aviso',zone:'sur'},
    {id:3,minute:21,kind:'alert',from:'Avería · Sur',text:'Falla',zone:'sur',mode:'off'},
    {id:4,minute:23,kind:'system',from:'Cuadrilla 1',text:'Salimos',zone:'sur'},
    {id:5,minute:24,kind:'neighbor',from:'Beto · Sur',text:'¿Ya vienen?',zone:'sur'},
    {id:6,minute:25,kind:'system',from:'Centro',text:'Limitado',zone:'centro',mode:'limited'},
    {id:7,minute:30,kind:'success',from:'Cuadrilla 1',text:'Listo',zone:'sur'},
  ]
  const threads=conversations(entries,25)
  assert.deepEqual(threads.map(t=>t.title),['Registro de red','Beto','Cuadrillas','Vero'])
  assert.deepEqual(threads.map(t=>newCount(t,3)),[1,1,1,0])
  assert.deepEqual(threads.flatMap(t=>t.entries.map(m=>m.id)).sort(),[1,2,3,4,5,6])
  assert.equal(threads[1].detail,'Sur')
  assert.equal(threads[2].entries.at(-1)?.zone,'sur')
})

test('El pronóstico no revela partes futuros ni modifica el guion',()=>{
  const parts=[{at:0,text:'A'},{at:125,text:'B'},{at:246,text:'C'}]
  assert.deepEqual(published(parts,-1),[])
  assert.deepEqual(published(parts,125).map(p=>p.text),['B','A'])
  assert.deepEqual(parts.map(p=>p.text),['A','B','C'])
})

test('El compromiso al aire muestra su vencimiento y mantiene el resultado aun si cambia la red',()=>{
  const {city,story}=prepareEpisode(0,13,'normal')
  const e=createEngine(city,story)
  let g=e.order(e.createGame(),{type:'mode',zone:'sur',mode:'limited'})
  g=e.order(g,{type:'promise',zone:'sur'})
  assert.ok(g.pledge)
  assert.equal(pledgeSummary(g.pledge,g.minute).title,'Promesa al aire')
  assert.match(pledgeSummary(g.pledge,g.pledge.due-10).detail,/10 min/)
  assert.equal(conversations(g.messages,g.minute)[0].channel,'fm')
  assert.match(pledgeSummary({...g.pledge,status:'kept'},g.pledge.due+6).title,/cumplida/)
  assert.match(pledgeSummary({...g.pledge,status:'missed'},g.pledge.due+6).title,/incumplida/)
})

test('Cada capítulo conserva la respuesta y su consecuencia recién después del llamado',()=>{
  for(let i=0;i<episodes.length;i++) {
    const {story,city}=prepareEpisode(i,13,'normal')
    const e=createEngine(city,story)
    let g=e.createGame()
    assert.deepEqual(callsFor(story,g),[])
    while(!g.finished&&!g.decision) g=e.step(g)
    assert.ok(g.decision)
    assert.deepEqual(callsFor(story,g),[])
    const option=g.decision.options[1]
    const after=e.order(g,{type:'choice',id:option.id})
    const saved=e.load(e.save(after))
    assert.ok(saved)
    const list=callsFor(story,saved)
    assert.equal(list.length,1)
    assert.equal(list[0].at,g.minute)
    assert.equal(list[0].answer,option.label)
    assert.equal(list[0].result,option.result)
    assert.doesNotMatch(JSON.stringify(list),/\boptions\b/)
    assert.deepEqual(callsFor(story,{...saved,minute:g.minute-1}),[])
  }
})

test('El teléfono no revela la causa del reclamo antes de la verificación',()=>{
  const {city,story}=prepareEpisode(0,77,'normal')
  const e=createEngine(city,story)
  const g=e.createGame()
  const pending={zone:'sur',from:'Beto',at:0,text:'¿Vienen?',status:'pending'} as const
  assert.equal(claimNote(pending,g),pending.text)
  const checking={...pending,status:'checking',crewId:2} as const
  assert.match(claimNote(checking,g),/cuadrilla 2/i)
  assert.doesNotMatch(claimNote(checking,g),/falla|transitoria|reparación/)
  assert.match(claimTitle({...checking,status:'repairing'}),/reparación/i)
  const off=e.order(g,{type:'mode',zone:'sur',mode:'off'})
  assert.match(claimNote({...checking,status:'fixed'},off),/restricciones/)
  assert.match(claimNote({...checking,status:'clear'},off),/restricciones/)
})

test('La portada y la viñeta responden a hechos observables en el tablero',()=>{
  const {city,story}=prepareEpisode(0,7,'normal')
  const e=createEngine(city,story)
  const g=e.createGame()
  const off=city.zones.reduce((state,z)=>e.order(state,{type:'mode',zone:z.id,mode:'off'}),g)
  assert.equal(e.metrics(off).coverage,0)
  assert.match(headline(city,off,e.metrics(off)).head,/Apagón/)
  assert.notEqual(headline(city,g,e.metrics(g)).head,headline(city,off,e.metrics(off)).head)
  assert.notDeepEqual(cartoon(city.id,story.id,e.metrics(g)),cartoon(city.id,story.id,e.metrics(off)))
  assert.equal(cartoon('otra','otra',{temperature:20,weather:'sun',coverage:100}).length,2)
})

test('Cada respuesta de Tucumán tiene su propio titular y otro escenario puede usar el texto de su opción',()=>{
  const unique=new Set<string>()
  for(const {story,city} of episodes.filter(e=>e.city.id==='tucuman')){
    for(const e of story.events){
      if(e.type!=='decision')continue
      for(const option of e.decision.options){
        const [call]=callsFor(story,{minute:e.at,choices:{[e.decision.id]:option.id}})
        assert.ok(call)
        const title=pressTitle(city.id,story.id,call)
        assert.notEqual(title,option.label)
        assert.equal(pressTitle('otra',story.id,call),option.label)
        assert.equal(unique.has(title),false)
        unique.add(title)
      }
    }
  }
  assert.ok(unique.size>0)
})
