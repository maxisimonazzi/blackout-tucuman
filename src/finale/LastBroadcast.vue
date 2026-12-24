<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { LoaderCircle, Play, RadioTower, Square, Volume2 } from 'lucide-vue-next'
import { broadcasts, playBroadcast } from '../broadcast'

const props=defineProps<{ enabled:boolean; dedication:string; calm:boolean }>()
const emit=defineEmits<{ enable:[] }>()
const clip=broadcasts[6]
const bars=Array.from({length:50},(_,i)=>Math.round(6+39*Math.abs(Math.sin(11*i)*Math.cos(i/8))))
const status=ref<'idle'|'loading'|'playing'>('idle')
const progress=ref(0)
const failed=ref(false)
const total=clip?.duration ?? 0
const timer=computed(()=> '0:'+String(Math.floor(status.value==='playing'?progress.value:total)).padStart(2,'0'))
let release:(()=>void)|undefined
let tick:number|undefined
let ticket=0
function stop(end=false){
  ticket++
  if (tick!==undefined) window.clearInterval(tick)
  tick=undefined
  release?.()
  release=undefined
  status.value='idle'
  progress.value=end?total:0
}
async function toggle(){
  if (status.value!=='idle') {stop();return}
  if (!clip?.file || !props.enabled || document.hidden) return
  const token=++ticket
  failed.value=false
  status.value='loading'
  progress.value=0
  try {
    const cancel=await playBroadcast(6)
    if (token!==ticket || !props.enabled || document.hidden) {cancel();return}
    release=cancel
    const start=performance.now()
    status.value='playing'
    tick=window.setInterval(()=>{
      progress.value=(performance.now()-start)/1000
      if(progress.value>=total+.12) stop(true)
    },125)
  }catch{
    if (token===ticket) {stop();failed.value=true}
  }
}
function hide(){if(document.hidden)stop()}
onMounted(()=>document.addEventListener('visibilitychange',hide))
watch(()=>props.enabled,enabled=>{if(!enabled)stop()})
onBeforeUnmount(()=>{
  document.removeEventListener('visibilitychange',hide)
  stop()
})
</script>

<template>
  <div class="radio-end">
    <section>
      <span class="fm"><RadioTower :size="19"/>FM DEL PARQUE <i/> 06:00</span>
      <h3>{{clip?.title ?? 'Hasta la próxima, Tucumán'}}</h3>
      <div v-if="clip?.file" class="transport">
        <button v-if="!enabled" type="button" class="enable" data-finale-enable @click="emit('enable')"><Volume2 :size="17"/>Activar sonido</button>
        <button v-else type="button" :aria-label="status==='idle'?'Escuchar la despedida':'Detener la despedida'" data-finale-play @click="toggle">
          <component :is="status==='idle'?Play:status==='loading'?LoaderCircle:Square" :size="18" :fill="status==='loading'?'none':'currentColor'"/>
        </button>
        <div v-if="enabled" class="bars" aria-hidden="true">
          <i v-for="(bar,i) in bars" :key="i" :style="{height:bar+'px'}" :class="{played:!calm&&progress/total>i/bars.length}"/>
        </div>
        <time>{{timer}}</time>
      </div>
      <p v-if="failed" role="status">No se pudo escuchar la radio. La despedida sigue escrita acá.</p>
      <p>«{{clip?.text ?? 'Son las seis de la mañana. Desde la vereda ya se ve el cerro. A quienes pasaron el verano de guardia, gracias por quedarse del otro lado. Esto fue FM del Parque. Hasta la próxima, Tucumán.'}}»</p>
    </section>
    <aside><span>La dedicatoria del día</span><p>{{dedication}}</p></aside>
  </div>
</template>

<style scoped>
.radio-end{padding:clamp(18px,4vw,32px) var(--edge);max-width:710px;margin:auto}
.radio-end section{padding:clamp(18px,3.4vw,30px);border-radius:17px;border:1px solid #c3add64a;background:repeating-linear-gradient(-35deg,#fffff904 0 2px,transparent 2px 9px),radial-gradient(ellipse at 95% -20%,#c85e57,transparent 64%),linear-gradient(120deg,#29254c,#472549);box-shadow:0 12px 43px #03031859}
.fm,.transport,.bars{display:flex;align-items:center}
.fm,.radio-end aside span{font:500 11px var(--mono);letter-spacing:.075em;color:#ffdbbd;text-transform:uppercase;gap:9px}
.fm i{margin-left:auto;width:7px;height:7px;background:#ffab84;border-radius:50%;box-shadow:0 0 12px #ffb16b}
.radio-end h3{margin:14px 0 17px;font:800 clamp(32px,5vw,49px)/1.02 var(--display);letter-spacing:-.015em}
.transport{gap:16px;margin:0 0 16px}
.transport button{width:44px;height:44px;flex:none;background:#ffe9d5;border-radius:50%;color:#382440}
.transport button:hover{background:#fff}
.transport .enable{margin-right:auto;border-radius:10px;width:auto;padding:0 16px;font-size:13px;font-weight:690}
.transport time{font:500 13px var(--mono)}
.bars{flex:1;gap:2px;overflow:hidden;min-width:0;justify-content:space-between}
.bars i{flex:1;border-radius:4px;background:#b89cb3}
.bars .played{background:#ffd0a2}
.radio-end p{font:500 15px/1.54 Inter,sans-serif;color:#fff4e8}
.radio-end aside{border-left:3px solid #f0b870;padding-left:15px;margin-top:20px}
.radio-end aside p{color:#d5e3ef;margin-top:5px;font-size:14px}
@media(max-width:500px){.radio-end p{font-size:14px}.radio-end aside p{font-size:13px}.fm{font-size:10px}}
</style>
