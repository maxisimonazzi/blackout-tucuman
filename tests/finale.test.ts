import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { HandOff, SummerRecord } from '../src/campaign'
import { summerEnding } from '../src/finale/story'
import { broadcasts } from '../src/broadcast'

const ids = ['guardia-diciembre','navidad','cerro','clasico','madrugada','blackout']
function history(score: number, last: Partial<SummerRecord> = {}): HandOff[] {
  return ids.map((episode,i):HandOff=>({
    episode,score,choices:i===5 ? {amanecer:'servicios',prioridad:'pozos'} : {silencio:'corregir'},
    helped:i%2===1,pledge:i%2===1?'kept':'missed',
    summary:{
      stars:i>=2?3:2,offline:0,worstZone:'centro',hospitalMinutes:0,
      homeOutage:90,yerbaOutage:65,trips:1,waterMinutes:0,trust:66,familyTrust:60,
      ...(i===5?last:{}),
    },
  }))
}

test('El epílogo necesita las seis guardias, conserva el orden del verano y no altera los informes',()=>{
  const records=history(91)
  const before=JSON.stringify(records)
  const full=summerEnding(records)!
  assert.equal(summerEnding(records.slice(1)),undefined)
  assert.equal(summerEnding([...records.slice(1),records[1]]),undefined)
  assert.deepEqual(summerEnding([...records].reverse()),full)
  assert.equal(JSON.stringify(records),before)
  assert.equal(full.stars,16)
  assert.equal(full.book.checked,3)
  assert.equal(full.book.kept,3)
  assert.equal(full.memories.length,6)
  assert.match(full.memories[4].note,/Corregimos/)
  assert.equal(full.kind,'heroe')
})

test('Cinco desenlaces distinguen el cierre, la casa, la reserva hospitalaria y la espera de Yerba Buena',()=>{
  const hero=summerEnding(history(88))!
  const normal=summerEnding(history(76))!
  const west=summerEnding(history(77,{worstZone:'yerba',yerbaOutage:120}))!
  const home=history(90,{homeOutage:120})
  home[5].choices.prioridad='sala'
  const family=summerEnding(home)!
  const blackout=summerEnding(history(50,{offline:101000}))!
  const endings=[hero,normal,west,family,blackout]
  assert.deepEqual(endings.map(e=>e.kind),['heroe','oficina','yerba','casa','apagon'])
  assert.equal(new Set(endings.flatMap(e=>Object.values(e.headlines))).size,15)
  for(const ending of endings){
    assert.equal(new Set(Object.values(ending.news)).size,3)
    assert.doesNotMatch(JSON.stringify(ending),/undefined|\bNaN\b/)
    assert.doesNotMatch(JSON.stringify(ending.news),/Mamá|Fede|vínculo/i)
  }
  assert.match(west.fact,/YB Oeste/)
  assert.match(summerEnding(history(81,{worstZone:'marcos',yerbaOutage:141}))!.fact,/YB Este/)
  assert.equal(summerEnding(history(44))!.kind,'apagon')
  assert.equal(summerEnding(history(90,{offline:2}))!.kind,'oficina')
  home[5].summary!.hospitalMinutes=15
  assert.notEqual(summerEnding(home)!.kind,'casa')
  home[5].summary!.offline=106000
  assert.equal(summerEnding(home)!.kind,'apagon')
})

test('Las 18 estrellas de los seis informes recientes tienen prioridad sobre la espera de un barrio',()=>{
  const records=history(87,{worstZone:'yerba',yerbaOutage:159})
  for(const h of records) h.summary!.stars=3
  assert.equal(summerEnding(records)!.kind,'heroe')
  records[2].summary!.stars=2
  assert.equal(summerEnding(records)!.kind,'yerba')
})

test('Sin resúmenes históricos se omiten las estrellas y no se atribuyen resultados desconocidos a los barrios',()=>{
  const old=history(94).map(({summary,pledge,...r})=>r)
  old[0].classic=true
  const result=summerEnding(old)!
  assert.equal(result.kind,'oficina')
  assert.equal(result.stars,undefined)
  assert.equal(result.book.total,5)
  assert.equal(result.offline,undefined)
  assert.equal(result.book.promises,0)
  assert.doesNotMatch(result.fact,/Yerba|Sur|hospital|toda la ciudad/i)
  assert.match(result.news.vereda,/no registró compromisos/)
})

test('El recado de Mamá refleja el vínculo y la radio cuenta con un cierre propio',()=>{
  const strong=summerEnding(history(76,{familyTrust:78}))!
  const weak=summerEnding(history(76,{familyTrust:44}))!
  assert.notEqual(strong.family[0].text,weak.family[0].text)
  assert.deepEqual(strong.news,weak.news)
  assert.equal(broadcasts[6].file,'fm-cierre.mp3')
  assert.match(broadcasts[6].text,/Hasta la próxima, Tucumán/)
})
