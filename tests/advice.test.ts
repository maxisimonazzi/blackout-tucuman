import test from 'node:test'
import assert from 'node:assert/strict'
import { advice } from '../src/coach/advice'
import { scenario } from '../src/campaign'
import { createEngine, type Game, type Story } from '../src/core'
import { city } from '../src/content/tucuman/city'
import { story as december } from '../src/content/tucuman/guardia'
import { decimal } from '../src/ui'

type Context = Pick<ReturnType<typeof scenario>,'engine'|'city'|'story'>
function ask(ctx:Context,game:Game,selected='',rotation=0) {
  const raw = ctx.engine.save(game)
  const tip = advice({...ctx,game,metrics:ctx.engine.metrics(game),selected,rotation})
  assert.equal(ctx.engine.save(game),raw)
  return tip
}

function lab(events:Story['events']=[],mw=920,advanced=false) {
  const story:Story = {...december,duration:180,events,weather:[[0,'sun']],temperature:[[0,35]],supply:[[0,mw]]}
  const engine = createEngine(city,story,{sources:true,advanced})
  return {story,engine,city}
}

test('Vero guía la restricción de la siesta una orden por vez, sin tocar hospital ni bombas',()=>{
  for (const difficulty of ['tranquila','normal','brava'] as const) for (const advanced of [false,true])
    for (const seed of [42,7,123,2026,482]) for (const id of ['galerias','combustible']) {
      const ctx=scenario({chapter:0,seed,difficulty,advanced})
      const e=ctx.engine
      let g=ctx.fresh()
      while(g.minute<55) g=e.step(g)
      assert(g.decision)
      assert.equal(ask(ctx,g),undefined)
      g=e.order(g,{type:'choice',id})
      const seen=new Set<string>()
      while(e.metrics(g).margin<0) {
        const tip=ask(ctx,g)!
        const f=tip.focus
        assert(f.kind==='zone' && f.mode==='limited')
        if(!seen.size) assert.equal(f.zone,'centro')
        assert.equal(seen.has(f.zone),false)
        seen.add(f.zone)
        assert.equal(ctx.city.zones.find(z=>z.id===f.zone)?.service,undefined)
        const concrete=ask(ctx,g,f.zone)!
        assert.deepEqual(concrete.focus,f)
        assert.equal(concrete.key,tip.key)
        assert.match(concrete.text,/Limitar al 50 %/)
        const command={type:'mode',mode:f.mode,zone:f.zone} as const
        const p=e.preview(g,command)
        const gain=p.margin-e.metrics(g).margin
        assert(p.ok && gain>0)
        assert(tip.text.includes(decimal(gain)))
        g=e.order(g,command)
        assert.equal(e.metrics(g).margin,p.margin)
      }
      assert(seen.size>=1 && seen.size<=5)
      assert(!ask(ctx,g)!.key.startsWith('deficit:'))
    }
})

test('La primera entrega fuerza otra pista. Con generación local se respeta la rama y su límite',()=>{
  for (const advanced of [false,true]) {
    const ctx=scenario({chapter:5,seed:42,difficulty:'normal',advanced})
    const e=ctx.engine
    let g=ctx.fresh()
    if(!advanced)g=e.order(g,{type:'choice',id:'later'})
    const first=ask(ctx,g)!
    assert.equal(first.focus.kind,advanced?'grid':'energy')
    if(g.grid){
      const local=e.order(g,{type:'generator',at:g.grid.routes.oeste})
      const f=ask(ctx,local)!.focus
      assert(f.kind==='zone' && f.mode==='limited')
      assert.equal(g.grid.routes[f.zone],local.grid!.generator)
      assert.equal(e.preview(local,{type:'mode',zone:f.zone,mode:f.mode}).margin,0)
    }
    for (let i=0;i<12;i++) {
      assert.equal(ask(ctx,g)!.key,first.key)
      g=e.step(g)
    }
    const restart=ask(ctx,g)!
    assert.notEqual(restart.key,first.key)
    assert.deepEqual(restart.focus,{kind:'zone',zone:'norte',mode:'limited'})
    g=e.order(g,{type:'mode',zone:'norte',mode:'limited'})
    const next=ask(ctx,g)!.focus
    assert(next.kind==='zone' && next.zone==='oeste')
  }
})

