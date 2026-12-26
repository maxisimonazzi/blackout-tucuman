<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref,shallowRef,useId,watch} from 'vue'
import {ArrowRight,LocateFixed,Volume2,X} from 'lucide-vue-next'
import spoken from './spoken.json'
import Portrait from '../phone/Portrait.vue'
import {leader,place,type Box,type Placement} from './placement'

const props=defineProps<{
  target:string;title:string;text:string;kind:'tour'|'hint'|'live'
  step?:number;total?:number;action?:string;calm:boolean
  speaking?:keyof typeof spoken;canSpeak:boolean
}>()
const emit=defineEmits<{dismiss:[];action:[];point:[];repeat:[]}>()
const root=ref<HTMLElement>()
const card=ref<HTMLElement>()
const anchor=shallowRef<Box>()
const tray=shallowRef<Box>()
const position=shallowRef<Placement>()
const id=useId()
const label=computed(()=>props.kind==='tour'?'En pausa':props.kind==='live'?'En guardia':'Pista')
const progress=computed(()=>props.kind==='tour'&&props.step&&props.total ? props.step+' / '+props.total:'')
const arrow=computed(()=>position.value&&anchor.value?leader(position.value,anchor.value,tray.value):undefined)
const ringStyle=computed(()=>{
  const r=anchor.value
  return r?{left:r.left-4+'px',top:r.top-4+'px',width:r.width+8+'px',height:r.height+8+'px'}:undefined
})
const cardStyle=computed(()=>{
  const r=position.value
  return r?{left:r.left+'px',top:r.top+'px',maxHeight:r.height+'px'}:{visibility:'hidden' as const}
})

