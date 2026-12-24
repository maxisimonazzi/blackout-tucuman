<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,shallowRef} from 'vue'
import {ArrowRight,Check,ChevronRight,Clock3,FastForward,GraduationCap,Lightbulb,RotateCcw,Truck,X,Zap} from 'lucide-vue-next'
import Portrait from './phone/Portrait.vue'
import Panorama from './street/Panorama.vue'
import {scene} from './street/model'
import {begin,choose,city,engine,lesson,signedMW,steps,story,type Action} from './training/practice'

defineProps<{calm:boolean}>()
const emit=defineEmits<{close:[]}>()
const root=ref<HTMLDialogElement>()
const heading=ref<HTMLElement>()
const practice=shallowRef(begin())
const retry=ref('')
const point=computed(()=>steps.indexOf(practice.value.step))
const total=steps.length-1
const done=computed(()=>practice.value.step==='done')
const current=computed(()=>lesson(practice.value))
const hint=computed(()=>current.value.choices.find(action=>action.id===retry.value)?.hint)
const metrics=computed(()=>engine.metrics(practice.value.game))
const sectors=computed(()=>{
  const {game}=practice.value
  return city.zones.map(z=>{
    const m=metrics.value.zones[z.id]
    const street=scene(game,metrics.value,story.start,z.id)
    const label=m.crew&&!street.crew?'En camino':street.mode==='limited'?'Al 50 %':street.stage
    return {id:z.id,name:z.name,street,label,load:m.load,hot:m.surgeMW>0}
  })
})
const focusStep=()=>nextTick(()=>{
  if(root.value)root.value.scrollTop=0
  heading.value?.focus({preventScroll:true})
})
function select(action:Action){
  if(action.hint){
    retry.value=action.id
    return
  }
  practice.value=choose(practice.value,action.id)
  retry.value=''
  void focusStep()
}
function again(){
  practice.value=begin()
  retry.value=''
  void focusStep()
}
onMounted(()=>{
  root.value?.showModal()
  void focusStep()
})
onBeforeUnmount(()=>root.value?.close())
</script>

<template>
  <dialog class="training" ref="root" aria-label="Práctica con Vero" :data-step="practice.step"
    :class="{still:calm}" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <article>
      <header>
        <GraduationCap class="cap" :size="25"/>
        <h2>Práctica con Vero</h2>
        <span class="duration">3 min</span>
        <button class="icon" type="button" aria-label="Salir de la práctica" @click="emit('close')"><X :size="17"/></button>
      </header>
      <div class="space">
        <section class="board-demo" aria-label="Tablero de entrenamiento">
          <div class="strip">
            <span class="eyebrow"><Zap :size="14" fill="currentColor"/>Tucumán</span>
            <span class="demo-time"><Clock3 :size="14"/>{{metrics.time}}</span>
          </div>
          <div class="energy" :class="{low:metrics.margin<0}">
            <div><small>Disponible</small><b>{{metrics.available}} <i>MW</i></b></div>
            <span aria-hidden="true">−</span>
            <div><small>En uso</small><b>{{metrics.load}} <i>MW</i></b></div>
            <span aria-hidden="true">=</span>
            <div class="demo-margin">
              <small>Margen</small>
              <b>{{signedMW(metrics.margin)}} <i>MW</i></b>
            </div>
          </div>
          <div class="capacity" :class="{low:metrics.margin<0}" aria-hidden="true">
            <span :style="{width:Math.min(100,metrics.load/metrics.available*100)+'%'}"></span>
            <i v-if="metrics.margin<0" :style="{width:(1-metrics.available/metrics.load)*100+'%'}"></i>
          </div>
          <div class="places">
            <div v-for="z in sectors" :key="z.id" class="place-row" :class="z.street.mode" :data-practice-sector="z.id">
              <div class="image"><Panorama :scene="z.street" :calm="calm" mini/></div>
              <div>
                <b>{{z.name}}</b>
                <span class="condition"><i></i>{{z.label}}</span>
              </div>
              <strong>{{z.load}} MW <small v-if="z.hot">Con pico</small></strong>
            </div>
          </div>
        </section>
        <section class="coach" aria-label="Consigna">
          <div class="coach-id">
            <Portrait name="Vero"/>
            <div><b>Vero</b><span>Despacho</span></div>
            <span class="progress-label" v-if="done"><Check :size="15"/>Lista</span>
            <span class="progress-label" v-else>Paso {{point+1}} de {{total}}</span>
          </div>
          <div class="sequence" aria-hidden="true">
            <span v-for="i in total" :key="i" :class="{past:i<=point,now:i===point+1}"></span>
          </div>
          <h3 ref="heading" tabindex="-1" :class="{complete:done}" aria-describedby="practice-body">{{current.title}}</h3>
          <p id="practice-body" :class="{retry:hint}">{{current.body}}</p>
          <div role="status" aria-atomic="true">
            <p v-if="hint" class="feedback"><Lightbulb :size="16"/><span>{{hint}}</span></p>
          </div>
          <div v-if="done" class="actions">
            <button type="button" class="gold" data-practice="finish" @click="emit('close')">Volver al juego<ArrowRight :size="17"/></button>
            <button type="button" class="repeat" data-practice="again" @click="again"><RotateCcw :size="15"/>Repetir práctica</button>
          </div>
          <div v-else class="actions" :key="practice.step">
            <button type="button" v-for="a in current.choices" :key="a.id" :data-practice="a.id"
              :class="{primary:current.choices.length===1,tried:retry===a.id}" @click="select(a)">
              <FastForward v-if="a.wait" :size="16"/>
              <Truck v-else-if="a.command?.type==='dispatch'" :size="17"/>
              <span><b>{{a.label}}</b><small>{{a.detail}}</small></span>
              <ChevronRight :size="15"/>
            </button>
          </div>
        </section>
      </div>
      <footer><span><Check :size="14"/>Tu campaña y tus estrellas quedan a salvo.</span>
        <button v-if="!done" type="button" @click="again" data-practice="reset"><RotateCcw :size="13"/>Reiniciar</button>
      </footer>
    </article>
  </dialog>
