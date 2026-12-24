import type { GeoData, Point } from '../geo/types'
import { type Bounds, type Brush, free, generator, paintRelief, surface } from './relief'
import { cityTextures, trace } from './streets'
import { extent, inside } from '../geo/atlas'
import { crossings, paintCrossings, type Detail } from './crossings'

interface View extends Bounds { scale:number }
interface Vehicle {
  route:Point[]
  at:number[]
  length:number
  speed:number
  phase:number
  led:number
  zone:string
  delay:number
}

/** Con la distancia acumulada los autos mantienen la velocidad en las curvas. */
function traffic(geo:GeoData, random:()=>number, zones:Record<string,Point[]>) {
  const cars:Vehicle[]=[]
  const polygons=Object.entries(zones)
  let previous=0
  for (const {level,points} of geo.roads) {
    if (level<2 || points.length<2) continue
    const at=[0]
    for (let i=1;i<points.length;i++)
      at.push(at[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
    const length=at[at.length-1]
    if (length<16) continue
    const count=Math.floor(length/(level===3 ? 75:145)+random())
    for (let j=0;j<count;j++) {
      const speed=(random()>.5 ? 1:-1)*(3.2+random()*3.4)
      cars.push({
        route:points, at, length, speed,delay:0,
        zone:polygons.find(([,poly])=>inside(points[points.length>>1],poly))?.[0]??'',
        phase:length*(j+.64*random())/count, led:speed>0 ? 1:0,
      })
    }
  }
  const bulbs=['#c0e7ff','#fc6732'].map(color=>{
    const b=surface(32,32)
    const light=b.createRadialGradient(16,16,0,16,16,16)
    light.addColorStop(0,'#fff')
    light.addColorStop(.14,color)
    light.addColorStop(.26,color+'90')
    light.addColorStop(1,color+'00')
    b.fillStyle=light
    b.fillRect(0,0,32,32)
    return b
  })
  return {
    draw(c:Brush,v:View,seconds:number,detail?:Detail) {
      const radius=3.7+1.19/v.scale
      const elapsed=Math.max(0,Math.min(.28,seconds-previous))
      previous=seconds
      for (const car of cars) {
        const status=detail?.crisis?.zones[car.zone]
        if(status&&detail?.crisis?.corridor?.zone!==car.zone)
          car.delay+=elapsed*(status.protest?.83:status.signals?.57:0)
        const dist=(((seconds-car.delay)*car.speed+car.phase)%car.length+car.length)%car.length
        let i=1
        while (car.at[i]<dist || car.at[i]===car.at[i-1]) i++
        const from=car.route[i-1],to=car.route[i]
        const step=car.at[i]-car.at[i-1]
        const frac=(dist-car.at[i-1])/step
        const dx=to[0]-from[0],dy=to[1]-from[1]
        const ux=Math.sign(car.speed)*dx/step,uy=Math.sign(car.speed)*dy/step
        const x=from[0]+dx*frac-uy*1.12
        const y=from[1]+dy*frac+ux*1.12
        if (x<v.x-radius || y<v.y-radius || x>v.x+v.w+radius || y>v.y+v.h+radius) continue
        const alpha=Math.min(1,dist/7,(car.length-dist)/7)
        if(detail&&detail.zoom>2&&v.scale>.75) {
          c.save()
          c.translate(x,y)
          c.rotate(Math.atan2(uy,ux))
          c.globalAlpha=alpha*Math.min(1,(detail.zoom-2)*1.2)
          const bus=car.phase%7<.9
          c.fillStyle=bus?'#0795ae':'#a8bad1'
          c.fillRect(bus?-4.6:-2.55,-1.05,bus?6.1:4.05,2.1)
          c.fillStyle='#24354c'
          c.fillRect(-.7,-.95,1.3,1.9)
          c.fillStyle='#fe4d36'
          c.fillRect(bus?-5:-3,-.9,.8,1.8)
          c.fillStyle='#fff4aa30'
          c.beginPath()
          c.moveTo(1,0);c.lineTo(10,-2.4);c.lineTo(10,2.4);c.fill()
          c.restore()
        }
        c.globalAlpha=.32*alpha
        c.drawImage(bulbs[car.led].canvas,x-radius-ux*1.6,y-radius-uy*1.6,radius*2,radius*2)
        c.globalAlpha=.94*alpha
        c.drawImage(bulbs[car.led].canvas,x-radius,y-radius,radius*2,radius*2)
      }
    },
    dispose(){ bulbs.forEach(free) }
  }
}

function stamp(c:Brush, texture:Brush, frame:Bounds, view:View) {
  const x=Math.max(frame.x,view.x), y=Math.max(frame.y,view.y)
  const w=Math.min(frame.x+frame.w,view.x+view.w)-x
  const h=Math.min(frame.y+frame.h,view.y+view.h)-y
  if (w<=0 || h<=0) return
  const sx=texture.canvas.width/frame.w, sy=texture.canvas.height/frame.h
  c.drawImage(texture.canvas,(x-frame.x)*sx,(y-frame.y)*sy,w*sx,h*sy,x,y,w,h)
}

/** Solo cambian los vehículos y las máscaras de sectores. El recorte de la
 * ciudad incluye los alrededores y comparte las unidades de las calles.
 * Si no se especifica, se usa el recorte original de Tucumán.
 */
export function createTerrain(geo:GeoData & {bounds?:Bounds}, zones:Record<string,Point[]>, seed:number, dem?: Uint8Array) {
  const frame=geo.bounds ?? {x:-400,y:-250,w:2810,h:2150}
  const surround={x:frame.x-frame.w*.5,y:frame.y-frame.h*.5,w:frame.w*2,h:frame.h*2}
  const random=generator(seed)
  const memory=(navigator as Navigator & {deviceMemory?:number}).deviceMemory || 8
  const compact=Math.min(window.innerWidth,window.innerHeight)<625 || memory<4 ||
    (window.matchMedia('(pointer:coarse)').matches && window.innerWidth<1300)
  const resolution=Math.min(compact ? .88 : memory===4 ? 1.12 : 1.4,
    4000/Math.max(frame.w,frame.h), Math.sqrt((compact ? 5e6 : 12e6)/(frame.w*frame.h)))
  const relief=paintRelief(surround,seed,dem,compact)
  const {dark,lights}=cityTextures(frame,geo,random,resolution)
  const cars=traffic(geo,random,zones)
  const nodes=crossings(geo,zones)
  const clip=new Path2D()
  const sectorPaths=Object.entries(zones).map(([id,points])=>{
    const path=new Path2D()
    trace(path,points,true)
    clip.addPath(path)
    return {id,path,bounds:extent(points)}
  })
  const background=new Path2D()
  background.rect(frame.x,frame.y,frame.w,frame.h)
  background.addPath(clip)
  let disposed=false
  return {
    draw(c:Brush, view:View, power:Record<string,number>, time:number, night:number,detail?:Detail) {
      if (disposed) return
      c.save()
      c.fillStyle='#0a1720'
      c.fillRect(view.x,view.y,view.w,view.h)
      stamp(c,relief,surround,view)
      stamp(c,dark,frame,view)
      if (night>0) {
        c.fillStyle='#020a1b'
        c.globalAlpha=Math.min(.16,night*.16)
        c.fillRect(view.x,view.y,view.w,view.h)
      }
      // El perímetro exterior conserva luz tenue sin responder a las órdenes.
      c.save()
      c.clip(background,'evenodd')
      c.globalAlpha=.19
      stamp(c,lights,frame,view)
      c.restore()
      c.globalCompositeOperation='lighter'
      const full=.93+night*.05
      const uniform = sectorPaths.every(z => (power[z.id]??1)>=.999&&detail?.lights[z.id]===undefined)
      if (uniform) {
        c.save()
        c.clip(clip)
        c.globalAlpha=full
        stamp(c,lights,frame,view)
        c.restore()
      } else {
        for (const z of sectorPaths) {
          const b=z.bounds
          if(b.x+b.w<view.x||b.x>view.x+view.w||b.y+b.h<view.y||b.y>view.y+view.h)continue
          c.save()
          c.clip(z.path)
          const factor=Math.max(0,Math.min(1,power[z.id]??1))
          const wave=detail?.lights[z.id]
          if (wave!==undefined) {
            // Tres tandas de manzanas. El centro enciende unas cuadras antes que el borde.
            const size=Math.min(67,Math.max(34,b.w/9))
            const batch=new Path2D()
            for(let i=0;i*size<b.w;i++)for(let j=0;j*size<b.h;j++){
              const radius=Math.hypot((i+.5)*size/b.w-.5,(j+.5)*size/b.h-.5)
              const when=(i+2*j)%3*.29+radius*.3
              if(wave>=when)batch.rect(b.x+size*i,b.y+size*j,size+.5,size+.5)
            }
            c.globalAlpha=.11
            stamp(c,lights,frame,view)
            c.clip(batch)
            c.globalAlpha=full*.88
            stamp(c,lights,frame,view)
          }else if (factor>.001) {
            c.globalAlpha=full*factor
            stamp(c,lights,frame,view)
          }
          if (wave===undefined&&factor<.98) {
            c.globalCompositeOperation='source-over'
            c.fillStyle='#010b18'
            c.globalAlpha=(1-factor)*.34
            c.fillRect(view.x,view.y,view.w,view.h)
          }
          c.restore()
        }
      }
      c.globalCompositeOperation='source-over'
      if(detail)paintCrossings(c,view,time,nodes,detail)
      cars.draw(c,view,time,detail)
      c.restore()
    },
    dispose() {
      if (disposed) return
      disposed=true
      free(relief)
      free(dark)
      free(lights)
      cars.dispose()
    }
  }
}
