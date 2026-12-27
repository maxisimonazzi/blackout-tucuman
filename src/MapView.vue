<script setup lang="ts">
import {computed, onMounted, onUnmounted, reactive, ref, shallowRef, watch} from 'vue'
import {
  Plus, Minus, LocateFixed, Trees, Landmark, MountainSnow, FlagTriangleRight, Amphora, MapPin, X, Goal,
  Zap, TriangleAlert, Wrench, Droplets, Hospital, MapPinned, ArrowUpRight, Crosshair, RotateCcw,
  Binoculars, House,
} from 'lucide-vue-next'
import {createTerrain} from './terrain'
import Panorama from './street/Panorama.vue'
import {hasStreets,scene} from './street/model'
import {carryLights,lightWaves,litSince,LIGHT_TIME} from './street/lights'
import {inside,extent,validateAtlas,type Atlas} from './geo/atlas'
import {cityMaps} from './geo'
import type {Point,GeoData} from './geo/types'
import type {Game,Metrics,City} from './core'
import {roundMW} from './ui'
const props=defineProps<{
 city:City; game:Game; metrics:Metrics; intro:boolean; layer:'grid'|'crew'|'places';
 selected:string; explore:boolean; calm:boolean; panel:boolean; storyStart:number; paused?:boolean
}>()
const emit=defineEmits<{select:[id:string];street:[id:string];ready:[];explore:[];close:[];credit:[]}>()
const board=ref<HTMLDivElement>()
const canvas=ref<HTMLCanvasElement>()
const atlas=shallowRef<Atlas>()
const error=ref('')
let terrain:ReturnType<typeof createTerrain>|undefined
const camera=reactive({cx:0,cy:0,z:1,base:1,w:0,h:0})
const scale=computed(()=>camera.base*camera.z)
const hover=ref('')
const point=ref<number|null>(null)
const dragging=ref(false)
const focus=ref('')
const info=computed(()=>point.value!==null?atlas.value?.geo.landmarks[point.value]:undefined)
const iconMap={plaza:Landmark,park:Trees,nature:MountainSnow,stadium:Goal,historic:Amphora,city:FlagTriangleRight,other:MapPin}
const loading=ref(true)
const showPlaces=computed(()=>props.intro||props.layer==='places')
type Survey='places'|'sectors'|'districts'
const survey=ref<Survey>('places')
const isSurvey=computed(()=>props.explore&&survey.value!=='places')
const isDistrict=computed(()=>isSurvey.value&&survey.value==='districts')
const region=ref('')
const regionNote=computed(()=>isDistrict.value?undefined:atlas.value?.notes?.[region.value])
const surveys=computed(()=>isDistrict.value?atlas.value?.administrative?.shapes:atlas.value?.polygons)
const centers=computed(()=>isDistrict.value?atlas.value?.administrative?.pins:atlas.value?.centers)
const selectedZone=(p:Point)=>Object.entries(surveys.value??{}).find(([,poly])=>inside(p,poly))?.[0]??''
const regionalTitle=(id:string)=>isDistrict.value?'Distrito '+id:stationNames.value[id]
const mobile=computed(()=>camera.w<=760)
const level=computed(()=>props.intro&&!props.explore?'intro':props.panel?'detail':'map')
const position=([x,y]:Point):Point=>[(x-camera.cx)*scale.value+camera.w/2,(y-camera.cy)*scale.value+camera.h/2]
const toWorld=([x,y]:Point):Point=>[(x-camera.w/2)/scale.value+camera.cx,(y-camera.h/2)/scale.value+camera.cy]
const styles=(p:Point)=>{const [x,y]=position(p);return {left:x+'px',top:y+'px'}}
const mapZone=(p:Point)=>Object.entries(atlas.value?.polygons??{}).find(([,poly])=>inside(p,poly))?.[0]??''
const captionCase=(style:string)=>'geo-label geo-'+style
const stationNames=computed(()=>Object.fromEntries(props.city.zones.map(z=>[z.id,z.name])))
const local=computed(()=>hasStreets(props.game.cityId))
const streetAccess=computed(()=>local.value&&!showPlaces.value)
const nearestStreet=computed(()=>{
  if(props.selected)return props.selected
  const near=camera.z>1.4?mapZone([camera.cx,camera.cy]):''
  return near||props.game.family?.zone||'sur'
})
/** Evitar otras etiquetas y la ficha. En pantallas chicas se destaca una sola cuadra. */
const placesOnScreen=computed(()=>{
  const a=atlas.value
  if(!streetAccess.value||!a||camera.z<(mobile.value?2.35:1.62))return []
  const slim=mobile.value,w=slim?112:150,h=slim?76:99
  const left=slim?8:345, right=camera.w-(slim?44:74)
  const top=slim?102:88, bottom=camera.h-(slim?props.panel?camera.h*.52:168:137)
  const pins=Object.entries(a.centers).map(([id,pt])=>{
    const [x,y]=position(pt)
    const d=id===props.selected?-1:Math.hypot(x-(left+right)/2,y-(top+bottom)/2)
    return {id,x,y,d}
  }).sort((a,b)=>a.d-b.d)
  const cards:{id:string;x:number;y:number}[]=[]
  for(const p of pins){
    if(p.x<left||p.x>right||p.y<top||p.y>bottom)continue
    const x=Math.min(right-w/2,Math.max(left+w/2,p.x))
    for(const y of [p.y-h/2-32,p.y+h/2+36]){
      if(y<top+h/2||y>bottom-h/2)continue
      if(pins.some(q=>q!==p&&Math.abs(q.x-x)<w/2+(slim?46:69)&&Math.abs(q.y-y)<h/2+29))continue
      if(cards.some(q=>Math.abs(q.x-x)<w+8&&Math.abs(q.y-y)<h+10))continue
      cards.push({id:p.id,x,y})
      break
    }
    if(cards.length>=(slim?1:2))break
  }
  return cards
})
const views=computed(()=>placesOnScreen.value.map(p=>({
  ...p,scene:scene(props.game,props.metrics,props.storyStart,p.id),start:litSince(props.game,p.id),
})))
const pinInfo=computed(()=>{
 if (!atlas.value || !showPlaces.value) return []
 const used:{x:number,y:number}[]=[]
 const items:{i:number;item:GeoData['landmarks'][number];label:boolean}[]=[]
 const title=props.intro&&!props.explore
 const few=scale.value<.35
 const labelInset=title&&!mobile.value?Math.max(359,Math.min(camera.w*.31,470)):0
 const active=point.value
 for(const [i,item] of atlas.value.geo.landmarks.entries()){
   const [x,y]=position(item.point)
   if (x<labelInset+12||x>camera.w-(mobile.value?14:80)||y<40||y>camera.h-18) continue
   if(title&&mobile.value&&y>camera.h*.51)continue
   const dist=few?36:44
   if(used.some(p=>Math.abs(x-p.x)<dist&&Math.abs(y-p.y)<dist)&&i!==active)continue
   const label=!few && x>69&&x<camera.w-100 && !used.some(p=>Math.abs(x-p.x)<128&&Math.abs(y-p.y)<62)
     && (scale.value>1.2||!title)
   items.push({i,item,label})
   used.push({x,y})
 }
 return items
})
const pointerName=(id:string)=>props.game.zones[id]?.fault?(props.metrics.zones[id]?.crew?'En reparación':'Avería'):props.game.zones[id]?.mode==='off'?'Sin luz':props.game.zones[id]?.mode==='limited'?'Al 50 %':'Pleno'
const shortMode=(id:string)=>props.game.zones[id]?.fault?'damaged':props.game.zones[id]?.mode
const viewCoords=computed(()=>{
 const a=atlas.value
 if(!a) return ''
 const lat=a.origin[1]+camera.cy*a.degrees[1],lon=a.origin[0]+camera.cx*a.degrees[0]
 return Math.abs(lat).toFixed(3)+'° '+(lat<0?'S':'N')+'   '+Math.abs(lon).toFixed(3)+'° '+(lon<0?'O':'E')
})
const km=computed(()=>[0.1,.2,.5,1,2,5].filter(v=>1000*v/(atlas.value?.meters||10)*scale.value<105).at(-1)||.1)
const barWidth=computed(()=>Math.round(km.value*1000/(atlas.value?.meters||10)*scale.value)+'px')
function fit(){
 const a=atlas.value
 if(!a)return
 const {w,h}=camera
 const intro=props.intro&&!props.explore
 const compact=mobile.value
 const side=compact?0:(intro?Math.max(320,Math.min(w*.325,455)):props.intro?0:Math.max(300,Math.min(w*.255,342)))
 const dualRail=compact&&!props.intro&&!props.panel&&h<=760&&h>565
 const left=dualRail?22:0
 const right=compact?(!props.intro&&!props.panel&&h>565?47:0):70
 const short=!props.intro&&!props.panel&&(compact?h<=565:h<=500)
 const top=short?(compact&&w<=558?225:113):compact?(intro?38:props.intro?54:(props.game.sources&&!props.panel?146:109)+(w<=558?43:0)):props.intro?60:82
 const bottom=short?(compact&&w<=558?115:compact?62:87):compact?(intro?h*.49:props.panel?h*.43:props.intro?42:173):intro?50:props.intro?30:116
 const height=h-top-bottom
 const width=w-side-right-left
 const focus=a.focus
 camera.base=Math.max(0.14,Math.min(width/focus.w, Math.max(height,125)/focus.h))
 camera.z=1
 camera.cx=focus.x+focus.w*.5-(side+left-right)/2/camera.base
 camera.cy=focus.y+focus.h*.5-(top-bottom)/2/camera.base
 if(compact&&intro)camera.cy+=40
 if(isSurvey.value&&surveys.value){
   const f=extent(Object.values(surveys.value).flat())
   camera.base=Math.max(.1,Math.min((w-(compact?25:145))/f.w,(h-(compact?204:175))/f.h))
   camera.cx=f.x+f.w/2; camera.cy=f.y+f.h/2+(compact?-4:0)/camera.base
 }
 hover.value=''
 point.value=null
 region.value=''
}
function changeSurvey(next:Survey){
 survey.value=next
 fit()
}
function frameRegion(id:string){
 if(!surveys.value?.[id])return
 const b=extent(surveys.value[id])
 const {w,h}=camera
 const panel=!mobile.value?(props.intro?320:360):0
 const top=props.intro?93:150
 const bottom=mobile.value?(props.intro?258:h*.54):props.intro?102:118
 const width=w-panel-(mobile.value?70:122)
 const height=Math.max(h-top-bottom,160)
 const z=Math.min(width/(b.w*1.19),height/(b.h*1.18))/camera.base
 camera.z=Math.max(1,Math.min(z,mobile.value?10:5))
 camera.cx=b.x+b.w/2-(panel-(mobile.value?22:45))/(2*scale.value)
 camera.cy=b.y+b.h/2-(top-bottom)/(2*scale.value)
}
function inspect(id:string){
 if(!id||id===region.value){fit();return}
 region.value=id;hover.value=''
 frameRegion(id)
}
function labelLocation(points:Point[]):Point{
 const rect=extent(points)
 return [rect.x+rect.w*.5,rect.y+rect.h*.5]
}
function constrain(){
 const f=atlas.value?.focus
 if(!f) return
 const gapX=camera.w/scale.value*.28,gapY=camera.h/scale.value*.23
 camera.cx=Math.max(f.x-gapX,Math.min(f.x+f.w+gapX,camera.cx))
 camera.cy=Math.max(f.y-gapY,Math.min(f.y+f.h+gapY,camera.cy))
}
function zoom(factor:number, anchor:Point=[camera.w/2+(props.intro&&!props.explore&&!mobile.value?camera.w*.13:0),camera.h/2]){
 const p=toWorld(anchor)
 camera.z=Math.max(.74,Math.min(mobile.value?10:5,camera.z*factor))
 const b=toWorld(anchor)
 camera.cx+=p[0]-b[0];camera.cy+=p[1]-b[1]
 constrain()
}
function locate(id:string){
 const p=atlas.value?.centers[id]
 if(!p)return
 const screen=position(p)
 if(screen[0]<(mobile.value?54:370)||screen[0]>camera.w-60||screen[1]<135||screen[1]>camera.h-(mobile.value?camera.h*.60:165)){
   camera.cx=p[0]-(mobile.value?0:155)/scale.value
   camera.cy=p[1]+(mobile.value?.21*camera.h:0)/scale.value
 }
}
function select(id:string){
 point.value=null
 if(props.intro)return
 if(id)emit('select',id)
 else emit('close')
}
function showLandmark(index:number){
 if(!atlas.value) return
 point.value=point.value===index?null:index
}
function focusLandmark(i:number){
 const item=atlas.value?.geo.landmarks[i]
 if(!item) return
 if(isSurvey.value)changeSurvey('places')
 camera.z=Math.min(mobile.value?9:5,Math.max(camera.z,1.65/camera.base))
 camera.cx=item.point[0]-(props.intro||mobile.value?0:130)/scale.value
 camera.cy=item.point[1]+(mobile.value?50:0)/scale.value
 point.value=i
}
defineExpose({fit,locate,focusLandmark,frameRegion,atlas})
function wheel(e:WheelEvent){
 if(!e.deltaY) return
 zoom(Math.exp(-Math.max(-130,Math.min(130,e.deltaY))*.0025),[e.clientX,e.clientY])
}
let pointers=new Map<number,Point>()
let last:Point=[0,0], start:Point=[0,0], prevDist=0
function distance(){
 const [a,b]=[...pointers.values()]
 return !a||!b?0:Math.hypot(a[0]-b[0],a[1]-b[1])
}
function middle():Point{
 const [a,b]=[...pointers.values()]
 return b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a
}
function down(e:PointerEvent){
 if(e.button!==0)return
 const [x,y]=[e.clientX,e.clientY]
 canvas.value?.setPointerCapture?.(e.pointerId)
 pointers.set(e.pointerId,[x,y])
 if(pointers.size===1){start=[x,y];dragging.value=false}
 else dragging.value=true
 last=middle();prevDist=distance()
}
function move(e:PointerEvent){
 const p:Point=[e.clientX,e.clientY]
 if(!pointers.has(e.pointerId)){
   if(isSurvey.value)hover.value=selectedZone(toWorld(p))
   else if(!props.intro&&!showPlaces.value)hover.value=mapZone(toWorld(p))
   return
 }
 pointers.set(e.pointerId,p)
 const c=middle(), d=distance()
 if(Math.hypot(c[0]-start[0],c[1]-start[1])>4)dragging.value=true
 if(dragging.value){
   if(d&&prevDist)zoom(d/prevDist,c)
   camera.cx-=(c[0]-last[0])/scale.value;camera.cy-=(c[1]-last[1])/scale.value
   constrain()
   hover.value=''
 }
 last=c;prevDist=d
}
function up(e:PointerEvent){
 if(!pointers.has(e.pointerId))return
 pointers.delete(e.pointerId)
 if(pointers.size){last=middle();prevDist=distance();return}
 if(!dragging.value&&e.type==='pointerup'){
   if(isSurvey.value)inspect(selectedZone(toWorld([e.clientX,e.clientY])))
   else if(point.value!==null) point.value=null
   else if(!showPlaces.value)select(mapZone(toWorld([e.clientX,e.clientY])))
   else emit('close')
 }
 dragging.value=false
}
function keyboard(e:KeyboardEvent){
 if(e.key==='+'||e.key==='=')zoom(1.3)
 else if(e.key==='-')zoom(1/1.3)
 else if(e.key==='Home')fit()
 else if(e.key==='ArrowUp')camera.cy-=70/scale.value
 else if(e.key==='ArrowDown')camera.cy+=70/scale.value
 else if(e.key==='ArrowLeft')camera.cx-=70/scale.value
 else if(e.key==='ArrowRight')camera.cx+=70/scale.value
 else return
 constrain()
 e.preventDefault()
}
let raf=0,prev=-99,observer:ResizeObserver|undefined
let destroyed=false,dpr=1
let animation=2900,followUntil=0,dirty=true
watch([camera,hover,focus,region,survey,()=>props.layer,()=>props.intro,()=>props.selected,()=>props.calm,()=>props.paused],
  ()=>{dirty=true},{flush:'sync'})
