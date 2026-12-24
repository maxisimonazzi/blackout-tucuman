import type {GeoData,Point} from '../geo/types'
import type {Game} from '../core'
import {inside} from '../geo/atlas'
import type {Bounds,Brush} from './relief'

export interface Detail {
  zoom:number
  crisis?:Game['crisis']
  lights:Record<string,number>
}
export interface Crossing {x:number;y:number;angle:number;zone:string;cycle:number}
const cell=95

/** Un cruce ilustrado por celda. Sólo se usan puntos compartidos por dos vías
 * con direcciones diferentes. No es un inventario real de semáforos. */
export function crossings(geo:GeoData,zones:Record<string,Point[]>) {
  const points=new Map<string,number>()
  const taken=new Map<string,Crossing>()
  const polygons=Object.entries(zones)
  for(const {points:line,level} of geo.roads){
    if(level<1)continue
    for(const [n,p] of line.entries()){
      const [x,y]=p
      const q=line[n+1]??line[n-1]
      if(!q||(x===q[0]&&y===q[1]))continue
      const angle=Math.atan2(q[1]-y,q[0]-x)
      const node=Math.round(x*2)+','+Math.round(y*2)
      const another=points.get(node)
      if(another===undefined){points.set(node,angle);continue}
      if(level<2||Math.abs(Math.sin(another-angle))<.75)continue
      const key=Math.floor(x/cell)+','+Math.floor(y/cell)
      if(taken.has(key))continue
      const zone=polygons.find(([,path])=>inside(p,path))?.[0]
      if(!zone)continue
      taken.set(key,{x,y,angle,zone,cycle:(Math.abs(x+y)*.321)%10})
    }
  }
  return [...taken.values()]
}

export function paintCrossings(c:Brush,view:Bounds&{scale:number},clock:number,markers:Crossing[],detail:Detail){
  if(detail.zoom<1.78)return
  const opacity=Math.min(.98,(detail.zoom-1.78)*1.2)
  const r=Math.min(2.3,1.4/view.scale)
  c.save()
  for(const m of markers){
    if(m.x<view.x||m.y<view.y||m.x>view.x+view.w||m.y>view.y+view.h)continue
    const dead=detail.crisis?.zones[m.zone]?.signals
    const cycle=(clock+m.cycle)%18
    c.save()
    c.translate(m.x,m.y)
    c.rotate(m.angle)
    c.globalAlpha=opacity
    if(view.scale>1.4) {
      c.fillStyle='#f5e5c389'
      for(let i=0;i<4;i++){
        c.fillRect(-4,-2+i*1.2,2,.48)
        c.fillRect(3,-2+i*1.2,2,.48)
      }
    }
    c.scale(r,r)
    const color=dead?'#49546a':cycle<8?'#ff5a46':cycle<10?'#ffbd3b':'#69fbbf'
    c.fillStyle='#061728'
    c.fillRect(2,-5.5,3.3,7)
    c.fillStyle=dead?'#e5994d':color
    if(dead){
      c.beginPath()
      c.moveTo(2.4,-4.9);c.lineTo(5,1);c.moveTo(2.4,1);c.lineTo(5,-4.9)
      c.lineWidth=.76;c.strokeStyle='#ff9263';c.stroke()
    }else{
      const pos=cycle<8?-4.2:cycle<10?-2.1:.2
      c.beginPath();c.arc(3.65,pos,1.2,0,Math.PI*2);c.fill()
      c.globalAlpha=opacity*.22
      c.beginPath();c.arc(3.65,pos,2.6,0,Math.PI*2);c.fill()
    }
    c.restore()
  }
  c.restore()
}
