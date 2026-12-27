import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createEngine,type Game,type Story} from '../src/core'
import {city,story} from '../src/content'
import {scenario} from '../src/campaign'
import {frontPage,papers} from '../src/phone/newsroom'
import {column} from '../src/phone/column'
import {readers} from '../src/phone/readers'
import {archive} from '../src/phone/archive'

const day:Story={...story,events:[],supply:[[0,1200]],start:23*60+15}
const e=createEngine(city,day,{urban:true,family:true})
const read=(g:Game)=>frontPage(city,day,g,e.metrics(g))
const cut=(g:Game,id='centro')=>e.order(g,{type:'mode',zone:id,mode:'off'})
function advance(g:Game,target:number){
  while(g.minute<target)g=e.step(g)
  return g
}
function verify(cover:ReturnType<typeof frontPage>){
  const articles=[cover.hora,cover.vereda,cover.arde]
  assert.equal(new Set(articles.map(a=>a.head)).size,3)
  assert.equal(new Set(articles.map(a=>a.body)).size,3)
  for(const a of articles){
    assert.ok(a.body.trim()&&a.head.trim()&&a.section.trim())
    assert.doesNotMatch(a.head+' '+a.body,/\b(undefined|NaN|null|EDET|TRANSNOA|TRANSENER)\b|(?:^|\s)(?:a|de) el\s/i)
  }
  assert(city.zones.some(z=>z.id===cover.zone))
}

test('La prensa comparte la noticia y las cantidades. Los tres tratamientos son distintos',()=>{
  const g=cut(e.createGame())
  const cover=read(g)
  verify(cover)
  assert.equal(cover.topic,'cut')
  assert.equal(cover.zone,'centro')
  for(const a of [cover.hora,cover.vereda,cover.arde]){
    assert.match(a.head,/Centro/)
    assert.match(a.body,/42\.760/)
  }
  assert.equal(read(e.order(g,{type:'mode',zone:'centro',mode:'limited'})).topic,'limited')
  assert.equal(read(e.order(g,{type:'mode',zone:'centro',mode:'full'})).topic,'return')
  assert.deepEqual(read(e.load(e.save(g))!),cover)
})

test('La portada sigue la crisis urbana, el corredor y su liberación',()=>{
  const g=cut(e.createGame())
  for(const [minute,topic] of [[10,'traffic'],[35,'signal'],[75,'protest']] as const){
    const cover=read(advance(g,minute))
    assert.equal(cover.topic,topic)
    verify(cover)
  }
  const corridor=e.order(advance(g,75),{type:'corridor',zone:'centro'})
  assert.equal(read(corridor).topic,'corridor')
  assert.match(read(corridor).hora.body,/18 minutos/)
  assert.equal(read(advance(corridor,120)).topic,'protest')
})

test('Las tres notas distinguen entre prometer, cumplir y faltar a la palabra al cruzar medianoche',()=>{
  const start=e.order(cut(e.createGame()),{type:'promise',zone:'centro'})
  assert.equal(read(start).topic,'promise')
  assert.match(read(start).hora.head,/00:15/)
  const waiting=advance(start,59)
  const missed=e.step(waiting)
  const kept=e.step(e.order(waiting,{type:'mode',zone:'centro',mode:'full'}))
  assert.equal(read(missed).topic,'missed')
  assert.equal(read(kept).topic,'kept')
  verify(read(kept))
  verify(read(missed))
  const late=e.order(missed,{type:'mode',zone:'centro',mode:'full'})
  assert.equal(read(late).topic,'missed')
  assert.match(read(late).hora.body,/Ahora el Centro tiene luz/)
})

test('La redacción no puede leer chats privados, la opción de inspección oculta ni eventos futuros',()=>{
  const start=e.createGame()
  const privateChat=e.order(start,{type:'family',id:'helado-hour'})
  assert.deepEqual(read(start),read(privateChat))
  const safe=new Proxy(privateChat,{get(target,key){
    if(key==='family'||key==='claim')throw new Error('Datos privados')
    return Reflect.get(target,key)
  }})
  const schedule=new Proxy(day,{get(target,key){
    if(key==='events')throw new Error('Acceso anticipado')
    return Reflect.get(target,key)
  }})
  assert.deepEqual(frontPage(city,schedule,safe,e.metrics(start)),read(start))
  const other=frontPage({...city,id:'otra'},day,start,e.metrics(start))
  assert.equal(other.topic,'local')
  assert.equal(other.zone,'')
  assert.deepEqual(other.hora,other.arde)
})

test('Los seis arranques, las dos canchas y las siete zonas tienen una portada reproducible',()=>{
  const opening=new Set<string>()
  for(let chapter=0;chapter<6;chapter++){
    const {fresh,engine,story:s}=scenario({chapter,advanced:true,seed:42,difficulty:'normal'})
    const g=fresh()
    const page=frontPage(city,s,g,engine.metrics(g))
    verify(page)
    opening.add(page.hora.head)
    if(chapter===5)assert.equal(page.topic,'blackout')
    if(chapter===3)for(const id of ['norte','oeste']){
      const state=engine.order(g,{type:'mode',zone:id,mode:'off'})
      const cover=frontPage(city,s,state,engine.metrics(state))
      verify(cover)
      assert.equal(cover.topic,'stadium')
      assert.match(cover.arde.head,id==='norte'?/Monumental/:/Ciudadela/)
    }
  }
  assert.equal(opening.size,6)
  for(const zone of city.zones)verify(read(cut(e.createGame(),zone.id)))
})

test('Las tres crónicas reflejan la misma guardia y el comentario de Sintexto reacciona al corte',()=>{
  assert.deepEqual(Object.values(papers),['La Garcheta','el tucumeño','Sintexto Tucumán'])
  const state=cut(e.createGame())
  const notes=(['hora','vereda','arde'] as const).map(id=>column(city,state,e.metrics(state),id))
  assert.equal(new Set(notes.map(n=>n.title)).size,3)
  for(const note of notes){
    assert.equal(note.paragraphs.length,4)
    assert.match(note.paragraphs.join(' '),/42\.760/)
    for(const brand of ['EDETA','TRANSNOHAY','TRANSENERO','ERSIESTA'])
      assert.ok(note.paragraphs.join(' ').includes(brand))
  }
  assert.match(readers(city,state,'centro')[0].text,/EDETA LA CONCHA DE LA LORA/)
  assert.deepEqual(readers({...city,id:'otra'},state,'centro'),[])
  assert.match(readers(city,e.order(state,{type:'mode',zone:'centro',mode:'full'}),'centro')[0].text,/VOLVIÓ/)
  assert.doesNotMatch(JSON.stringify(notes),/Mamá|Fede|helado/)
})

test('El archivo real tiene nueve reseñas sin duplicados, todas con medio, tema y enlace HTTPS',()=>{
  assert.equal(archive.length,9)
  assert.doesNotMatch(JSON.stringify(archive), /\b(EDETA|TRANSNOHAY|TRANSENERO|ERSIESTA)\b/i)
  assert.equal(new Set(archive.map(a=>a.url)).size,9)
  assert.equal(archive.filter(a=>a.section==='Boleta').length,2)
  for(const item of archive){
    assert.equal(new URL(item.url).protocol,'https:')
    assert.ok(item.source&&item.section&&item.body&&item.title)
  }
})
