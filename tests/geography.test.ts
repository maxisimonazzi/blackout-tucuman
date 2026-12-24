import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { city, episodes } from '../src/content'
import { cityMaps } from '../src/geo'
import { inside, validateAtlas } from '../src/geo/atlas'
import type { Point } from '../src/geo/types'

const read = async (path:string) => new Uint8Array(await readFile(new URL('../public/'+path,import.meta.url)))
const data = await cityMaps[city.id].load(read)
const { polygons, geo, notes, administrative } = data

function area(poly:Point[]) {
  let sum=0
  for (let i=0; i<poly.length; i++) {
    const [x,y]=poly[i], [a,b]=poly[(i+1)%poly.length]
    sum+=x*b-y*a
  }
  return Math.abs(sum)/2
}

function point(name:string) {
  const item=geo.landmarks.find(l=>l.name===name)
  assert.ok(item,'Falta '+name)
  return item.point
}

test('Cada historia tiene mapa, contornos y marcadores interiores para sus sectores',async()=>{
  for (const ep of episodes) {
    assert.ok(cityMaps[ep.city.id],ep.city.name)
    const map=await cityMaps[ep.city.id].load(read)
    validateAtlas(map,ep.city.zones)
  }
  assert.throws(()=>validateAtlas({...data,centers:{...data.centers,centro:point('Parque 9 de Julio')}},city.zones),/fuera del sector centro/)
})

test('Los sectores de cada municipio conservan su superficie',async()=>{
  const limits=JSON.parse(new TextDecoder().decode(await read('geo/limites.json'))) as Record<string,Point[]>
  for(const [town,ids] of Object.entries({capital:['oeste','norte','centro','este','sur'],yerba:['yerba','marcos']})){
    const total=ids.reduce((sum,id)=>sum+area(polygons[id]),0)
    assert.ok(Math.abs(total-area(limits[town]))<0.001,town+' · diferencia '+(total-area(limits[town])))
  }
})

test('Centro en las cuatro avenidas y microcentro dentro del área central',()=>{
  const core=notes!.centro.inset!.area
  assert.ok(core.every(p=>inside(p,polygons.centro)))
  for (const place of ['Plaza Independencia','Casa Histórica','Casa de Gobierno']){
    assert.ok(inside(point(place),core),place)
  }
  for (const place of ['Plaza Urquiza','Plaza San Martín']) {
    assert.ok(inside(point(place),polygons.centro),place)
    assert.equal(inside(point(place),core),false,place)
  }
  for(const place of ['Parque Avellaneda','Monumental José Fierro','Parque 9 de Julio','La Ciudadela']){
    assert.equal(inside(point(place),polygons.centro),false,place)
  }
  // Cuatro transectas por el centro. A ambos lados de cada avenida debe cambiar el sector.
  for(const [x,y,id] of [[1520,625,'norte'],[1520,960,'sur'],[1390,785,'oeste'],[1650,785,'este']] as const){
    assert.ok(inside([x,y],polygons[id]),id)
  }
})

test('Referencias de los dos municipios y casco de Villa Marcos Paz',()=>{
  const places:Record<string,string>={
    'Rotonda El Corte':'yerba','Parque Percy Hill':'marcos','Parque Guillermina':'oeste',
    'La Ciudadela':'oeste','Monumental José Fierro':'norte','Parque 9 de Julio':'este',
    'Plaza Independencia':'centro',
  }
  for (const [name,id] of Object.entries(places)){
    assert.deepEqual(Object.keys(polygons).filter(z=>inside(point(name),polygons[z])),[id],name)
  }
  assert.ok(notes!.marcos.inset!.area.every(p=>inside(p,polygons.marcos)))
  assert.equal(new Set(geo.landmarks.map(p=>p.name)).size,15)
})

test('La vista municipal tiene veinte distritos independientes de los sectores eléctricos',async()=>{
  assert.ok(administrative)
  const src: {features: {properties:{numero:number};geometry:{coordinates:Point[][][]}}[]} =
    JSON.parse(new TextDecoder().decode(await read('geo/distritos-smt.geojson')))
  assert.equal(src.features.length,20)
  for(const feature of src.features) {
    const {numero:id}=feature.properties
    const shape:Point[]=administrative.shapes[id]
    assert.equal(feature.geometry.coordinates.length,1,'Revisar polígonos adicionales')
    assert.equal(feature.geometry.coordinates[0].length,1,'Revisar anillos interiores')
    assert.equal(shape.length,feature.geometry.coordinates[0][0].length)
    assert.ok(inside(administrative.pins[id],shape),'Distrito '+id)
  }
  assert.equal(Object.keys(administrative.shapes).length,20)
  assert.ok(area(administrative.shapes['10'])>area(polygons.centro))
})
