<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {ArrowUpRight,ChevronLeft,ChevronRight,House,MapPin,Pause,Play,SignalZero,TrafficCone,UsersRound,X,Zap,ZapOff,TriangleAlert} from 'lucide-vue-next'
import {temps} from '../ui'
import type {session} from '../session'
import Panorama from './Panorama.vue'
import {scene,storyLine} from './model'
import {litSince} from './lights'

const props=defineProps<{s:ReturnType<typeof session>;zone:string}>()
const emit=defineEmits<{close:[];select:[id:string]}>()
const {story,city,metrics,game,calm}=props.s
const dialog=ref<HTMLDialogElement>()
const selected=ref(props.zone)
const paused=ref(false)
const hidden=ref(document.hidden)
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
const prefer=ref(reduced.matches)
const still=computed(()=>calm.value||prefer.value)
const area=computed(()=>city.zones.find(z=>z.id===selected.value)??city.zones[0])
const current=computed(()=>scene(game.value,metrics.value,story.start,area.value.id))
const caption=computed(()=>storyLine(current.value))
const start=computed(()=>litSince(game.value,area.value.id))
const areas=computed(()=>{
  const order=game.value.cityId==='tucuman'?['sur','centro','norte','oeste','marcos','yerba','este']:[]
  return [...city.zones].sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
})
const n=computed(()=>areas.value.indexOf(area.value))
function advance(step:number){
  const list=areas.value
  selected.value=list[(n.value+step+list.length)%list.length].id
}
let origin:[number,number]|undefined
function swipe(e:TouchEvent) {
  if(!origin||!e.changedTouches.length)return
  const t=e.changedTouches[0]
  const x=t.clientX-origin[0],y=t.clientY-origin[1]
  origin=undefined
  if(Math.abs(x)>50&&Math.abs(x)>Math.abs(y)*1.7)advance(x<0?1:-1)
}
function motion(){prefer.value=reduced.matches}
function visibility(){hidden.value=document.hidden}
watch(()=>props.zone,id=>selected.value=id)
onMounted(()=>{
  dialog.value?.showModal()
  reduced.addEventListener('change',motion)
  document.addEventListener('visibilitychange',visibility)
})
onBeforeUnmount(()=>{
  dialog.value?.close()
  reduced.removeEventListener('change',motion)
  document.removeEventListener('visibilitychange',visibility)
})
</script>