watch(()=>props.game,(next,previous)=>{
  dirty=true
  if(props.intro||props.calm||!local.value)return
  const now=performance.now()
  carryLights(next,previous,now)
  for(const id of Object.keys(next.zones)){
    const start=litSince(next,id)
    if(start!==undefined)followUntil=Math.max(start+LIGHT_TIME+100,followUntil)
    else if(previous.zones[id]?.mode!==next.zones[id].mode)followUntil=Math.max(now+1000,followUntil)
  }
},{flush:'sync'})
const lit:Record<string,number>={}
const paths:Record<string,Path2D>={}
const districtPaths:Record<string,Path2D>={}
const insetPaths:Record<string,Path2D>={}
function contour(poly:Point[]){
 const p=new Path2D()
 p.moveTo(...poly[0])
 for(let i=1;i<poly.length;i++)p.lineTo(...poly[i])
 p.closePath()
 return p
}
const palette=['#7ce8e2','#f0b155','#96baff','#91d49e','#e7bdff','#ff916a','#51d7fc']
function renderSurvey(ctx:CanvasRenderingContext2D,k:number){
 let i=0
 const pathsToDraw=isDistrict.value?districtPaths:paths
 const selected=region.value||hover.value
 ctx.save()
 ctx.fillStyle='#030b185c'
 const {cx,cy,w,h}=camera
 ctx.fillRect(cx-w/(2*k),cy-h/(2*k),w/k,h/k)
 for(const [id,p] of Object.entries(pathsToDraw)){
   const color=palette[i++%palette.length]
   ctx.fillStyle=selected===id?'#ffcb3812':selected?'#05132466':color+'30'
   ctx.fill(p)
   ctx.lineWidth=1.35/k;ctx.strokeStyle=selected?'#bdddf577':'#e5f4ffba'
   ctx.stroke(p)
 }
 if(selected&&pathsToDraw[selected]){
   ctx.lineWidth=2.6/k;ctx.strokeStyle='#ffcf36'
   ctx.stroke(pathsToDraw[selected])
   if(!isDistrict.value&&insetPaths[selected]){
     ctx.fillStyle='#33dddf24';ctx.fill(insetPaths[selected])
     ctx.strokeStyle='#76fcfe';ctx.lineWidth=2/k;ctx.setLineDash([6/k,4/k])
     ctx.stroke(insetPaths[selected])
   }
 }
 ctx.restore()
}
function resize(){
 if(!canvas.value||!board.value)return
 dirty=true
 const {width:w,height:h}=board.value.getBoundingClientRect()
 if(w<=0||h<=0)return
 camera.w=w;camera.h=h
 dpr=Math.min(devicePixelRatio||1,2,Math.max(1,2560/w))
 canvas.value.width=Math.round(w*dpr); canvas.value.height=Math.round(h*dpr)
 fit()
}
function draw(t:number){
 if(destroyed)return
 raf=requestAnimationFrame(draw)
 if(!canvas.value||!terrain||document.hidden)return
 const still=props.calm||(!props.intro&&props.paused)
 if(still&&!dirty&&t>followUntil)return
 if(!dragging.value&&t-prev<(props.calm?90:32)) return
 const ctx=canvas.value.getContext('2d',{alpha:false})
 if(!ctx)return
 const dt=Math.min(1,(t-prev)/1000);prev=t;dirty=false
 if(!still)animation+=Math.min(dt*1000,100)
 const k=scale.value,w=camera.w,h=camera.h
 const left=camera.cx-w/(2*k),top=camera.cy-h/(2*k)
 ctx.setTransform(dpr,0,0,dpr,0,0)
 ctx.fillStyle='#060f19';ctx.fillRect(0,0,w,h)
 ctx.save()
 ctx.scale(k,k);ctx.translate(-left,-top)
 for(const zone of props.city.zones){
   const id=zone.id
   const f=props.metrics.zones[id].fraction
   const target=props.intro?1:f
   lit[id]=props.calm?target:(lit[id]??target)+(target-(lit[id]??target))*Math.min(1,dt*6)
 }
 const hours=((props.game.minute+props.storyStart)/60)%24
 const night=props.intro?1:Math.max(Math.min(1,Math.max(0,(hours-17)/3)),Math.min(1,Math.max(0,(8-hours)/2)))
 ctx.save()
 terrain.draw(ctx,{x:left,y:top,w:w/k,h:h/k,scale:k},lit,animation/1000,night,
   props.intro?undefined:{
     zoom:camera.z,
     crisis:props.game.crisis,
     lights:props.calm?{}:lightWaves(props.game,t),
   })
 ctx.restore()
 if(isSurvey.value)renderSurvey(ctx,k)
 if(!showPlaces.value)for(const [id,path] of Object.entries(paths)){
   const z=props.game.zones[id]
   const hi=props.selected===id||hover.value===id||focus.value===id
   const fault=!!z.fault,off=z.mode==='off',lim=z.mode==='limited'
   const color=hi?'#ffdc65':fault?'#ff624b':off?'#e58c6e':lim?'#fab739':'#94c4dd'
   ctx.save()
   ctx.lineWidth=(hi?1.8:1)/k
   ctx.fillStyle=color+(hi?'21':fault?'21':off?'0d':lim?'10':'00')
   ctx.fill(path)
   if(!hi)ctx.setLineDash([4/k,4/k])
   ctx.strokeStyle=color+(hi?'fa':fault||off?'a0':'69')
   ctx.stroke(path);ctx.restore()
 }
 ctx.restore()
 if(!props.intro&&!props.calm&&(props.metrics.weather==='rain'||props.metrics.weather==='storm')){
   const storm=props.metrics.weather==='storm'
   ctx.beginPath()
   for(let i=0;i<(storm?390:160);i++){
     const x=(i*243.828+animation*(.08+i%16*.002))%(w+20)-10
     const y=(i*i*13.56+animation*(.49+i%15*.018))%(h+20)-10
     ctx.moveTo(x,y);ctx.lineTo(x+2,y+9+i%6)
   }
   ctx.lineWidth=.8;ctx.strokeStyle='rgba(172,215,246,.27)';ctx.stroke()
   if(!still&&storm&&animation%14900<370){
     ctx.fillStyle='rgba(156,192,255,'+(0.11*(1-animation%14900/370))+')';ctx.fillRect(0,0,w,h)
   }
 }
 if(loading.value){loading.value=false;emit('ready')}
}
async function init(){
 try{
   error.value=''
   const map=cityMaps[props.city.id]
   if(!map)throw new Error('Falta el mapa de '+props.city.name)
   const data=await map.load()
   validateAtlas(data,props.city.zones)
   if(destroyed)return
   for(const z of props.city.zones) {
     const coords=data.polygons[z.id]
     paths[z.id]=contour(coords)
     const inset=data.notes?.[z.id]?.inset
     if(inset)insetPaths[z.id]=contour(inset.area)
   }
   for(const [id,poly] of Object.entries(data.administrative?.shapes??{}))districtPaths[id]=contour(poly)
   atlas.value=data
   resize()
   terrain=createTerrain(data.geo,data.polygons,data.seed,data.dem)
   raf=requestAnimationFrame(draw)
 }catch(e){error.value='No se pudo abrir el mapa.'+(e instanceof Error?' '+e.message:'');console.error(e)}
}
onMounted(()=>{
 observer=new ResizeObserver(resize);observer.observe(board.value!)
 void init()
})
watch(()=>[props.intro,props.explore],()=>changeSurvey('places'))
watch(()=>props.layer,()=>{point.value=null;hover.value=''})
watch(()=>props.selected,id=>{if(id)locate(id);else if(mobile.value&&camera.z===1)fit()})
onUnmounted(()=>{destroyed=true;observer?.disconnect();cancelAnimationFrame(raf);terrain?.dispose()})
</script>