</template>

<style scoped>
.training{
  --panel-space:clamp(17px,2.2vw,28px);
  background:#0e1b28;color:var(--text);padding:0;border:1px solid #45586a;border-radius:18px;
  width:min(900px,calc(100% - 36px));max-width:none;max-height:calc(100dvh - 32px);
  box-shadow:0 34px 100px #000a;overflow:auto;overscroll-behavior:contain;
}
.training::backdrop{background:#020810c9;backdrop-filter:blur(5px)}
header,.strip,.demo-time,.coach-id,.condition,.actions button,.progress-label,.feedback,footer,footer span{display:flex;align-items:center;gap:8px}
header{padding:14px var(--panel-space);background:linear-gradient(112deg,#182d40,#101b29);border-bottom:1px solid var(--line);gap:12px}
header .cap{color:var(--gold)}
header h2{font:760 21px/1.1 Inter,sans-serif;letter-spacing:-.04em}
header .icon{margin-left:auto}
.duration{font:500 11px/1.5 var(--mono);border:1px solid #acc8df47;color:#cad9ea;border-radius:5px;padding:3px 8px;white-space:nowrap}
.space{display:grid;grid-template-columns:1fr 1fr}
.space>section{min-width:0;padding:var(--panel-space)}
.board-demo{background:linear-gradient(135deg,#102234,#091521);border-right:1px solid var(--line)}
.strip{justify-content:space-between}
.demo-time{color:#e3edf7;font:500 13px var(--mono)}
.energy{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:end;gap:5px;margin-top:15px}
.energy>div{text-align:center}
.energy>div:first-child{text-align:left}
.energy .demo-margin{text-align:right;color:var(--green)}
.energy.low .demo-margin{color:var(--red)}
.energy b{display:block;font:800 33px/1.15 var(--display);white-space:nowrap}
.energy i{font:500 13px var(--mono)}
.energy small{font-size:12px;color:#b7cad9}
.energy>span{padding-bottom:5px;color:#97acbd;font-size:17px}
.capacity{display:flex;position:relative;margin:10px 0 19px;height:5px;border-radius:6px;background:#2c4052;overflow:hidden}
.capacity span{background:var(--green);border-radius:6px;transition:width .3s}
.capacity i{position:absolute;height:100%;right:0;background:var(--red);border-left:2px solid #0a1620}
.places{display:grid;gap:10px}
.place-row{--state:var(--green);display:flex;gap:14px;align-items:center;background:#182939;border-radius:9px;overflow:hidden;border:1px solid #9ec8ee20}
.place-row.limited{--state:var(--gold)}
.place-row.off{--state:var(--red)}
.image{width:39%;aspect-ratio:2/1;align-self:stretch}
.place-row b{font-size:15px;letter-spacing:-.025em}
.condition{color:var(--state);font:560 12px Inter,sans-serif;margin-top:5px;gap:6px}
.condition i{width:6px;height:6px;background:currentColor;border-radius:50%}
.place-row strong{margin-left:auto;padding-right:14px;font:500 13px var(--mono);text-align:right;white-space:nowrap}
.place-row strong small{display:block;font-size:10px;color:var(--gold);margin-top:2px}
.coach{display:flex;flex-direction:column;background:#122132}
.coach-id{gap:10px}
.coach-id span:not(.phone-avatar){color:#bccfe1;font-size:12px}
.coach-id b{font-size:15px;display:block}
.progress-label{margin-left:auto;font:500 11px var(--mono)}
.sequence{display:flex;gap:4px;margin-block:15px 21px}
.sequence span{height:4px;flex:1;border-radius:5px;background:#324a60}
.sequence span.past{background:var(--green)}
.sequence span.now{background:var(--gold)}
.coach h3{font:760 26px/1.14 Inter,sans-serif;letter-spacing:-.045em;margin:0 0 10px;outline:none;text-wrap:pretty}
.coach .complete{color:var(--green)}
.coach p{color:#d4e1ed;font:440 14px/1.59 Inter,sans-serif;text-wrap:pretty}
.coach .feedback{background:#45361f9e;color:#ffe3a5;padding:10px;border-radius:8px;margin-top:12px;font-size:13px;align-items:flex-start}
.coach .feedback svg{margin-top:2px}
.actions{display:grid;gap:9px;margin-top:auto;padding-top:24px}
.actions button{border-radius:8px;min-height:51px;padding:10px 13px;text-align:left;gap:10px}
.actions button:not(.gold){justify-content:space-between;background:#1c3043;border:1px solid #89b4dc59}
.actions button:hover:not(.primary,.gold){background:#284056;border-color:#9cb5d0}
.actions button>span{flex:1;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:3px 10px}
.actions button b{font-size:13.5px}
.actions button small{font:500 11px/1.45 var(--mono);color:#bad0e5}
.actions button.tried{border-color:#f2bd6b;background:#342f29}
.actions button.primary{background:var(--gold);border-color:transparent;color:#121e28}
.actions button.primary:hover{background:#ffdb66}
.actions button.primary small{color:#263746}
.actions button.repeat{justify-content:center}
footer{border-top:1px solid var(--line);font-size:12px;padding:8px var(--panel-space);color:#b8cbd9}
footer span svg{color:var(--green)}
footer button{margin-left:auto;min-height:32px;font-size:12px;gap:6px;color:#d6e3ed}
footer button:hover{color:var(--gold)}
.still *{transition:none}
@media (prefers-reduced-motion:reduce){.training *{transition:none}}
@media (min-width:701px) and (max-width:810px){
  .place-row{gap:8px}
  .place-row strong{padding-right:8px;font-size:12px}
  .condition{font-size:11px;gap:4px}
  .actions button{padding:8px;gap:5px}
  .actions button b{font-size:12px}
  .actions button small{font-size:10px}
}
@media (max-width:700px){
  .training{--panel-space:15px;width:min(510px,calc(100% - 18px));max-height:calc(100dvh - 20px);border-radius:13px}
  header{padding-block:9px;gap:9px}
  header .cap{width:21px}
  header h2{font-size:18px}
  .duration{font-size:10px;padding:2px 5px}
  .space{display:block}
  .board-demo{border-right:0;border-bottom:1px solid var(--line);position:relative}
  .space .board-demo{padding-block:10px 13px}
  .energy{margin:0}
  .energy b{font-size:27px}
  .energy small{font-size:11px}
  .energy i{font-size:11px}
  .energy>span{font-size:15px}
  .capacity{margin:6px 0 10px;height:4px}
  .places{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .place-row{display:block;padding-bottom:6px;position:relative}
  .image{width:100%;height:auto}
  .place-row b,.condition,.place-row strong{margin:4px 0 0;padding:0 7px;display:block;font-size:12px;text-align:left}
  .condition{font-size:10.5px}
  .condition i,.strip .eyebrow{display:none}
  .place-row strong{font-size:11px}
  .place-row strong small{display:inline;font-size:9px}
  .strip{position:absolute;right:var(--panel-space);bottom:-42px;pointer-events:none}
  .demo-time{font-size:11px;gap:4px}
  .coach-id :deep(.phone-avatar){width:34px;height:34px}
  .coach-id b{font-size:13px}
  .coach-id span:not(.phone-avatar){font-size:11px}
  .progress-label{margin-right:72px}
  .sequence{margin:10px 0 13px}
  .coach h3{font-size:21px;margin-bottom:7px}
  .coach p{font-size:13px;line-height:1.45}
  .coach .feedback{font-size:12px;padding:8px}
  .actions{padding-top:14px;gap:7px}
  .actions button{min-height:45px;padding:8px 9px;gap:6px}
  .actions button>span{gap:2px 6px}
  .actions button b{font-size:13px}
  .actions button small{font-size:10.5px}
  footer{padding-block:6px;font-size:11px}
  footer span{gap:4px}
  footer button{font-size:11px;gap:3px}
}
@media(max-width:365px){
  .training{--panel-space:11px}
  header .cap,.duration{display:none}
  .coach-id{gap:6px}
  .coach-id .progress-label{margin-right:57px;font-size:10px}
  .place-row strong small{display:none}
  .actions button b{font-size:12px}
  .actions button small{font-size:10px}
  .place-row b,.condition,.place-row strong{padding-inline:5px}
  footer span{max-width:67%}
}
@media (max-width:700px) and (max-height:685px){
  header{padding-block:4px}
  .space .board-demo{padding-block:4px 8px}
  .strip{bottom:-35px}
  .energy b{font-size:24px}
  .capacity{margin:4px 0 6px}
  .space .coach{padding-block:8px}
  .sequence{margin-block:6px 8px}
  .coach h3{font-size:19px;margin-bottom:5px}
  .coach p{line-height:1.36}
  .coach p.retry{display:none}
  .coach .feedback{margin-top:0}
  .actions{padding-top:8px;gap:4px}
  .actions button{min-height:44px}
}
</style>
