import type { GeoData, Point } from '../geo/types'
import { type Bounds, type Brush, surface, free } from './relief'

/** Estas capas se dibujan una sola vez al cargar la ciudad. */
type Road = GeoData['roads'][number]
type Random = () => number
type Strokes = Path2D[][]
type Lamp = [number,number,number]

export function trace(path:Path2D, points:Point[], close=false) {
  if (points.length < 2) return
  path.moveTo(points[0][0],points[0][1])
  for (let i=1; i<points.length; i++) path.lineTo(points[i][0],points[i][1])
  if (close) path.closePath()
}

function strokes(roads: Road[]):Strokes {
  const result:Strokes=[[],[],[],[]]
  const size = [0,0,0,0]
  for (const road of roads) {
    const k = road.level
    if (!size[k] || size[k]>1500) {
      result[k].push(new Path2D())
      size[k] = 0
    }
    size[k] += road.points.length
    trace(result[k][result[k].length-1],road.points)
  }
  return result
}

function stroke(c:Brush, paths:Path2D[], color:string, width:number) {
  c.lineWidth=width
  c.strokeStyle=color
  for (const path of paths) c.stroke(path)
}

/** Copas con luz lateral, dibujadas como textura reutilizable. */
function canopy(c:Brush, groups:Map<string,Path2D>, random:Random) {
  const forest=groups.get('forest'), park=groups.get('park')
  if (!forest && !park) return
  const tile=surface(252,252)
  for (let i=0;i<4500;i++) {
    const x=random()*252, y=random()*252, r=.45+random()*1.75
    tile.fillStyle='#020b1880'
    tile.fillRect(x+.5,y+.65,r*1.5,r*1.65)
    tile.fillStyle=random()>.55?'#63ad9252':'#5999b343'
    tile.fillRect(x,y,r,r)
  }
  const pattern=c.createPattern(tile.canvas,'repeat')
  if (pattern) {
    c.save()
    c.fillStyle=pattern
    c.globalAlpha=.45
    if (forest) c.fill(forest)
    c.globalAlpha=.84
    if (park) c.fill(park)
    c.restore()
  }
  free(tile)
}

/** Pintar superficies extensas antes de las manzanas. */
function land(c:Brush, geo:GeoData, random:Random) {
  const groups = new Map<string,Path2D>()
  for (const {kind,points} of geo.areas) {
    if (kind==='field') {
      const p = new Path2D()
      trace(p,points,true)
      c.fillStyle=random()<.5 ? '#18322f33' : '#08132642'
      c.fill(p)
    } else {
      if (!groups.has(kind)) groups.set(kind,new Path2D())
      trace(groups.get(kind)!,points,true)
    }
  }
  const area=(key:string, fill:string, outline?:string, width=1) => {
    const path=groups.get(key)
    if (!path) return
    c.fillStyle=fill
    c.fill(path)
    if (outline) stroke(c,[path],outline,width)
  }
  area('forest','#0b382c36')
  area('urban','#192d42be')
  area('industrial','#213749ad')
  area('park','#0d3733ee','#28746899',1.05)
  canopy(c,groups,random)
  const river = new Path2D()
  for (const line of geo.rivers) trace(river,line)
  stroke(c,[river],'#132c37',14)
  stroke(c,[river],'#286480',9)
  stroke(c,[river],'#0e3955',7)
  area('water','#0e456a','#3281a4bb',1.35)
  // Un reflejo permite identificar el cauce aun a escala metropolitana.
  stroke(c,[river],'#288aba80',3.5)
}

const roofs = ['#24354a','#283f55','#30445a','#24394d','#1d3249','#34475b','#26394e','#21364d']
const depths=[1.4,1.7,2,2.4]

/** Estimar la densidad urbana según la longitud de calles cercanas.
 * La sierra y los caminos de campo tienen así menos techos que la ciudad. */
function density(roads:Road[], box:Bounds) {
  const cell=44, cols=Math.ceil(box.w/cell)
  const totals=new Float32Array(cols*Math.ceil(box.h/cell))
  const index=(x:number,y:number)=>Math.floor((x-box.x)/cell)+cols*Math.floor((y-box.y)/cell)
  for (const {points} of roads) {
    for (let i=1;i<points.length;i++) {
      const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y
      const len=Math.sqrt(dx*dx+dy*dy)
      const n=Math.ceil(len/8)
      for (let k=0;k<n;k++) {
        const t=(k+.5)/n
        totals[index(x+t*dx,y+t*dy)] += len/n
      }
    }
  }
  return (x:number,y:number)=>Math.max(.05,Math.min(1,((totals[index(x,y)]||0)-42)/94))
}

