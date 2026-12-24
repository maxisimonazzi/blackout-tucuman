import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createEngine,type City,type Game,type Story} from '../src/core'
import {activeZones,outlook,signalDelay,travelDelay} from '../src/core/crisis'
import {scenario} from '../src/campaign'
import {familyPrompt} from '../src/family/engine'
import {tucumanTeams} from '../src/core/tucumanTeams'

const city:City={
  id:'valle',name:'Ciudad del Valle',crewCount:2,
  zones:['centro','barrio'].map(id=>({id,name:id,description:'Barrio de prueba',users:50,baseMW:52,profile:[[0,1]],travel:16}))
}
const story:Story={
 id:'lluvia',title:'Guardia de prueba',date:'Diciembre',intro:'Guardia sin decisiones',
 start:1390,duration:210,supply:[[0,500]],temperature:[[0,31]],weather:[[0,'sun']],
 endings:{excellent:'A',good:'B',poor:'C',bad:'D'},
 events:[
   {at:38,type:'message',kind:'neighbor',zone:'centro',from:'Vecina',text:'¿Falta mucho?'},
   {at:38,type:'message',kind:'alert',zone:'centro',from:'Guardia',text:'Se requiere atención.'},
   {at:80,type:'fault',zone:'barrio',repair:22,job:'Revisión del barrio.'},
   {at:207,type:'message',kind:'neighbor',zone:'centro',from:'Vecina',text:'Último mensaje.'},
 ],
}
const e=createEngine(city,story,{urban:true})
const start=()=>e.order(e.createGame(),{type:'mode',mode:'off',zone:'centro'})
const at=(g:Game,minute:number)=>{
 while(g.minute<minute)g=e.step(g)
 return g
}

test('Las consecuencias de un corte escalan con el tiempo y ceden con la recuperación',()=>{
 const g=start()
 const before=at(g,9)
 assert.equal(activeZones(before),0)
 const ten=e.step(before)
 assert.equal(travelDelay(ten,'centro'),6)
 assert.equal(travelDelay(before,'centro'),0)
 assert.equal(outlook(ten.crisis!.zones.centro,'off')!.minutes,25)
 const blind=at(ten,35)
 assert.equal(signalDelay(blind,'centro'),12)
 assert.equal(signalDelay(blind,'barrio'),0)
 assert.equal(activeZones(blind),1)
 const blocked=at(blind,75)
 assert.equal(travelDelay(blocked,'centro'),18)
 assert.equal(blocked.crisis!.stats.protests,1)
 const half=e.order(blocked,{type:'mode',zone:'centro',mode:'limited'})
 assert.equal(half.crisis!.zones.centro.strain,75)
 assert.equal(travelDelay(e.step(half),'centro'),6)
 const recovered=at(half,130)
 assert.equal(signalDelay(recovered,'centro'),0)
 assert.equal(travelDelay(recovered,'centro'),6)
 const full=e.order(recovered,{type:'mode',zone:'centro',mode:'full'})
 assert.equal(outlook(full.crisis!.zones.centro,'full')!.minutes,4)
 assert.equal(travelDelay(at(full,134),'centro'),0)
 assert.equal(g.crisis!.zones.centro.strain,0)
 assert.deepEqual(e.load(e.save(blocked)),blocked)
})

test('La cola conserva origen y hora, respeta alertas, vuelve al recuperar la señal y se vacía al cerrar',()=>{
 const g=at(start(),38)
 assert.equal(g.crisis?.queued.length,1)
 assert.equal(g.messages.at(-1)?.kind,'alert')
 assert.ok(!g.messages.some(m=>m.text==='¿Falta mucho?'))
 const restored=e.load(e.save(g))!
 assert.deepEqual(restored,g)
 const msg=at(restored,50).messages.find(m=>m.sentAt===38)!
 assert.equal(msg.minute,50)
 assert.equal(msg.from,'Vecina')
 const early=at(e.order(restored,{type:'mode',zone:'centro',mode:'full'}),49)
 assert.equal(early.messages.find(m=>m.sentAt===38)!.minute,40)
 const end=at(g,210)
 assert.equal(end.messages.filter(m=>m.sentAt===38).length,1)
 assert.equal(end.messages.find(m=>m.sentAt===207)?.minute,210)
 assert.equal(end.crisis!.queued.length,0)
 assert.deepEqual(e.load(e.save(end)),end)
})