<template>
 <div ref="board" class="board" :class="[level,{dragging}]">
  <canvas ref="canvas" class="terrain" @pointerdown="down" @pointermove="move" @pointerleave="hover=''" @pointerup="up" @pointercancel="up"
   @wheel.prevent="wheel" @dblclick="zoom(1.6,[$event.clientX,$event.clientY])" @keydown="keyboard" tabindex="0" aria-label="Mapa interactivo. Flechas para mover, más y menos para acercar o alejar, Inicio para centrar."></canvas>
  <div class="mist"></div>
  <div v-if="error" class="map-error"><span>{{error}}</span><button class="gold" @click="init"><RotateCcw :size="15"/> Volver a intentar</button></div>
  <template v-if="atlas&&!loading">
   <div class="map-ink" @wheel.prevent="wheel">
    <template v-for="c in (isSurvey?[]:atlas.captions)" :key="c.name">
     <span v-if="c.style==='city' ? showPlaces&&camera.z<1.9 : c.style==='road' ? showPlaces&&scale>1 : !mobile&&scale>.36"
       :style="{...styles(c.at),'--tilt':(c.tilt||0)+'deg'}" :class="captionCase(c.style)">{{c.name}}</span>
    </template>
    <template v-if="isSurvey">
     <template v-for="(p,id) in centers" :key="id">
      <button v-if="!region||region===id&&!regionNote?.inset" :style="styles(p)" class="survey-pin"
       :class="{numbered:isDistrict,selected:region===id}" :aria-label="regionalTitle(String(id))" @click="inspect(String(id))"
       @mouseenter="hover=String(id)" @mouseleave="hover=''">{{isDistrict?id:regionalTitle(String(id))}}</button>
     </template>
     <span v-if="regionNote?.inset" class="survey-inner" :style="styles(labelLocation(regionNote.inset.area))">{{regionNote.inset.name}}</span>
     <template v-if="regionNote?.roads&&scale>.73">
       <span v-for="r in regionNote.roads" :key="r.name" class="geo-label geo-road survey-road" :style="{...styles(r.at),'--tilt':r.tilt+'deg'}">{{r.name}}</span>
     </template>
    </template>
    <template v-else-if="showPlaces">
     <button v-for="{i,item,label} in pinInfo" :key="i" class="place" :class="{'named':label,highlight:point===i}"
       @click="showLandmark(i)" :aria-label="item.name" :aria-pressed="point===i" :style="styles(item.point)">
       <component :is="iconMap[item.kind]??MapPin" :size="mobile?13:16" :stroke-width="1.9"/>
       <span>{{item.name}}</span>
     </button>
    </template>
    <template v-else>
     <button v-for="z in city.zones" :key="z.id" class="sector" :data-vero-zone="z.id" :class="[shortMode(z.id),{active:selected===z.id,working:metrics.zones[z.id].crew}]"
       :style="styles(atlas.centers[z.id])" :aria-label="z.name+' · '+pointerName(z.id)" :aria-pressed="selected===z.id" @click="select(z.id)"
       @mouseenter="hover=z.id" @mouseleave="hover=''" @focus="focus=z.id" @blur="focus=''">
      <i><Wrench v-if="metrics.zones[z.id].crew" :size="15"/><TriangleAlert v-else-if="game.zones[z.id].fault" :size="15"/><House v-else-if="local&&z.id==='sur'" :size="15"/><Droplets v-else-if="z.service==='water'" :size="15"/><Hospital v-else-if="z.service==='hospital'" :size="15"/><Zap v-else :size="14" fill="currentColor"/></i>
      <b>{{z.name}}</b>
      <small v-if="metrics.zones[z.id].crew">{{metrics.zones[z.id].crew!.end-game.minute}} min</small>
      <small v-else-if="game.zones[z.id].fault">Avería</small>
      <small v-else-if="game.zones[z.id].mode!=='full'||layer==='crew'">{{pointerName(z.id)}}</small>
      <small v-else>{{roundMW(metrics.zones[z.id].load)}} MW</small>
     </button>
     <button v-for="v in views" :key="'vista-'+v.id"
       class="street-preview" :style="{left:v.x+'px',top:v.y+'px'}"
       :aria-label="'Ver la cuadra de '+stationNames[v.id]+' · '+v.scene.short" @click="emit('street',v.id)">
       <span class="street-thumb">
         <Panorama :scene="v.scene" mini :calm="calm" :paused="paused" :start="v.start"/>
       </span>
       <span>{{v.scene.short}} <ArrowUpRight :size="13"/></span>
     </button>
    </template>
   </div>
   <nav class="survey-switch glass" v-if="explore" aria-label="Vistas geográficas">
     <button @click="changeSurvey('places')" :aria-pressed="survey==='places'">Lugares</button>
     <button @click="changeSurvey('sectors')" :aria-pressed="survey==='sectors'">Sectores</button>
     <button v-if="atlas.administrative" @click="changeSurvey('districts')" :aria-pressed="isDistrict">{{atlas.administrative.title}}</button>
   </nav>
   <div v-if="isSurvey" class="survey-note glass" :class="{chosen:region}">
     <span class="eyebrow"><MapPinned :size="15"/>{{isDistrict?atlas.administrative?.program:'Red de juego'}}</span>
     <button v-if="region" class="plain close" aria-label="Ver todas las áreas" @click="fit"><X :size="16"/></button>
     <h3>{{region?regionalTitle(region):isDistrict?Object.keys(surveys||{}).length+' distritos municipales':city.zones.length+' sectores eléctricos'}}</h3>
     <template v-if="isDistrict&&atlas.administrative">
       <p>Estas divisiones corresponden al programa municipal. Se muestran como referencia para comparar con los sectores de juego.</p>
       <a :href="atlas.administrative.url" target="_blank" rel="noopener noreferrer">{{atlas.administrative.source}}</a>
     </template>
     <template v-else-if="region">
       <p>{{regionNote?.intro||'Sector de la red de juego.'}}</p>
       <p v-if="regionNote?.inset"><b>{{regionNote.inset.name}}</b> · {{regionNote.inset.description}}</p>
     </template>
     <p v-else>Seleccioná una zona para acercarte. Los límites siguen calles y avenidas. La red eléctrica es ficticia.</p>
     <button class="link" v-if="region" @click="fit"><LocateFixed :size="15"/>Volver al plano</button>
   </div>
   <div class="map-tools" @wheel.prevent="wheel">
     <button v-if="intro&&!explore" class="icon explore" aria-label="Explorar el mapa" title="Explorar el mapa" @click="emit('explore')"><MapPinned :size="20"/></button>
     <div class="steps">
       <button class="icon" aria-label="Acercar" title="Acercar" @click="zoom(1.35)"><Plus :size="18"/></button>
       <button class="icon" aria-label="Alejar" title="Alejar" @click="zoom(1/1.35)"><Minus :size="18"/></button>
     </div>
     <button class="icon" aria-label="Centrar el mapa" title="Centrar el mapa" @click="fit"><LocateFixed :size="18"/></button>
     <button v-if="streetAccess" class="icon street-tool" :aria-label="'Ver la cuadra en '+stationNames[nearestStreet]"
       :title="'Ver la cuadra en '+stationNames[nearestStreet]+' (V)'" @click="emit('street',nearestStreet)">
       <Binoculars :size="19"/>
     </button>
   </div>
   <div v-if="intro||layer==='places'" class="scale-mark">
    <span class="coord">{{viewCoords}}</span><span class="distance" :style="{width:barWidth}">{{km>=1?km+' km':km*1000+' m'}}</span>
   </div>
   <div class="attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · <button @click="emit('credit')">Créditos</button></div>
   <div v-if="info&&point!==null" class="landmark glass" role="region" aria-label="Referencia del mapa">
     <button class="plain close" aria-label="Cerrar referencia" @click="point=null"><X :size="17"/></button>
     <span class="eyebrow"><MapPin :size="13"/> Referencia urbana</span>
     <h3>{{info.name}}</h3><p>{{info.description}}</p>
     <div class="place-footer">
      <button class="link" @click="focusLandmark(point)"><Crosshair :size="14"/> Ver de cerca</button>
      <button v-if="!intro&&mapZone(info.point)" class="link" @click="select(mapZone(info.point))">{{stationNames[mapZone(info.point)]}} <ArrowUpRight :size="14"/></button>
     </div>
   </div>
  </template>
 </div>
</template>

<style scoped>
.map-tools .street-tool{color:var(--gold);border-color:#ffc5337d}
.street-preview{
 display:flex;flex-direction:column;gap:0;pointer-events:auto;width:150px;height:99px;
 border:1px solid #ffdd8fbc;border-radius:12px;box-shadow:0 5px 20px #000a;
 background:#0b1725;overflow:hidden;font-size:11px;font-weight:680;color:#fff1cf;
}
.street-preview:hover,.street-preview:focus-visible{border-color:var(--gold);box-shadow:0 0 0 2px var(--gold),0 5px 15px #000b}
.street-preview>span{width:100%;display:flex;align-items:center;justify-content:space-between;padding:0 9px;height:24px}
.street-preview>span.street-thumb{height:73px;padding:0}
@media(max-width:760px){
 .street-preview{width:112px;height:76px;border-radius:9px;font-size:10px}
 .street-preview>span{height:21px;padding-inline:5px}
 .street-preview>span.street-thumb{height:53px}
}
</style>
