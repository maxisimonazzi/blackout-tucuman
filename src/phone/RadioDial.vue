<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {Play, Square, Volume2, RadioTower, LoaderCircle} from 'lucide-vue-next'
import {broadcasts,playBroadcast} from '../broadcast'

const props=defineProps<{chapter:number;enabled:boolean}>()
const emit=defineEmits<{enable:[]}>()
const clip=computed(()=>broadcasts[props.chapter])
const phase=ref<'idle'|'loading'|'playing'>('idle')
const error=ref(false)
const elapsed=ref(0)
const duration=computed(()=>clip.value?.duration||0)
const bars=Array.from({length:44},(_,i)=>5+Math.round((8+Math.abs(Math.sin(i*.19))*23)*(.27+Math.abs(Math.sin(i*12.5+i*i*17.364))*.9)))
const format=(n:number)=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
let playback:(()=>void)|undefined
let interval:number|undefined
let generation=0

function stop(finished=false) {
  generation++
  window.clearInterval(interval)
  playback?.()
  playback=undefined
  phase.value='idle'
  elapsed.value=finished?duration.value:0
}
async function listen() {
  if(phase.value!=='idle') {stop();return}
  if(!props.enabled||!clip.value?.file||document.hidden) return
  error.value=false
  elapsed.value=0
  const queued=++generation
  phase.value='loading'
  try {
    const release=await playBroadcast(props.chapter)
    if(queued!==generation||!props.enabled||document.hidden) {release();return}
    playback=release
    phase.value='playing'
    const start=performance.now()
    interval=window.setInterval(()=>{
      elapsed.value=(performance.now()-start)/1000
      if(elapsed.value>=duration.value+.15)stop(true)
    },100)
  } catch {
    if(queued!==generation)return
    stop()
    error.value=true
  }
}
function suspend() {if(document.hidden)stop()}
watch(()=>props.enabled,v=>{if(!v) stop()})
watch(()=>props.chapter,()=>stop())
onMounted(()=>document.addEventListener('visibilitychange',suspend))
onBeforeUnmount(()=>{
  document.removeEventListener('visibilitychange',suspend)
  stop()
})
</script>

<template>
  <section v-if="clip" class="dial">
    <div class="dial-art">
      <div class="dial-band"><RadioTower :size="17"/> FM DEL PARQUE <i/> APERTURA</div>
      <h3>{{clip.title}}</h3>
      <div v-if="clip.file" class="dial-transport">
        <button :aria-label="phase==='idle'?'Reproducir apertura de radio':'Detener audio'" :disabled="!enabled||!clip.file" @click="listen">
          <LoaderCircle v-if="phase==='loading'" class="dial-spin" :size="20"/>
          <Square v-else-if="phase==='playing'" :size="15" fill="currentColor"/>
          <Play v-else :size="19" fill="currentColor"/>
        </button>
        <div class="dial-wave" aria-hidden="true">
          <i v-for="(h,i) in bars" :key="i" :style="{height:h+'px'}" :class="{played:duration>0&&elapsed/duration>i/bars.length}"/>
        </div>
        <time>{{format(phase==='playing'?Math.min(duration,elapsed):duration)}}</time>
      </div>
      <button v-if="!enabled&&clip.file" class="dial-enable" @click="emit('enable')"><Volume2 :size="16"/> Activar sonido</button>
      <p v-if="error||!clip.file" role="status">El audio de la apertura no está disponible. Podés leer el parte abajo.</p>
    </div>
    <div class="dial-text">
      <h4>Transcripción</h4>
      <p>{{clip.text}}</p>
    </div>
  </section>
</template>

<style scoped>
.dial{border-radius:22px;background:#192938;overflow:hidden}
.dial-art{padding:18px;background:radial-gradient(ellipse at 90% 100%,#cc5f417f,transparent 61%),linear-gradient(140deg,#45366a,#452c52);position:relative}
.dial-art::before{content:"";position:absolute;top:0;right:0;width:150px;height:100%;background:repeating-radial-gradient(circle at 100% 50%,transparent 0 13px,#ffe6b419 14px 15px);pointer-events:none}
.dial-art>*{position:relative}
.dial-band,.dial-text h4{display:flex;align-items:center;gap:8px;font:500 10.5px var(--mono);letter-spacing:.06em;color:#ffe697}
.dial-band i{width:3px;height:3px;background:#ffe7a0;border-radius:50%}
.dial h3{font-size:21px;line-height:1.15;margin:15px 0 18px;text-wrap:balance;letter-spacing:-.025em}
.dial-transport{display:flex;align-items:center;gap:12px}
.dial-transport button{height:44px;width:44px;border-radius:50%;background:#ffe39e;color:#2f1f35;flex:none}
.dial-transport button:hover:not(:disabled){background:#fff2cc}
.dial-transport button:disabled{opacity:.47}
.dial-wave{display:flex;align-items:center;gap:2px;flex:auto;overflow:hidden}
.dial-wave i{background:#e4d1f49c;border-radius:3px;flex:1;min-width:1px}
.dial-wave .played{background:#ffe39e}
.dial-transport time{font:500 12px var(--mono);color:#fff4e2}
.dial-art .dial-enable{color:#f8e4ff;background:#371e4d8c;border-radius:10px;margin-top:13px;padding:10px 15px;font-size:13px}
.dial-art p{font-size:13px;margin-top:12px}
.dial-text{padding:16px 18px 18px}
.dial-text h4{margin-bottom:7px;color:#a7c0d2;text-transform:uppercase;letter-spacing:.1em}
.dial-text p{font-size:14px;line-height:1.52;color:#f4f7fa}
.dial-spin{animation:phone-spin 1.2s linear infinite}
@keyframes phone-spin{to{transform:rotate(360deg)}}
</style>