test('De avería a despacho y reconexión. No se recomienda volver con el arranque en déficit',()=>{
  const ctx=lab([{type:'fault',at:0,zone:'centro',repair:10,job:'Daño'}])
  const e=ctx.engine
  let g=e.createGame()
  const start=ask(ctx,g)!
  assert.deepEqual(start.focus,{kind:'dispatch',zone:'centro'})
  const cmd={type:'dispatch',zone:'centro'} as const
  const forecast=e.preview(g,cmd)
  assert(forecast.ok)
  assert(ask(ctx,g,'centro')!.text.includes(forecast.minutes+' min'))
  g=e.order(g,cmd)
  assert.equal(ask(ctx,g)!.focus.kind,'crews')
  while(g.minute<forecast.minutes)g=e.step(g)
  assert.deepEqual(ask(ctx,g)!.focus,{kind:'zone',zone:'centro',mode:'full'})
  const peak=e.preview(g,{type:'mode',zone:'centro',mode:'full'}).deltaMW
  const used=e.metrics(g).load
  const half=lab([],Math.ceil(used+peak*.65))
  assert.deepEqual(ask(half,g)!.focus,{kind:'zone',zone:'centro',mode:'limited'})
  const tight=lab([],Math.ceil(used+peak*.35))
  assert.notEqual(ask(tight,g)!.focus.kind,'zone')
})

test('Un reclamo se verifica igual si hay o no avería oculta. Nunca se despacha a un móvil ocupado',()=>{
  const base=lab()
  const cases=[true,false].map(real=>{
    const engine=createEngine(city,base.story,{sources:true,claim:{at:1,zone:'oeste',real}})
    const game=engine.step(engine.createGame())
    return ask({...base,engine},game,'oeste')
  })
  assert.deepEqual(cases[0],cases[1])
  assert.deepEqual(cases[0]!.focus,{kind:'inspect',zone:'oeste'})
  const busy=lab(['sur','este','norte'].map(zone=>({type:'fault',at:0,zone,job:'Avería',repair:20})))
  const e=busy.engine
  let g=e.createGame()
  assert.deepEqual(ask(busy,g)!.focus,{kind:'dispatch',zone:'norte'})
  for(const zone of ['sur','este']) g=e.order(g,{type:'dispatch',zone})
  assert.equal(ask(busy,g)!.focus.kind,'crews')
})

test('El unifilar avisa del calor local aunque haya margen general',()=>{
  const ctx=lab([],920,true)
  const e=ctx.engine
  let g=e.createGame()
  const bus=g.grid!.routes.centro
  for (const z of city.zones) g=e.order(g,{type:'transfer',zone:z.id,to:bus})
  assert(e.metrics(g).margin>0)
  assert.equal(ask(ctx,g)!.focus.kind,'grid')
  assert.match(ask(ctx,g)!.key,/^heat:/)
})

test('Las pistas tranquilas rotan entre controles presentes y cesan al cerrar el turno',()=>{
  const ctx=scenario({chapter:0,seed:42,difficulty:'normal',advanced:false})
  const g=ctx.fresh()
  const expected=['mission','energy','crews','phone','urban']
  for(let i=0;i<expected.length*2;i++){
    const tip=ask(ctx,g,'',i)!
    assert.equal(tip.focus.kind,expected[i%expected.length])
    assert.match(tip.key,/^discover:/)
  }
  const quiet=lab()
  const e=quiet.engine
  let last=e.createGame()
  while(!last.finished)last=e.step(last)
  assert.equal(ask(quiet,last),undefined)
})
