import type { GeoData, Point } from './types'

export type Bounds = { x: number; y: number; w: number; h: number }
export interface Districts {
  title:string
  program:string
  source:string
  url:string
  shapes:Record<string,Point[]>
  pins:Record<string,Point>
}
export interface BoundaryNote {
  intro:string
  inset?:{name:string;area:Point[];description:string}
  roads?:{name:string; at:Point; tilt:number}[]
}
export interface Atlas {
  geo: GeoData
  dem?: Uint8Array
  polygons: Record<string,Point[]>
  centers: Record<string,Point>
  captions: {name:string; at:Point; style:'water'|'city'|'hill'|'road'; tilt?:number}[]
  focus: Bounds
  seed: number
  credit: string
  origin:Point
  degrees:Point
  meters:number
  administrative?:Districts
  notes?:Record<string,BoundaryNote>
}

export interface CityMap {
  region: string
  places: string[]
  newspaper?: string
  links?: {name:string; url:string}[]
  load: (read?: typeof resource) => Promise<Atlas>
}

declare global {
  interface Window { __LOCAL_FILES__?: Record<string,string> }
}

/** Los recursos pueden venir del servidor local o incrustados en el HTML portátil. */
export async function resource(path:string):Promise<Uint8Array<ArrayBuffer>> {
  const local = window.__LOCAL_FILES__?.[path]
  if (local) {
    const raw = atob(local)
    const buffer = new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++) buffer[i]=raw.charCodeAt(i)
    return new Uint8Array(await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  }
  const r=await fetch('./'+path)
  if (!r.ok) throw new Error('No se pudo leer '+path)
  return new Uint8Array(await r.arrayBuffer())
}

export async function json<T>(path:string,read=resource): Promise<T> {
  return JSON.parse(new TextDecoder().decode(await read(path))) as T
}

export function inside([x,y]:Point, poly:Point[]):boolean{
  let yes=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i],[c,d]=poly[j]
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a) yes=!yes
  }
  return yes
}


export function extent(poly:Point[]):Bounds{
 const x=poly.map(p=>p[0]), y=poly.map(p=>p[1])
 return {x:Math.min(...x), y:Math.min(...y),w:Math.max(...x)-Math.min(...x),h:Math.max(...y)-Math.min(...y)}
}

/** Busca una posición interior para numerar distritos aun cuando el centroide cae en otra zona. */
export function districtLabel(poly:Point[]) {
 const b=extent(poly)
 let best=-1,pt:Point=poly[0]
 for(let i=1;i<=15;i++)for(let j=1;j<=15;j++){
   const p:Point=[b.x+b.w*i/16,b.y+b.h*j/16]
   if(!inside(p,poly))continue
   let dist=Infinity
   for(let a=0;a<poly.length;a++){
     const [x,y]=poly[a], q=poly[(a+1)%poly.length],dx=q[0]-x, dy=q[1]-y
     const along=Math.max(0,Math.min(1,((p[0]-x)*dx+(p[1]-y)*dy)/(dx*dx+dy*dy||1)))
     dist=Math.min(dist,(p[0]-x-along*dx)**2+(p[1]-y-along*dy)**2)
   }
   if(dist>best){best=dist;pt=p}
 }
 return pt
}

/** Verifica que el mapa que se ilumina pertenezca al episodio cargado. */
export function validateAtlas(data:Atlas, zones:{id:string}[]) {
  const expected = new Set(zones.map(z=>z.id))
  for (const id of Object.keys(data.polygons)) {
    if (!expected.has(id)) throw new Error('Sector sin reglas en la ciudad · '+id)
  }
  for (const {id} of zones) {
    const poly=data.polygons[id]
    if(!poly || poly.length < 3 || poly.some(p=>p.length!==2 || !p.every(Number.isFinite)))
      throw new Error('Falta un contorno válido para '+id)
    const pin=data.centers[id]
    if(!pin || !inside(pin,poly)) throw new Error('Marcador fuera del sector '+id)
  }
}