function rooftops(c:Brush, geo:GeoData, focus:Point, random:Random, lamps:Lamp[], box:Bounds) {
  const buildingDensity=density(geo.roads,box)
  const projection = c.getTransform()
  const s=projection.a
  const left=projection.e,top=projection.f
  const cornerX=focus[0],cornerY=focus[1]
  c.save()
  for (const {level,points} of geo.roads) {
    const offset=depths[level]
    for (let i=1;i<points.length;i++) {
      const x=points[i-1][0], y=points[i-1][1]
      const diffX=points[i][0]-x, diffY=points[i][1]-y
      const len=Math.sqrt(diffX*diffX+diffY*diffY)
      if (len < .85) continue
      const cos=diffX/len,sin=diffY/len
      c.setTransform(s*cos,s*sin,-s*sin,s*cos,left+s*x,top+s*y)
      // En el centro, más edificios altos con terraza, equipos y ventanas.
      const core = Math.max(0,1-Math.hypot(x-cornerX,y-cornerY)/295)
      const houses = (level===3 ? .52 : .79)*buildingDensity(x+.5*diffX,y+.5*diffY)
      for (let side=-1; side<=1; side+=2) {
        for (let pos=random()*1.9; pos<len; pos+=2.6+random()*1.8) {
          if (random() > houses + core*.28) continue
          const w=1.55+random()*2.1, h=2.5+random()*2.4
          const d=side*offset + (side===1 ? 0 : -h)
          const tower = core>.18 && random()<core*.5
          const size = tower ? 1.1+random()*2.5 : .72
          if (tower) {
            c.fillStyle='#101f32'
            c.fillRect(pos+.6,d+size,w,h)
          }
          c.fillStyle=roofs[(random()*8)|0]
          c.fillRect(pos,d,w,h)
          if (tower) {
            c.fillStyle='#536177'
            c.fillRect(pos,d,w,.7)
            c.fillStyle='#122131'
            c.fillRect(pos+.48,d+.8,.85,.9)
          }
          if (random()<.23+core*.13) {
            const lampPos=pos+w*.65
            const lampOffset=d+h*.52
            lamps.push([x+cos*lampPos-sin*lampOffset,y+sin*lampPos+cos*lampOffset,random()])
          }
        }
      }
    }
  }
  c.restore()
}

// Las canchas, tribunas y sendas en plazas son símbolos cartográficos.
function landmarks(c:Brush, geo:GeoData, live:boolean) {
  for (const {kind,point} of geo.landmarks) {
    if (kind!=='stadium' && kind!=='plaza') continue
    c.save()
    c.translate(point[0],point[1])
    c.rotate(-.11)
    if (kind==='stadium') {
      c.fillStyle='#0c1c2b'
      c.fillRect(-7.2,-9.5,14.4,19)
      c.strokeStyle=live?'#74bce4':'#435d73'
      c.lineWidth=1.65
      c.beginPath()
      c.roundRect(-6.2,-8.4,12.4,16.8,2.5)
      c.stroke()
      c.fillStyle=live?'#22604b':'#1b473e'
      c.fillRect(-4,-5.7,8,11.4)
      c.strokeStyle=live?'#68aa8e':'#32514e'
      c.lineWidth=.55
      c.strokeRect(-3.45,-5,6.9,10)
      c.fillStyle=live?'#e6faff':'#526777'
      for (const dx of [-6,4]) for (const dy of [-8,6]) c.fillRect(dx,dy,2,2)
    } else {
      c.fillStyle='#133e39'
      c.fillRect(-5,-5,10,10)
      c.strokeStyle=live?'#ffdfad':'#2d5e58'
      c.lineWidth=live ? .6 : .45
      c.strokeRect(-5,-5,10,10)
      c.beginPath()
      c.moveTo(-5,-5); c.lineTo(5,5)
      c.moveTo(5,-5); c.lineTo(-5,5)
      c.stroke()
    }
    c.restore()
  }
}

function lampsAlong(roads:Road[], random:Random, lamps:Lamp[]) {
  const spacing=[5.2,4.4,4,3.8]
  for(const {points,level} of roads) {
    const interval=spacing[level]
    let s = random()*interval
    const kind = random()
    for (let i=1;i<points.length;i++) {
      const [x,y]=points[i-1], dx=points[i][0]-x, dy=points[i][1]-y
      const length=Math.sqrt(dx*dx+dy*dy)
      for (;s<length;s+=interval) {
        if (level===0 && random()<.48) continue
        const pos = s/length
        const hue=kind<.11 ? .94+random()*.06 : random()*.91
        lamps.push([x+dx*pos,y+dy*pos,hue+level+1])
      }
      s-=length
    }
  }
}

const windowColors=['#ffd266','#ff9b23','#ffae36','#ffdb71','#ff8834','#ffb446','#ffb25b','#79acce','#b5d9fb','#ffe4b0']
const lampColors=['#ff9b3a','#ffd282','#ffa627','#ffb349','#ffa640','#ffbb61','#ffab28','#ffd980','#8abfef','#c1e4ff']

function lightPaths(c:Brush, paths:Strokes, lamps:Lamp[]) {
  c.lineCap='round'
  c.lineJoin='round'
  stroke(c,paths[0],'#93420c89',.9)
  stroke(c,paths[1],'#d27719a9',1.15)
  stroke(c,paths[2],'#e27013d8',1.32)
  stroke(c,paths[3],'#ec680aac',1.85)
  stroke(c,paths[3],'#ffae47cc',.72)
  for (const [x,y,value] of lamps) {
    const group=value|0
    const color=Math.floor((value-group)*10)
    const size=(group===0 ? 1.02 : 1.07+group*.09)+(color===9 ? .24 : 0)
    c.fillStyle=group===0 ? windowColors[color] : lampColors[color]
    c.fillRect(x-size*.5,y-size*.5,size,size*(group===0 ? .75 : .93))
  }
}

