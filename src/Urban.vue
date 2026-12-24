<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {ArrowUpRight, CarFront, Check, ChevronRight, Clock3, Construction, MapPin, Pause, RadioTower, Route, SignalZero, Siren, TrafficCone, X} from 'lucide-vue-next'
import type {session} from './session'
import {ANTENNA, BLOCKADE, CELL_DELAY, outlook, TRAFFIC, travelDelay} from './core/crisis'
import {modes} from './ui'

const props=defineProps<{s:ReturnType<typeof session>;initial:string}>()
const emit=defineEmits<{close:[];select:[id:string];street:[id:string]}>()
const {city,engine,game,metrics,act}=props.s
const root=ref<HTMLDialogElement>()
const state=computed(()=>game.value.crisis!)
const zones=computed(()=>city.zones.map(z=>({
  id:z.id,name:z.name,condition:state.value.zones[z.id],mode:game.value.zones[z.id].mode,
  delay:travelDelay(game.value,z.id)
})))
const target=ref(props.initial||[...zones.value].sort((a,b)=>b.condition.strain-a.condition.strain)[0].id)
const chosen=computed(()=>zones.value.find(z=>z.id===target.value)!)
const z=computed(()=>chosen.value.condition)
const next=computed(()=>outlook(z.value,chosen.value.mode))
const current=computed(()=>state.value.corridor)
const corridor=computed(()=>city.zones.find(r=>r.id===current.value?.zone)?.name)
const command=computed(()=>({type:'corridor' as const,zone:target.value}))
const estimate=computed(()=>engine.preview(game.value,command.value))
const count=computed(()=>zones.value.filter(item=>item.delay>0).length)
const blocked=computed(()=>zones.value.filter(r=>r.condition.protest).length)
const blind=computed(()=>zones.value.filter(r=>r.condition.signalLost).length)
const details=computed(()=>[
 {title:'Semáforos',icon:CarFront,active:z.value.signals,threshold:TRAFFIC,body:z.value.signals?'Sin luz en los cruces · +6 min de viaje':'Cruces habilitados'},
 {title:'Antenas',icon:RadioTower,active:z.value.signalLost,threshold:ANTENNA,body:z.value.signalLost?'Señal débil · hasta '+CELL_DELAY+' min de demora':'Mensajes sin demora'},
 {title:'Calles',icon:Construction,active:z.value.protest,threshold:BLOCKADE,body:z.value.protest?'Protesta vecinal · +12 min de desvío':'Sin bloqueos'},
])
const display=computed(()=>current.value?.zone===target.value?'Corredor activo':z.value.protest?'Desvíos':z.value.signalLost?'Señal débil':z.value.signals?'Cruces lentos':'Normal')
onMounted(()=>root.value?.showModal())
</script>

