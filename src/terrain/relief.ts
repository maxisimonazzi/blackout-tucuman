/** Coordenadas del mundo en unidades de unos 10 metros. */
export interface Bounds { x:number; y:number; w:number; h:number }
export type Brush = CanvasRenderingContext2D

export function surface(w:number, h:number): Brush {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w)
  canvas.height = Math.round(h)
  return canvas.getContext('2d')!
}

export function free(ctx:Brush) {
  ctx.canvas.width = ctx.canvas.height = 1
}

export function generator(seed:number) {
  let value = seed >>> 0
  return () => {
    value = (Math.imul(value,1664525) + 1013904223) >>> 0
    return value / 4294967296
  }
}

const clamp = (v:number) => v < 0 ? 0 : v > 1 ? 1 : v

// La grilla regular reproyectada por elevation.py es opcional. Las demás
// capas funcionan también en ciudades sin archivo de altitudes.
function sampleGrid(data?:Uint8Array) {
  if (!data || data.length < 28) return undefined
  const reader = new DataView(data.buffer, data.byteOffset, 28)
  const [w,h,ox,oy,step,base,m] = Array.from({ length:7 }, (_,i) => reader.getFloat32(i*4,true))
  if (w < 2 || h < 2 || w*h+28 !== data.length || !(step > 0)) return undefined
  return (x:number,y:number) => {
    const u = (x-ox)/step, v = (y-oy)/step
    if (u<0 || v<0 || u>=w-1 || v>=h-1) return 0
    const i=u|0, j=v|0
    const offset = 28 + j*w+i
    const fx=u-i, fy=v-j
    const a = data[offset] + (data[offset+1]-data[offset])*fx
    const b = data[offset+w] + (data[offset+w+1]-data[offset+w])*fx
    const fade = Math.min(1,u/27,v/27,(w-1-u)/27,(h-1-v)/27)
    return ((a+(b-a)*fy)*m+base-430)*fade
  }
}

function fieldNoise(random:()=>number) {
  const field = Float32Array.from({length:65536}, () => random()-.5)
  return (x:number,y:number) => {
    const i=Math.floor(x),j=Math.floor(y)
    const u=x-i, v=y-j
    const a = (i&255) + ((j&255)<<8)
    const b = ((i+1)&255) + ((j&255)<<8)
    return ((1-u)*field[a]+u*field[b])*(1-v)
      + ((1-u)*field[(a+256)&65535]+u*field[(b+256)&65535])*v
  }
}

/**
 * Se calculan altitud, sombras y vegetación en dos pasadas, sin repetir
 * ningún cálculo al desplazar la cámara ni al animar los vehículos.
 */
export function paintRelief(box:Bounds, seed:number, dem?:Uint8Array, compact=false) {
  const random = generator(seed)
  const n = fieldNoise(random)
  const spacing = Math.max(compact ? 4 : 3,Math.max(box.w,box.h)/2048)
  const w = Math.round(box.w/spacing), h = Math.round(box.h/spacing)
  const relief = surface(w,h)
  const readZ = sampleGrid(dem)
  const z = new Float32Array(w*h)
  const image = relief.createImageData(w,h)
  const pixels = image.data
  const stepX = box.w/w, stepY = box.h/h
  for (let j=0,p=0; j<h; j++) {
    const y = box.y + j*stepY
    for (let i=0; i<w; i++,p++) {
      const x = box.x + i*stepX
      const altitude = readZ ? readZ(x,y) : 0
      // Textura de vegetación a una escala menor a la resolución del SRTM.
      const detail = n(x*.09,y*.13)*4 + n(x*.032,y*.04)*4
      z[p] = altitude + detail
    }
  }
  for (let j=0,p=0; j<h; j++) {
    const y=box.y+j*stepY
    const north = j>0 ? w:0, south = j<h-1 ? w:0
    const n3 = j>2 ? w*3:0, s3 = j<h-3 ? w*3:0
    for (let i=0; i<w; i++,p++) {
      const x=box.x+i*stepX
      const dx = i>2 && i<w-3 ? (z[p+1]-z[p-1]) + .35*(z[p+3]-z[p-3]) : 0
      const dy = (z[p+south]-z[p-north]) + .35*(z[p+s3]-z[p-n3])
      const normal = 1/Math.sqrt(1400+dx*dx+dy*dy)
      const light = (.74*dx+.61*dy+18)*normal
      const slope = clamp((Math.abs(dx)+Math.abs(dy)-4)*.055)
      const ridges = clamp((z[p]-75)/230)
      const hill = slope*.32+ridges*.68
      const speckle = random()-.5
      const trees = speckle*12 + n(x*.15,y*.15)*11 + n(x*.053,y*.06)*11
      const field = n(Math.floor(.036*x+.008*y),Math.floor(.019*y-.006*x))
      const lowlands = field*7 + n(.008*x,.008*y)*8
      const horizon = 1 - Math.min(1,Math.abs((z[p]+6400)%80-40)/6)
      const mountain = (light-.19)*36 + trees + Math.max(0,light-.48)*22 + horizon*9
      const grain = (trees*.38+lowlands)*(1-hill) + mountain*hill
      const k = p*4
      pixels[k]   = 9 + grain*.63 + hill*2
      pixels[k+1] = 23 + grain + hill*4
      pixels[k+2] = 34 + grain*1.12 + hill*7
      // Desvanecer el borde cuando la cámara sale del área cartografiada.
      const edge = clamp(Math.min(i,j,w-i-1,h-j-1)*spacing/330)
      pixels[k+3] = Math.round(255*edge*edge*(3-2*edge))
    }
  }
  relief.putImageData(image,0,0)
  return relief
}