/**
 * El resplandor se compone con tres radios. Las superficies pequeñas
 * permiten generar esta difusión sin WebGL ni filtros por fotograma.
 */
function bloom(c:Brush) {
  const {width:w,height:h}=c.canvas
  c.save()
  c.resetTransform()
  c.globalCompositeOperation='lighter'
  let last=c
  for (const [divisor,alpha] of [[4,.35],[12,.42],[40,.27]]) {
    const blur=surface(w/divisor,h/divisor)
    blur.imageSmoothingQuality='high'
    blur.drawImage(last.canvas,0,0,blur.canvas.width,blur.canvas.height)
    c.globalAlpha=alpha
    c.drawImage(blur.canvas,0,0,w,h)
    if (last!==c) free(last)
    last=blur
  }
  free(last)
  c.restore()
}

/**
 * La dispersión atmosférica varía con la densidad de luces del barrio.
 * Cada celda cubre unos doscientos sesenta metros por lado.
 */
function atmosphere(c:Brush,box:Bounds,lamps:Lamp[],focus:Point,random:Random) {
  const cols=Math.ceil(box.w/26),rows=Math.ceil(box.h/26)
  const radiance=new Float32Array(cols*rows)
  for (const [x,y,l] of lamps) {
    const i=Math.floor((x-box.x)*cols/box.w),j=Math.floor((y-box.y)*rows/box.h)
    if (i>=0 && j>=0 && i<cols && j<rows) radiance[i+j*cols]+=l>=2 ? 1.8 : 1
  }
  const glow=surface(cols,rows)
  const shade=surface(cols,rows)
  for (let j=0,k=0;j<rows;j++) {
    for (let i=0;i<cols;i++,k++) {
      const x=box.x+(i+.5)*box.w/cols,y=box.y+(j+.5)*box.h/rows
      const centre=Math.max(0,1-Math.hypot(x-focus[0],y-focus[1])/286)
      const density=Math.min(1,radiance[k]/55)
      const direct=.72+.26*random()+.09*centre
      shade.fillStyle='rgba(0,0,0,'+Math.min(1,direct)+')'
      shade.fillRect(i,j,1,1)
      glow.fillStyle='rgba(255,139,52,'+Math.min(.23,density*(.09+.085*centre))+')'
      glow.fillRect(i,j,1,1)
    }
  }
  c.save()
  c.resetTransform()
  c.globalCompositeOperation='destination-in'
  c.drawImage(shade.canvas,0,0,c.canvas.width,c.canvas.height)
  c.globalCompositeOperation='lighter'
  c.drawImage(glow.canvas,0,0,c.canvas.width,c.canvas.height)
  c.restore()
  free(shade)
  free(glow)
}

function fadeFrame(c:Brush) {
  c.save()
  c.resetTransform()
  c.globalCompositeOperation='destination-in'
  const {width:w,height:h}=c.canvas
  for (const vertical of [false,true]) {
    const fade=c.createLinearGradient(0,0,vertical?0:w,vertical?h:0)
    fade.addColorStop(0,'#0000')
    fade.addColorStop(.072,'#000')
    fade.addColorStop(.928,'#000')
    fade.addColorStop(1,'#0000')
    c.fillStyle=fade
    c.fillRect(0,0,w,h)
  }
  c.restore()
}

export function cityTextures(box:Bounds, geo:GeoData, random:Random, resolution:number) {
  const dark=surface(box.w*resolution,box.h*resolution)
  const lights=surface(box.w*resolution,box.h*resolution)
  const paths=strokes(geo.roads)
  const lamps:Lamp[]=[]
  const focus:Point=geo.landmarks.find(l=>l.kind==='plaza')?.point ?? [box.w/2+box.x,box.h/2+box.y]
  for (const c of [dark,lights]) {
    c.scale(c.canvas.width/box.w,c.canvas.height/box.h)
    c.translate(-box.x,-box.y)
    c.lineCap='round'
    c.lineJoin='round'
  }

  land(dark,geo,random)
  rooftops(dark,geo,focus,random,lamps,box)
  const rail = new Path2D()
  for (const line of geo.rails) trace(rail,line)
  stroke(dark,[rail],'#09111e',2.6)
  dark.setLineDash([2.4,1.4])
  stroke(dark,[rail],'#46586b',1.1)
  dark.setLineDash([])
  for (let i=0;i<4;i++) {
    stroke(dark,paths[i],'#0d192b',1.8+i*.8)
    stroke(dark,paths[i],'#496070af',.65+i*.23)
  }
  landmarks(dark,geo,false)
  fadeFrame(dark)

  lampsAlong(geo.roads,random,lamps)
  lightPaths(lights,paths,lamps)
  landmarks(lights,geo,true)
  bloom(lights)
  atmosphere(lights,box,lamps,focus,random)
  fadeFrame(lights)
  return {dark,lights}
}