<template>
 <dialog ref="root" class="urban" aria-label="Guardia urbana" @cancel.prevent="emit('close')" @click.self="emit('close')">
  <article>
   <header>
    <div><span class="eyebrow"><Siren :size="15"/>GUARDIA URBANA</span><h2>Tránsito y señal</h2></div>
    <span class="ur-time"><Pause :size="13"/>{{metrics.time}}</span>
    <button class="icon" aria-label="Cerrar guardia urbana" @click="emit('close')"><X :size="17"/></button>
   </header>
   <div class="ur-facts">
    <span><CarFront :size="19"/><b>{{count}}</b> con demoras</span>
    <span><SignalZero :size="18"/><b>{{blind}}</b> sin señal estable</span>
    <span><Construction :size="18"/><b>{{blocked}}</b> con protestas</span>
   </div>
   <div class="ur-body">
    <section class="ur-list">
     <h3>Sectores <small>Viaje extra</small></h3>
     <button v-for="item in zones" :key="item.id" :data-urban="item.id" :aria-pressed="item.id===target" @click="target=item.id">
      <span class="ur-light" :class="item.mode"></span>
      <span>{{item.name}}</span>
      <span class="ur-icons">
       <SignalZero v-if="item.condition.signalLost" :size="15"/>
       <Construction v-if="item.condition.protest" :size="15"/>
       <Route v-if="current?.zone===item.id" :size="16"/>
      </span>
      <b :class="{warn:item.delay}">{{item.delay?'+'+item.delay+' min':current?.zone===item.id?'Libre':'—'}}</b><ChevronRight :size="15"/>
     </button>
     <p>Con luz plena, las calles y la señal se recuperan por etapas. Al 50 % las antenas se recuperan, pero los cruces siguen lentos.</p>
    </section>
    <section class="ur-report">
     <div class="ur-name">
      <div><h3>{{chosen.name}}</h3><small>{{modes[chosen.mode]}} · {{display}}</small></div>
      <button class="ur-look" @click="emit('select',target)">Ir al sector <ArrowUpRight :size="14"/></button>
     </div>
     <div class="ur-rows">
      <div v-for="r in details" :key="r.title" :class="{warn:r.active}">
       <span><component :is="r.icon" :size="17"/></span>
       <div><b>{{r.title}}</b><small>{{r.body}}</small></div>
       <div class="ur-meter"><i :style="{width:Math.min(100,z.strain/r.threshold*100)+'%'}"></i></div>
      </div>
     </div>
     <p class="ur-hint" aria-live="polite"><Clock3 :size="14"/>
      <span v-if="next">{{next.text}} en {{next.minutes}} min si seguís así.</span>
      <span v-else-if="chosen.mode==='off'">Dale al menos el 50 % para empezar a recuperar la señal.</span>
      <span v-else-if="chosen.mode==='limited'">Los cruces necesitan luz plena para normalizarse.</span>
      <span v-else>Sin incidentes previstos con este suministro.</span>
     </p>
     <div class="ur-plan">
      <div><Route :size="17"/><strong>Operativo de tránsito</strong><small :class="{free:!current}">{{current?corridor+' · '+(current.until-game.minute)+' min':'Disponible'}}</small></div>
      <p>Un solo corredor evita la demora vial en los próximos envíos. Los equipos en viaje conservan su horario.</p>
      <button v-if="estimate.ok" class="gold" data-corridor @click="act(command)">Abrir corredor · {{estimate.minutes}} min <span>−{{chosen.delay}} min</span></button>
      <p v-else-if="current" class="ur-status" role="status"><Check :size="15"/>Tránsito dirige el paso en {{corridor}}.</p>
      <p v-else class="ur-status"><TrafficCone :size="15"/>Elegí un sector con demora para abrir el paso.</p>
     </div>
     <button v-if="city.id==='tucuman'" class="ur-ground" @click="emit('street',target)"><MapPin :size="15"/>Ver la cuadra · {{chosen.name}} <ChevronRight :size="15"/></button>
    </section>
   </div>
  </article>
 </dialog>
</template>