let frame=0
let resize:ResizeObserver
let changes:MutationObserver
let observed:Element|undefined
let reveal=false
function schedule(){
  if(!frame)frame=window.requestAnimationFrame(measure)
}
function newTarget(){
  reveal=true
  if(card.value)card.value.scrollTop=0
  schedule()
}
function point(){
  reveal=true
  emit('point')
  schedule()
}
function measure(){
  frame=0
  const layer=root.value, bubble=card.value
  if(!layer||!bubble)return
  const board=layer.parentElement!
  const {width,height,left,top}=layer.getBoundingClientRect()
  const rect=(el:Element):Box=>{
    const r=el.getBoundingClientRect()
    return {left:r.left-left,top:r.top-top,width:r.width,height:r.height}
  }
  const item=props.target?Array.from(board.querySelectorAll<HTMLElement>(props.target)).find(el=>el.getClientRects().length):undefined
  if(item!==observed){
    if(observed)resize.unobserve(observed)
    if(item)resize.observe(item)
    observed=item
  }
  let target:Box|undefined
  let panel:Box|undefined
  if(item){
    const parent=item.closest<HTMLElement>('.ops')
    if(parent?.clientHeight){
      // Solo desplazamos la ficha al entrar en un paso o a pedido del jugador.
      // Así se puede recorrer el resto de la lista sin que vuelva a saltar.
      if(reveal){
        const b=rect(parent),r=rect(item)
        const bottom=r.top+r.height-(b.top+b.height)
        if(bottom>-8)parent.scrollTop+=Math.ceil(bottom+8)
        else if(r.top<b.top+8)parent.scrollTop+=Math.floor(r.top-b.top-8)
      }
      panel=rect(parent)
    }
    const r=rect(item)
    if(r.width&&r.height&&r.left>=-1&&r.top>=-1&&r.left+r.width<=width+1&&r.top+r.height<=height+1){
      // Al hacer zoom el sector puede quedar debajo de otra ventana del mapa.
      const topmost=document.elementsFromPoint(left+r.left+r.width/2,top+r.top+r.height/2)
        .find(el=>!layer.contains(el))
      if(topmost&&item.contains(topmost))target=r
    }
  }
  reveal=false
  anchor.value=target
  tray.value=panel
  const controls=Array.from(board.querySelectorAll('.gamebar,.ops,.dispatch-strip,.overview,.sector,.notice,.layers,.quick,.map-tools,.radio-banner,.family-note'))
    .map(rect).filter(r=>r.width&&r.height)
  const natural={width:bubble.offsetWidth,height:bubble.scrollHeight+2}
  position.value=place({width,height},natural,target,controls,panel)
}
watch(()=>[props.target,props.kind,props.step],newTarget,{flush:'post'})
watch([()=>props.title,()=>props.text,()=>props.action,()=>!!anchor.value],schedule,{flush:'post'})
onMounted(()=>{
  resize=new ResizeObserver(schedule)
  resize.observe(root.value!)
  resize.observe(card.value!)
  changes=new MutationObserver(records=>{
    if(records.some(r=>!root.value?.contains(r.target)&&(r.type==='childList'||r.target===observed)))schedule()
  })
  changes.observe(root.value!.parentElement!,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class','hidden']})
  document.addEventListener('scroll',schedule,true)
  window.addEventListener('resize',newTarget)
  newTarget()
})
onBeforeUnmount(()=>{
  resize.disconnect()
  changes.disconnect()
  document.removeEventListener('scroll',schedule,true)
  window.removeEventListener('resize',newTarget)
  window.cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="vero-layer" ref="root" :class="{still:calm}">
    <div v-if="anchor" class="target-ring" data-coach-ring aria-hidden="true" :style="ringStyle"></div>
    <svg v-if="arrow" class="guide-line" aria-hidden="true">
      <path :d="arrow.path" fill="none" stroke="currentColor" stroke-width="2.5"/>
      <circle :cx="arrow.x" :cy="arrow.y" r="4" fill="currentColor"/>
      <path d="M1 0L-9 -6L-7 0L-9 6Z" :transform="arrow.head" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/>
    </svg>
    <aside class="vero-card" ref="card" data-coach :data-coach-kind="kind" :data-coach-target="target"
       :style="cardStyle" :aria-labelledby="id" @keydown.space.stop @keydown.esc.stop.prevent="emit('dismiss')">
      <header>
        <button v-if="canSpeak" type="button" class="portrait speaker" :class="{talking:!!speaking}" :data-speaking="speaking"
          :title="speaking?spoken[speaking]:'Volver a escuchar a Vero'" aria-label="Volver a escuchar a Vero" @click="emit('repeat')">
          <Portrait name="Vero"/><Volume2 :size="15"/>
        </button>
        <span v-else class="portrait"><Portrait name="Vero"/></span>
        <div class="profile">
          <b>Vero</b>
          <small>{{label}} <template v-if="progress">· {{progress}}</template></small>
        </div>
        <div v-if="progress" class="stages" aria-hidden="true">
          <i v-for="n in total" :key="n" :class="{achieved:n<=(step??0)}"></i>
        </div>
        <button type="button" class="dismiss" data-coach-dismiss
          :aria-label="kind==='tour'?'Omitir guía de Vero':'Cerrar sugerencia de Vero'" @click="emit('dismiss')">
          <span v-if="kind==='tour'">Omitir</span><X :size="16"/>
        </button>
      </header>
      <div aria-live="polite" aria-atomic="true">
        <h3 :id="id">{{title}}</h3>
        <p>{{text}}</p>
      </div>
      <footer v-if="action||target">
        <button v-if="target" type="button" class="point" data-coach-point :class="{shortcut:anchor&&kind==='tour'}"
          aria-label="Ubicar el control señalado por Vero" @click="point">
          <LocateFixed :size="15"/>{{anchor?'Ubicar':'Ir al control'}}
        </button>
        <button v-if="action" type="button" class="action" data-coach-action @click="emit('action')">
          {{action}}<ArrowRight :size="15"/>
        </button>
      </footer>
    </aside>
  </div>
</template>

<style scoped>
.vero-layer{position:absolute;inset:0;z-index:16;pointer-events:none;--signal:#ffcf4c}
.target-ring{position:absolute;border:2px solid var(--signal);border-radius:11px;box-shadow:0 0 0 2px #0f1a25c2,0 0 18px #ffc3308a,inset 0 0 10px #ffbf2920}
.guide-line{position:absolute;inset:0;width:100%;height:100%;color:var(--signal);filter:drop-shadow(0 1px 2px #070f17)}
.vero-card{
  position:absolute;width:min(338px,calc(100% - 18px));pointer-events:auto;overflow:auto;overscroll-behavior:contain;
  color:#f8faff;border:1px solid #f7c354aa;border-radius:15px;padding:14px 16px 15px;
  background:radial-gradient(ellipse at top left,#254254 0%,transparent 65%),linear-gradient(135deg,#132738,#0a1927);
  box-shadow:0 14px 36px #0008,0 0 0 3px #07121e70;user-select:text
}
header,.portrait,.stages,footer{display:flex;align-items:center}
header{gap:10px;margin-bottom:10px}
.portrait{width:39px;height:39px;border-radius:50%;border:2px solid #91f2e3;box-shadow:0 0 0 2px #0b202b;position:relative}
.portrait:after{content:'';position:absolute;width:8px;height:8px;border:2px solid #102334;bottom:-2px;right:-2px;background:#69edb7;border-radius:50%}
.portrait :deep(.phone-avatar){width:100%;height:100%}
.portrait.speaker{border-radius:50%;padding:0;flex:none;min-height:0}
.speaker::after{display:none}
.speaker>svg{position:absolute;right:-5px;bottom:-2px;color:#101a23;background:#79e4d5;border-radius:50%;padding:2px}
.portrait.talking{box-shadow:0 0 0 3px #71eddc36,0 0 16px #71eddc4a}
.talking>svg{background:var(--gold)}
.profile{display:grid;gap:2px;line-height:1.15}
.profile b{font-weight:780;font-size:16px;letter-spacing:-.35px}
.profile small{color:var(--signal);font:500 10px/1.3 var(--mono);letter-spacing:.45px;text-transform:uppercase;white-space:nowrap}
.stages{gap:3px;flex:1;max-width:74px}
.stages i{height:4px;flex:1;background:#436072;border-radius:2px}
.stages .achieved{background:var(--signal)}
button{user-select:none;font-size:12px;font-weight:650;min-height:34px;border-radius:7px;gap:5px}
.dismiss{color:#c3d3e3;margin-left:auto;margin-right:-5px;padding:0 6px;min-width:34px}
.dismiss:hover,.point:hover{color:white;background:#aaccff17}
h3{font:750 18px/1.14 Inter,sans-serif;letter-spacing:-.45px;margin-bottom:5px;text-wrap:balance}
p{font:470 14px/1.43 Inter,sans-serif;color:#dfebf6;text-wrap:pretty}
footer{flex-wrap:wrap;gap:5px}
footer button{margin-top:10px;padding:0 10px}
.point{color:#a2ddff;border:1px solid #8ec8ea3b}
.point.shortcut:not(:focus-visible){position:absolute;clip-path:inset(50%);overflow:hidden;white-space:nowrap;min-height:0;width:1px;height:1px;margin:0;padding:0;border:none}
.action{margin-left:auto;background:var(--gold);color:#101a23;font-weight:740}
.action:hover{background:#ffdb70}
@media(max-width:760px),(max-height:560px){
 .vero-card{border-radius:12px;padding:10px 12px 12px}
 header{margin-bottom:7px;gap:8px}
 .portrait{width:34px;height:34px}
 .profile b{font-size:14px}
 .profile small{font-size:9.5px}
 h3{font-size:16px;margin-bottom:4px}
 p{font-size:13px;line-height:1.35}
 footer button{margin-top:8px}
}
@media(prefers-reduced-motion:no-preference){
 .vero-layer:not(.still) .vero-card{animation:coach-enter .2s ease-out}
 .vero-layer:not(.still) .target-ring:before{content:'';position:absolute;inset:-2px;border-radius:inherit;border:2px solid #ffda68;animation:coach-beacon 1.7s ease-out 3}
}
@keyframes coach-enter{from{opacity:0;transform:translateY(4px)}}
@keyframes coach-beacon{from{opacity:.9}80%,100%{opacity:0;inset:-12px}}
</style>
