import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync,readdirSync} from 'node:fs'
import {forCard,isCue,sequence,emergency} from '../src/coach/narration'
import spoken from '../src/coach/spoken.json'
import {scenario} from '../src/campaign'
import {advice} from '../src/coach/advice'

test('Vero tiene una toma local por frase y todas se pueden leer como MP3',()=>{
  const files=readdirSync('public/voz').sort()
  assert.deepEqual(files,Object.keys(spoken).map(k=>k+'.mp3').sort())
  assert.equal(files.length,55)
  for(const [key,words] of Object.entries(spoken)){
    const clip=readFileSync('public/voz/'+key+'.mp3')
    assert.ok(isCue(key)&&words.trim().length>8&&clip.length>10000,key)
    assert.equal(clip.subarray(0,3).toString(),'ID3')
  }
  assert.ok(!isCue('constructor')&&!isCue('../../cualquiera'))
})

test('La guía vincula cada audio al control visible y deja las cifras al tablero',()=>{
  const targets=['[data-mission]','[data-generation]','[data-vero-zone="centro"]','[data-vero-mode="limited"]','.ops .plain.back','[data-vero-clock]']
  assert.deepEqual(targets.map((target,i)=>forCard({target,step:i+1})),['mission','energy','zone','preview','back','clock'])
  assert.equal(forCard({target:targets[2],advice:'deficit:centro'}),'deficit')
  assert.equal(forCard({target:targets[3],advice:'restore:centro:limited'}),'partial')
  assert.equal(forCard({target:targets[3],advice:'deficit:centro'}),'limit')
  assert.equal(forCard({target:targets[4],followUp:true,advice:'deficit:este'}),'again')
  assert.equal(forCard({target:targets[4],response:'sent'}),'sent')
  assert.equal(forCard({target:'.gamebar .wiring',advice:'heat:C'}),'heat')
  assert.equal(forCard({target:'[data-quick="dispatch"]',advice:'dispatch:marcos'}),'dispatch')
  assert.equal(forCard({target:'[data-vero-help]',step:6}),'clock-red')
  assert.ok(emergency('heat:A')&&emergency('deficit:sur')&&!emergency('discover:phone'))
  const variant=sequence()
  assert.deepEqual(Array.from({length:4},()=>variant('deficit')),['deficit','deficit2','deficit3','deficit'])
  assert.equal(sequence()('deficit'),'deficit')
})

test('El brindis usa el porcentaje servido y respeta el margen de las dos órdenes',()=>{
  const s=scenario({chapter:1,seed:42,difficulty:'normal',advanced:false})
  const e=s.engine
  // Torna observables la carga y el objetivo sin anticipar incidentes.
  let g=s.fresh()
  while(g.minute<352){
    if(g.decision)g=e.order(g,{type:'choice',id:g.decision.options[0].id})
    for(const z of s.city.zones){
      if(g.zones[z.id].fault&&!g.crews.some(c=>c.zone===z.id))g=e.order(g,{type:'dispatch',zone:z.id})
    }
    g=e.step(g)
  }
  // Estado visible de una guardia con el Sur a la mitad a las 23:52.
  for(const z of s.city.zones){
    g.zones[z.id].mode=z.id==='sur'?'limited':'full'
    g.zones[z.id].surge=0
  }
  assert.ok(e.metrics(g).coverage<90)
  for(let i=0;i<3&&e.metrics(g).coverage<90;i++){
    const raw=e.save(g)
    const tip=advice({...s,game:g,metrics:e.metrics(g)})!
    assert.equal(raw,e.save(g))
    const f=tip.focus
    if(f.kind==='energy'&&tip.key==='reserve:peak')g=e.order(g,{type:'hydro',plan:'peak'})
    else if(f.kind==='zone'&&f.mode)g=e.order(g,{type:'mode',zone:f.zone,mode:f.mode})
    else assert.fail(tip.key)
    assert.ok(e.metrics(g).margin>=0)
  }
  assert.ok(e.metrics(g).coverage>=90)
})