<style scoped>
.urban{width:min(850px,100vw - 28px);max-width:none;max-height:calc(100dvh - 28px);padding:0;height:fit-content;color:var(--text);background:#0d1a27;overflow-y:auto;overscroll-behavior:contain;border-radius:15px;border:1px solid #c3dbf63b;box-shadow:0 28px 95px #0009}
.urban::backdrop{background:#020a15aa;backdrop-filter:blur(6px)}
article{background:linear-gradient(140deg,#162c3d,#0b1824 66%);font-size:13px}
header,.ur-facts,.ur-facts span,.ur-time,.ur-plan>div,.ur-name,.ur-list h3,.ur-hint,.ur-rows>div,.ur-status{display:flex;align-items:center}
header{padding:20px 24px;gap:20px}
h2,.ur-name h3{font:700 32px/1.05 var(--display);text-transform:uppercase;margin-top:6px}
.ur-name h3{font-size:27px;text-transform:none;margin:0}
.ur-time{margin-left:auto;color:#b7cadd;font:500 12px var(--mono);gap:6px}
.ur-facts{border-block:1px solid var(--line);background:#04101c6b;justify-content:space-around;padding:13px 4px;gap:4px}
.ur-facts span{gap:7px;color:#bbcfe0;font-size:12px}
.ur-facts b{font:600 19px var(--display);color:white}
.ur-facts svg{color:var(--gold)}
.ur-body{display:grid;grid-template-columns:40% 1fr}
.ur-list{border-right:1px solid var(--line);padding:22px 15px}
.ur-list h3{justify-content:space-between;font:500 11px var(--mono);text-transform:uppercase;color:#bcd1df;padding:0 14px 9px}
.ur-list h3 small{font-size:10px}
.ur-list button{padding:0 14px;width:100%;height:48px;border:1px solid transparent;border-radius:7px;font-weight:600;gap:8px}
.ur-list button:hover{background:#29445a73}
.ur-list button[aria-pressed=true]{border-color:#ffca41bf;background:#ffca410b;color:var(--gold)}
.ur-light{width:7px;height:7px;border-radius:50%;background:var(--green)}
.ur-light.limited{background:var(--gold)}.ur-light.off{background:var(--red)}
.ur-list button b{font:500 11px var(--mono);color:#9fb3c4}
.ur-icons{margin-left:auto;display:flex;gap:5px;color:#d4e6f6}
.ur-list p,.ur-plan p{font-size:12px;color:#aabfd2;line-height:1.55}
.ur-list p{padding:14px 14px 0;border-top:1px solid var(--line);margin-top:9px}
.ur-report{padding:21px 27px}
.ur-name{justify-content:space-between;gap:6px;margin-bottom:12px}
.ur-name small,.ur-rows small{font-size:11.5px;color:#acbed1;display:block;margin-top:3px}
.ur-look,.ur-ground{color:#aad2f7;gap:5px;font-size:12px;font-weight:600}
.ur-look:hover,.ur-ground:hover{color:white}
.ur-rows>div{gap:11px;padding-block:10px;border-top:1px solid var(--line)}
.ur-rows>div>span{border-radius:7px;height:32px;width:32px;flex-shrink:0;display:grid;place-items:center;background:#7fafd71c}
.ur-rows b{font-size:12.5px}
.ur-meter{margin-left:auto;min-width:30px;width:20%;height:5px;background:#32475a;overflow:hidden;border-radius:3px}
.ur-meter i{display:block;background:var(--gold);height:100%}
.warn .ur-meter i{background:var(--red)}
.ur-hint{gap:7px;color:#ffdc94;font-size:12px;margin:5px 0 14px}
.ur-plan{background:#14293a;padding:13px 15px;border:1px solid var(--line);border-radius:9px}
.ur-plan>div{gap:6px;flex-wrap:wrap}
.ur-plan>div small{font-size:11px;margin-left:auto;color:#ffd378}
.ur-plan>div .free,.ur-plan .ur-status,.ur-rows>div>span{color:var(--green)}
.ur-plan p{margin-top:7px}
.ur-plan .gold{width:100%;justify-content:space-between;min-height:40px;margin-top:12px;font-size:12px}
.ur-status{gap:7px}
.ur-ground{margin:15px auto 0;min-height:25px}
.ur-list button .warn,.ur-rows>div.warn>span{color:var(--red)}
@media(max-width:700px){
 .urban{width:calc(100vw - 16px);max-height:calc(100dvh - 16px);border-radius:11px}
 header{padding:14px 16px;gap:10px}
 header h2{font-size:25px}
 .ur-facts{padding:8px 0}.ur-facts span{font-size:10px;gap:3px}.ur-facts svg{display:none}.ur-facts b{font-size:16px}
 .ur-body{display:block}
 .ur-list{padding:12px 13px 0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;border:0}
 .ur-list h3,.ur-list p,.ur-list button>svg,.ur-icons{display:none}
 .ur-list button{display:grid;grid-template-columns:auto 1fr;text-align:left;align-content:center;gap:1px 5px;padding:4px 6px;height:44px;font-size:11px;border-color:var(--line);white-space:nowrap}
 .ur-list button b{grid-column:2;font-size:10px}.ur-light{width:5px;height:5px}
 .ur-report{padding:14px 15px}
 .ur-rows>div{padding:7px 0;gap:8px}.ur-rows small{margin-top:1px;font-size:11px}.ur-meter{width:14%}
 .ur-hint{font-size:11px}.ur-plan{padding:10px}.ur-plan p{font-size:11.5px}
 .ur-name h3{font-size:23px}.ur-plan .gold{padding:0 10px}
}
@media(max-width:370px){
 .ur-list{grid-template-columns:repeat(3,minmax(0,1fr))}
 .ur-time{font-size:11px}
 .ur-meter{display:none}
 .ur-report{padding:10px 12px}
 .ur-rows>div{padding:5px 0}
 .ur-plan>div small{margin-left:0}
}
</style>