<template>
  <dialog ref="dialog" class="street" aria-label="Vistas de calle" @cancel.prevent="emit('close')" @click.self="emit('close')"
    @keydown.left.prevent="advance(-1)" @keydown.right.prevent="advance(1)">
    <div class="street-inner">
      <header>
        <div class="street-heading">
          <span><MapPin :size="14"/> {{city.name}} · {{area.name}} <i/> <span>{{metrics.time}}</span></span>
          <h2 id="street-name">{{current.title}}</h2>
        </div>
        <button v-if="!still" class="round" :title="paused?'Animar la escena':'Pausar la animación'"
          :aria-label="paused?'Animar la escena':'Pausar la animación'" @click="paused=!paused">
          <Play v-if="paused" :size="17"/><Pause v-else :size="17"/>
        </button>
        <button type="button" class="round" aria-label="Cerrar vista de calle" autofocus @click="emit('close')"><X :size="19"/></button>
      </header>
      <div class="street-frame" @touchstart.passive="origin=[$event.touches[0].clientX,$event.touches[0].clientY]" @touchend.passive="swipe">
        <Panorama :key="area.id" :scene="current" :calm="still" :paused="paused||hidden" :start="start"/>
        <button class="round step prev" aria-label="Cuadra anterior" @click="advance(-1)"><ChevronLeft :size="23"/></button>
        <button class="round step next" aria-label="Cuadra siguiente" @click="advance(1)"><ChevronRight :size="23"/></button>
        <span class="weather">{{Math.round(metrics.temperature)}}° · {{temps[metrics.weather]}}</span>
        <span class="street-number">{{n+1}} / {{areas.length}}</span>
      </div>
      <div class="street-bottom">
        <div aria-live="polite" aria-atomic="true" class="street-word">
          <div class="street-status">
            <b :class="current.mode">
              <TriangleAlert v-if="current.fault" :size="15"/>
              <ZapOff v-else-if="current.mode==='off'" :size="15"/>
              <Zap v-else :size="15"/>{{current.stage}}
            </b>
            <b v-if="current.signals" class="off"><TrafficCone :size="14"/>Sin semáforos{{current.corridor?'':' · +6 min'}}</b>
            <b v-if="current.protest" class="off"><UsersRound :size="14"/>Protesta{{current.corridor?'':' · +12 min'}}</b>
            <b v-if="current.signalLost" class="off"><SignalZero :size="14"/>Sin señal</b>
            <b v-if="current.corridor" class="full">Corredor activo</b>
          </div>
          <p>{{caption}}</p>
        </div>
        <nav aria-label="Ir a la cuadra de otro sector">
          <button v-for="(z,i) in areas" :key="z.id" :aria-pressed="i===n" :aria-label="'Ver la cuadra de '+z.name"
            @click="selected=z.id"><House v-if="z.id==='sur'&&game.cityId==='tucuman'" :size="14"/>{{z.name}}</button>
        </nav>
        <footer>
          <small><Pause :size="12"/>En pausa <i/><span>Vista ilustrada</span></small>
          <button class="gold" @click="emit('select',area.id)">Ver sector <ArrowUpRight :size="18"/></button>
        </footer>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.street{
  --sp:clamp(15px,3.8vw,28px);background:#101e2b;color:var(--text);padding:0;
  display:none;position:fixed;inset:0;margin:auto;border:1px solid #7187a270;border-radius:21px;
  width:min(940px,calc(100vw - 38px));max-width:min(940px,112dvh);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);
  overscroll-behavior:contain;box-shadow:0 35px 110px #020817bd;overflow:auto;
}
.street[open]{display:block}
.street::backdrop{background:#030914bc;backdrop-filter:blur(7px)}
.street-inner{background:linear-gradient(110deg,#18293a,#0e1926)}
.street header,.street footer,.street-status,.street-status b,.street-heading>span,.street footer small,.street nav{display:flex;align-items:center;gap:9px}
.street header{padding:16px var(--sp);background:linear-gradient(115deg,#1c3449,#101e2b)}
.street-heading{flex:1;min-width:0}
.street-heading>span,.street footer small,.weather,.street-number{font:500 11px/1.3 var(--mono);text-transform:uppercase;letter-spacing:.055em}
.street-heading>span{color:var(--gold);gap:7px}
.street-heading h2{font:700 clamp(28px,4vw,38px)/1 var(--display);letter-spacing:.01em;margin-top:4px}
.street i{width:3px;height:3px;border-radius:50%;background:currentColor}
.round{background:#acdcff0c;color:#edf4ff;border:1px solid #b3cde030;border-radius:50%;height:40px;width:40px;flex:none}
.round:hover{border-color:var(--gold);color:var(--gold)}
.street-frame{position:relative;width:100%;aspect-ratio:2/1;overflow:hidden;touch-action:pan-y;background:#162841;max-height:53dvh}
.street-frame :deep(svg.st-panorama){position:absolute;inset:0}
.step,.weather,.street-number{position:absolute;background:#070f21b8;box-shadow:0 5px 10px #0002}
.step{top:50%;transform:translateY(-50%);border-color:#f4fcff55}
.prev{left:13px}.next{right:13px}
.weather,.street-number{bottom:13px;color:white;padding:6px 9px;border-radius:7px}
.weather{left:var(--sp)}.street-number{right:var(--sp)}
.street-bottom{padding:17px var(--sp) 15px}
.street-status{flex-wrap:wrap;gap:6px 15px;margin-bottom:5px}
.street-status b{font-size:13px;gap:6px;font-weight:700}
.full{color:var(--green)}.limited{color:var(--gold)}.off{color:#ffa087}
.street-word p{font-size:15px;line-height:1.48;font-weight:480;color:#e3eef6;min-height:2.96em;text-wrap:pretty}
.street nav{gap:6px;margin:9px 0 15px;flex-wrap:wrap}
.street nav button{gap:4px;min-height:37px;border-radius:8px;font-size:13px;font-weight:580;color:#c4d4e2;background:#b2cced0c;border:1px solid #bfd8f123;flex:1 1 auto;padding:4px 8px}
.street nav button:hover{color:white;border-color:#d9e7ee91}
.street nav [aria-pressed=true]{color:#ffda78;border-color:#ffcb387c;background:#ffce4f11}
.street footer{justify-content:space-between;border-top:1px solid var(--line);padding-top:14px}
.street footer small{color:var(--muted);font-size:10px}
.street footer .gold{min-height:40px}
@media(max-width:680px){
  .street{width:calc(100vw - 14px);max-width:none;border-radius:17px;max-height:calc(100dvh - 14px)}
  .street header{padding:14px var(--sp);gap:5px}
  .street-heading>span{font-size:10px;letter-spacing:0;gap:5px}
  .street-heading h2{font-size:26px}
  .round{width:35px;height:35px}
  .street-frame{aspect-ratio:1.4/1}
  .step{width:30px;height:42px;border-radius:9px}
  .prev{left:5px}.next{right:5px}
  .weather,.street-number{font-size:10px;bottom:8px;padding:5px 7px}
  .street-bottom{padding:14px var(--sp)}
  .street-status b{font-size:12px}
  .street-word p{font-size:14px;min-height:4.44em}
  .street nav button{font-size:12px;min-height:34px;padding:4px 8px}
  .street nav{gap:5px;margin:11px 0}
  .street footer{padding-top:11px}
  .street footer small{display:block;text-transform:none;line-height:1.45;max-width:88px}
  .street footer small svg,.street footer small span,.street footer i{display:none}
  .street footer .gold{font-size:13px;min-height:42px;padding:0 12px}
}
@media(max-height:600px){
  .street{max-height:calc(100dvh - 10px)}
  .street header{padding-block:9px}
  .street-heading h2{font-size:24px}
  .street-frame{aspect-ratio:1.7/1;max-height:none}
  .street-bottom{padding-block:11px}
  .street-word p{font-size:13px}
}
@media(max-height:600px) and (min-width:640px){.street{width:min(680px,96vw)}.street-frame{aspect-ratio:2/1}}
</style>
