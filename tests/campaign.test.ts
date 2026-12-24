import { test } from 'node:test'
import assert from 'node:assert/strict'
import { episodes } from '../src/content'
import { notebook } from '../src/content/tucuman/cuaderno'
import { scenario, bestKey, key, recordKey, completed, readSaved, newRun, forgetSave, validRun, type HandOff, type Run } from '../src/campaign'

const first: HandOff = {episode:'guardia-diciembre',score:81,choices:{madrugada:'clubes'},helped:true}
const navidad: Run = {chapter:1,advanced:false,difficulty:'normal',seed:115}

test('El relevo modifica la nueva guardia sin cambiar al repetir ni afectar el escenario original',()=>{
  const base=scenario(navidad)
  const start=base.fresh()
  const next=scenario({...navidad,handoff:first})
  const other=scenario({...navidad,handoff:{...first,helped:false,choices:{madrugada:'camion'}}})
  assert.equal(next.fresh().trust,start.trust+12)
  assert.equal(other.fresh().water,start.water+14)
  assert.equal(other.fresh().trust,start.trust-3)
  assert.equal(scenario({...navidad,handoff:{...first,classic:true,helped:false}}).fresh().trust,start.trust+8)
  assert.deepEqual(next.engine.load(next.engine.save(next.fresh())),next.fresh())
  assert.deepEqual(base.fresh(),start)
})

test('El cuaderno combina los seis cierres en cualquier orden, respeta las omisiones y se actualiza al repetir',()=>{
  const notes: HandOff[]=episodes.map(({story},i)=>({...first,episode:story.id,score:70+i*2,pledge:i===1?'kept':i===2?'missed':undefined}))
  assert.equal(notebook(notes.slice(0,-1)),undefined)
  const end=notebook(notes)
  assert.ok(end)
  assert.equal(end.average,75)
  assert.equal(end.kept,1)
  assert.equal(end.promises,2)
  assert.equal(end.checked,6)
  assert.deepEqual(notebook([...notes].reverse()),end)
  notes[5].helped=false
  notes[5].choices={amanecer:'clubes'}
  const changed=notebook(notes)!
  assert.notEqual(changed.close,end.close)
  assert.notEqual(changed.intro,end.intro)
  assert.equal(changed.checked,5)
})

test('Cada capítulo conserva su propio guardado, la semilla y el relevo que recibió al inicio',()=>{
  const memory=new Map<string,string>()
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(id:string)=>memory.get(id)??null,
    removeItem:(id:string)=>memory.delete(id)
  }})
  try{
    memory.set('blackout.'+recordKey(0),JSON.stringify(first))
    const run=newRun(1,'brava',true,81252)
    assert.deepEqual(run.handoff,first)
    const {engine,fresh}=scenario(run)
    const game=engine.step(fresh())
    const saved={run,raw:engine.save(game),readId:1}
    memory.set('blackout.'+key(1),JSON.stringify(saved))
    memory.set('blackout.'+key(2),JSON.stringify(saved))
    assert.equal(readSaved(2),undefined)
    memory.set('blackout.'+recordKey(0),JSON.stringify({...first,helped:false}))
    assert.equal(completed(0)?.helped,false)
    const loaded=readSaved(1)!
    assert.deepEqual(saved,loaded)
    assert.deepEqual(scenario(loaded.run).engine.load(loaded.raw),game)
    assert.notEqual(bestKey(run),bestKey({...run,advanced:false}))
    assert.notEqual(bestKey(run),bestKey({...run,difficulty:'normal'}))
    forgetSave(1)
    assert.equal(readSaved(1),undefined)
    assert.equal(completed(0)?.score,81)
    assert.ok(memory.has('blackout.'+key(2)))
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})

test('Los ajustes inválidos o los relevos de otro capítulo no se usan para reconstruir una partida',()=>{
  assert.ok(validRun(navidad,1))
  for(const seed of [NaN,Infinity,0,-4,1.1,1000000])assert.equal(validRun({...navidad,seed},1),false)
  assert.equal(validRun({...navidad,classic:true},1),false)
  assert.equal(validRun({...navidad,handoff:{...first,episode:'navidad'}},1),false)
  assert.equal(validRun({...navidad,handoff:{...first,score:101}},1),false)
  assert.equal(validRun(navidad,0),false)
})
