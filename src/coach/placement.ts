export type Size = { width:number; height:number }
export type Box = Size & { left:number; top:number }
export type Side = 'above'|'below'|'left'|'right'
export type Placement = Box & { side:Side }
const inset=9
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi))
const right=(r:Box)=>r.left+r.width
const bottom=(r:Box)=>r.top+r.height
function overlap(a:Box,b:Box) {
  const w=Math.min(right(a),right(b))-Math.max(a.left,b.left)
  const h=Math.min(bottom(a),bottom(b))-Math.max(a.top,b.top)
  return w>0 && h>0 ? w*h : 0
}

/** Primero dejamos libre el objetivo. Entre los lugares que alcanzan, evitamos
 * el resto de los comandos y preferimos quedar cerca de lo que hay que tocar. */
export function place(view:Size, card:Size, target?:Box, controls:Box[]=[], panel?:Box):Placement {
  const width=Math.min(card.width,view.width-2*inset)
  const height=Math.min(card.height,view.height-2*inset)
  const fitX=(x:number)=>Math.round(clamp(x,inset,view.width-width-inset))
  const fitY=(y:number)=>Math.round(clamp(y,inset,view.height-height-inset))
  if(!target) return {left:fitX((view.width-width)/2),top:fitY((view.height-height)*.68),width,height,side:'above'}
  const gap=view.width<=760 ? 22 : 30
  const cx=target.left+target.width/2, cy=target.top+target.height/2
  const header=controls.find(r=>r.top===0&&r.width>=view.width-1)
  const start=header&&target.top>=bottom(header)?bottom(header)+inset:inset
  const choices:Placement[]=[]
  for(const r of panel?[target,panel]:[target]){
    const x=fitX(cx-width/2), y=fitY(Math.max(start,cy-height/2))
    if(right(r)+gap+width<=view.width-inset)
      choices.push({left:Math.round(right(r)+gap),top:y,width,height,side:'right'})
    if(r.left-gap-width>=inset)
      choices.push({left:Math.round(r.left-gap-width),top:y,width,height,side:'left'})
    if(bottom(r)+gap+height<=view.height-inset)
      choices.push({left:x,top:Math.round(bottom(r)+gap),width,height,side:'below'})
    if(r.top-gap-height>=inset){
      const top=clamp(r.top-gap-height,start,target.top-gap-height)
      choices.push({left:x,top:Math.round(Math.min(target.top-gap-height,top)),width,height,side:'above'})
    }
  }
  if(!choices.length){
    // En horizontal o al ampliar el texto se permite desplazar el contenido.
    const above=target.top>view.height-bottom(target)
    const space=above?target.top:view.height-bottom(target)
    const h=Math.max(1,Math.floor(space-gap-inset))
    return {left:fitX(cx-width/2),top:above?inset:view.height-inset-h,width,height:h,side:above?'above':'below'}
  }
  const cost=(p:Placement)=>{
    const distance=Math.hypot(Math.max(0,p.left-right(target),target.left-right(p)),
      Math.max(0,p.top-bottom(target),target.top-bottom(p)))
    const avoid=controls.reduce((s,r)=>s+overlap(p,r)/Math.max(2400,r.width*r.height),0)
    return distance + avoid*180 + (panel?overlap(p,panel)/(width*height)*1400:0)
      + (header&&overlap(p,header)?400:0)
  }
  return choices.reduce((best,next)=>cost(next)<cost(best)?next:best)
}

/** El indicador sale del borde de la tarjeta y apunta al centro del lado más cercano. */
export function leader(card:Placement,target:Box,panel?:Box) {
  const vertical=card.side==='above'||card.side==='below'
  const direction=card.side==='above'||card.side==='left'?1:-1
  const tx=vertical?target.left+target.width/2:direction===1?target.left-7:right(target)+7
  const ty=vertical?(direction===1?target.top-7:bottom(target)+7):target.top+target.height/2
  const x=vertical?clamp(tx,card.left+23,right(card)-23):direction===1?right(card):card.left
  const y=vertical?(direction===1?bottom(card):card.top):clamp(ty,card.top+23,bottom(card)-23)
  // Una guía que cruza una ficha larga va por el margen, sin tachar sus datos.
  if(panel&&vertical&&Math.abs(y-ty)>50){
    const left=target.left-panel.left<=right(panel)-right(target)
    const sign=left?1:-1
    const endX=left?target.left-7:right(target)+7
    const endY=target.top+target.height/2
    const rail=left?Math.max(4,endX-14):endX+14
    const from=clamp(rail+sign*32,card.left+25,right(card)-25)
    const bend=y+direction*10
    const path=`M${from} ${y} Q${from} ${bend} ${from-sign*10} ${bend} H${rail+sign*9} Q${rail} ${bend} ${rail} ${bend+direction*9} V${endY-direction*5} Q${rail} ${endY} ${endX} ${endY}`
    return {path,head:`translate(${endX} ${endY}) rotate(${left?0:180})`,x:from,y}
  }
  if(panel&&!vertical&&Math.abs(x-tx)>60){
    const top=target.top-panel.top<=18
    const line=top?panel.top-8:target.top+3
    const endX=top?target.left+target.width/2:tx
    const endY=top?target.top-7:line
    const path=top
      ? `M${x} ${line} H${endX+9} Q${endX} ${line} ${endX} ${endY}`
      : `M${x} ${line} H${endX}`
    return {path,head:`translate(${endX} ${endY}) rotate(${top?90:180})`,x,y:line}
  }
  const angle=vertical?direction*90:(direction===1?0:180)
  const path=vertical
    ? `M${x} ${y} C${x} ${(ty+y)/2} ${tx} ${(ty+y)/2} ${tx} ${ty}`
    : `M${x} ${y} C${(tx+x)/2} ${y} ${(tx+x)/2} ${ty} ${tx} ${ty}`
  return {path,head:`translate(${tx} ${ty}) rotate(${angle})`,x,y}
}