test('Tránsito cubre un sector durante 45 minutos. Los viajes aceptados mantienen el plan inicial',()=>{
 let g=at(start(),155)
 const send={type:'dispatch',zone:'barrio'} as const
 const corridor={type:'corridor',zone:'barrio'} as const
 const normal=e.preview(g,send)
 assert.equal(normal.plan?.delay,18)
 const without=e.order(g,send)
 const routed=e.order(without,corridor)
 assert.equal(routed.crews[0].end,without.crews[0].end)
 g=e.order(g,corridor)
 assert.equal(e.preview(g,send).minutes,normal.minutes-18)
 assert.ok(!e.preview(g,{type:'corridor',zone:'centro'}).ok)
 const free=at(e.load(e.save(g))!,200)
 assert.equal(free.crisis!.corridor,undefined)
 assert.equal(e.preview(free,corridor).minutes,10)
 assert.equal(e.order(free,{type:'corridor',zone:'ausente'}),free)
 assert.equal(e.preview(start(),corridor).ok,false)
})

test('Una ciudad sin configuración funciona sin tránsito, familia ni equipos locales',()=>{
 const bare=createEngine(city,story)
 const g=bare.createGame()
 assert.equal(g.crisis,undefined)
 assert.equal(g.family,undefined)
 assert.equal(bare.order(g,{type:'corridor',zone:'barrio'}),g)
 assert.equal(bare.order(g,{type:'family',id:'read'}),g)
 assert.equal(bare.load(e.save(start())),null)
})

test('Un guardado anterior con reparación pendiente conserva el trabajo al sumar las funciones nuevas',()=>{
 const {city,story,claim,engine}=scenario({chapter:0,seed:42,difficulty:'normal',advanced:true})
 const old=createEngine(city,story,{advanced:true,claim})
 let g=old.createGame()
 const fault=story.events.find(e=>e.type==='fault')!
 while(g.minute<fault.at){
   if(g.decision)g=old.order(g,{type:'choice',id:g.decision.options[0].id})
   g=old.step(g)
 }
 g=old.order(g,{type:'dispatch',zone:fault.zone})
 assert.ok(g.crews[0].zone)
 const next=engine.load(old.save(g))!
 assert.ok(next)
 assert.equal(next.crews.length,tucumanTeams.length)
 assert.equal(next.crews[0].end,g.crews[0].end)
 assert.equal(next.family?.since,g.minute)
 assert.deepEqual(next.messages,g.messages)
 assert.equal(activeZones(next),0)
 assert.deepEqual(engine.load(engine.save(next)),next)
})

test('Se rechazan colas inventadas, crisis imposibles y datos familiares manipulados',()=>{
 const sample=at(start(),38)
 for(const fn of [
  (g:Game)=>g.crisis!.queued[0].text='Ajeno',
  (g:Game)=>g.crisis!.queued[0].due++,
  (g:Game)=>g.crisis!.zones.centro.strain=74,
  (g:Game)=>g.crisis!.zones.barrio.protest=true,
  (g:Game)=>g.crisis!.corridor={zone:'x',until:52},
  (g:Game)=>g.crisis!.stats.delayed++,
 ]){
   const copy=structuredClone(sample)
   fn(copy)
   assert.equal(e.load(e.save(copy)),null)
 }
 const {fresh,engine}=scenario({chapter:0,seed:777,difficulty:'normal',advanced:false})
 let g=fresh()
 const id=familyPrompt(g)!.options[1].id
 g=engine.order(g,{type:'family',id})
 assert.equal(engine.order(g,{type:'family',id}),g)
 assert.deepEqual(engine.load(engine.save(g)),g)
 g.family!.bond=99
 assert.equal(engine.load(engine.save(g)),null)
})
