<script setup lang="ts">
import {computed,ref,onMounted,watch} from 'vue'
import {
  ArrowRight, BookOpenCheck, Check, Clock3, Dices, Flame, Network, Play, RotateCcw, X, Zap, Flag,
  Sunrise, Star,
} from 'lucide-vue-next'
import {episodes,type Difficulty} from './content'
import {formatTime} from './core'
import {bestKey,bestStars,labels,numberOf,legacy,effectText,newRun,readSaved,randomSeed,scenario,type Playback,type Run} from './campaign'
import type {session} from './session'
import Postcard from './Postcard.vue'
import {notebook} from './content/tucuman/cuaderno'
import {goals} from './missions'
import {storageRead} from './ui'
import Stars from './Stars.vue'

const props=defineProps<{s:ReturnType<typeof session>;initial:number}>()
const emit=defineEmits<{close:[];launch:[p:Playback];finale:[]}>()
const root=ref<HTMLDialogElement>()
const chapter=ref(props.initial)
const slots=episodes.map((_,i)=>readSaved(i))
const played=episodes.map(ep=>props.s.history.value.find(r=>r.episode===ep.story.id))
const album=episodes.map((_,i)=>bestStars(i)).reduce((sum,n)=>sum+n,0)
const book=notebook(played)
const initial=props.s.run
const drafts=episodes.map((_,i)=>slots[i]?.run??(i===initial.chapter&&!initial.classic?initial:newRun(i,initial.difficulty,initial.advanced)))
const diff=ref<Difficulty>(drafts[chapter.value].difficulty)
const advanced=ref(drafts[chapter.value].advanced)
const division=computed(()=>({difficulty:diff.value,advanced:advanced.value}))
const marks=computed(()=>episodes.map((_,i)=>bestStars(i,division.value)))
const total=computed(()=>marks.value.reduce((sum,n)=>sum+n,0))
const scores=computed(()=>episodes.map((_,chapter)=>{
 const score=storageRead(bestKey({...division.value,chapter,seed:1}))
 return score===null?null:Number(score)
}))
const seed=ref<number|string>(drafts[chapter.value].seed)
const keepHistory=ref(true)
const ask=ref(false)
const story=computed(()=>episodes[chapter.value].story)
const slot=computed(()=>slots[chapter.value])
const savedGame=computed(()=>{
 const item=slot.value
 if(!item)return
 try{return scenario(item.run).engine.load(item.raw)??undefined}catch{return}
})
const valid=computed(()=>Number.isInteger(seed.value)&&Number(seed.value)>=1&&Number(seed.value)<=999999)
const run=computed<Run>(()=>{
 const r=newRun(chapter.value,diff.value,advanced.value,Number(seed.value))
 if(!keepHistory.value)delete r.handoff
 return r
})
const heritage=computed(()=>legacy(run.value))
const ready=computed(()=>savedGame.value&&slot.value?.run.seed===run.value.seed&&slot.value?.run.difficulty===run.value.difficulty&&slot.value?.run.advanced===run.value.advanced&&JSON.stringify(slot.value?.run.handoff)===JSON.stringify(run.value.handoff))
function choose(i:number){
 if(chapter.value===i)return
 chapter.value=i
 seed.value=drafts[i].seed
 if(slots[i]){diff.value=drafts[i].difficulty;advanced.value=drafts[i].advanced}
 keepHistory.value=true
 ask.value=false
}
watch([seed,diff,advanced,keepHistory],()=>{ask.value=false})
function start(){
 if(!valid.value)return
 if(slot.value&&!ask.value){ask.value=true;return}
 emit('launch',{run:run.value,start:true,resume:false})
}
function resume(){
 if(slot.value&&savedGame.value)emit('launch',{run:slot.value.run,start:true,resume:true})
}
function close(){
 if(ask.value){ask.value=false;return}
 emit('close')
}
onMounted(()=>root.value?.showModal())
</script>

<template>
 <dialog ref="root" class="campaign" aria-labelledby="campaign-title" @cancel.prevent="close" @click.self="close">
  <section class="cp-shell">
    <header class="cp-head">
      <div><span class="cp-kicker"><Zap :size="14" fill="currentColor"/>BLACKOUT <i/> {{ s.city.name }}</span>
       <h2 id="campaign-title">Un verano de guardia</h2></div>
      <div class="cp-done"><BookOpenCheck :size="16"/>{{played.filter(Boolean).length}} / {{episodes.length}} <span>completadas</span></div>
      <button class="icon" aria-label="Cerrar campaña" @click="close"><X :size="16"/></button>
    </header>
    <div class="cp-columns">
      <nav class="cp-list" aria-label="Episodios">
       <button v-for="(item,i) in episodes" :key="item.story.id" :aria-pressed="chapter===i" :aria-label="numberOf(i)+' · '+item.story.title" @click="choose(i)">
        <span class="ep-number">{{ numberOf(i) }}</span>
        <span class="ep-copy"><b>{{item.story.title}}</b>
         <small>{{item.story.date}} · {{slots[i]?'En curso':scores[i]!==null?'Récord '+scores[i]+'/100':played[i]?'Finalizada':formatTime(item.story,0)+' h'}}</small>
         <Stars :value="marks[i]" :size="12"/>
        </span>
        <span v-if="played[i]" class="cp-tick"><Check :size="15"/></span>
        <span v-else-if="slots[i]" class="cp-dot"></span>
       </button>
       <p v-if="!book">Podés jugar en cualquier orden. Al terminar las seis guardias vas a descubrir cómo termina el verano.</p>
       <details v-else class="cp-book" :open="s.game.value.finished">
         <summary>El cuaderno de Lili · Fin del verano</summary>
         <p>«{{book.intro}} {{book.close}}»</p>
         <small>{{book.average}}/100 de promedio · {{book.checked}}/{{book.total}} cuadras verificadas<template v-if="book.promises"> · {{book.kept}}/{{book.promises}} promesas cumplidas</template></small>
       </details>
      </nav>
      <div class="cp-content">
       <div class="postcard"><Postcard :chapter="chapter"/><span><Clock3 :size="13"/> {{formatTime(story,0)}} – {{formatTime(story,story.duration)}}</span></div>
       <div class="cp-heading"><span>{{numberOf(chapter)}}</span><h3>{{story.title}}</h3></div>
       <p class="cp-story">{{story.intro}}</p>
       <button v-if="book" class="season-replay" data-finale-open @click="emit('finale')"><Sunrise :size="18"/>Ver el fin del verano <ArrowRight :size="15"/></button>
       <div v-if="goals[story.id]" class="season-task">
         <Flag :size="16"/>
         <div><strong>{{goals[story.id].title}}</strong><p>{{goals[story.id].goal}}</p></div>
         <span data-division :title="'Estrellas en '+labels[diff]+' · '+(advanced?'Avanzado':'Simple')"><b><Star :size="12" fill="currentColor"/> {{total}} / {{marks.length*3}}</b>{{labels[diff]}} · {{advanced?'Avanzado':'Simple'}}</span>
       </div>
       <div class="cp-album" data-album>
         <span><Star :size="13"/> En esta guardia · {{ marks[chapter] }}/3</span>
         <span>Histórico · {{ album }}/{{ marks.length*3 }} entre todas las categorías</span>
         <small v-if="album>total">El histórico reúne las mejores marcas de cada guardia e incluye las estrellas anteriores a la v4.4.</small>
       </div>
       <div v-if="played[chapter-1]" class="cp-handoff">
         <label><input type="checkbox" v-model="keepHistory"/> Heredar el turno anterior{{slot?' al empezar de cero':''}}</label>
         <p v-if="heritage">{{heritage.text}} <strong>{{effectText(run)}}</strong></p>
       </div>
       <div class="cp-setting"><h4>Dificultad</h4>
         <div class="cp-options" aria-label="Dificultad">
          <button v-for="(label,id) of labels" :key="id" :aria-pressed="diff===id" @click="diff=id"><Flame v-if="id==='brava'" :size="13"/>{{label}}</button>
         </div>
       </div>
       <div class="cp-setting"><h4>Operación</h4>
        <div class="cp-options">
          <button :aria-pressed="!advanced" @click="advanced=false"><Zap :size="13"/>Simple</button>
          <button :aria-pressed="advanced" @click="advanced=true"><Network :size="14"/>Avanzado</button>
        </div>
       </div>
       <p class="cp-explainer">{{advanced?'Unifilar con calor, transferencias y combustible limitado.':'Controlá el suministro por sector y enviá cuadrillas.'}} {{diff==='tranquila'?'Más margen y reparaciones rápidas.':diff==='brava'?'Menos potencia y una avería extra.':'El clima y las averías varían en cada guardia.'}}</p>
       <div class="cp-code">
         <label for="seed">Semilla <small>Repetí el mismo escenario</small></label>
         <input id="seed" type="number" min="1" max="999999" step="1" inputmode="numeric" v-model.number="seed" :aria-invalid="!valid">
         <button class="icon" aria-label="Sortear otra semilla" title="Sortear otra semilla" @click="seed=randomSeed()"><Dices :size="17"/></button>
       </div>
       <p class="cp-caution" v-if="!valid">Escribí un número del 1 al 999999.</p>
       <p class="cp-caution" v-else-if="slot&&!savedGame">El guardado no es compatible. Podés reemplazarlo al empezar.</p>
       <p class="cp-caution" v-else-if="savedGame&&!ask">Guardada a las {{formatTime(story,savedGame.minute)}} · {{slot!.run.classic?'Edición original':labels[slot!.run.difficulty]+' · '+(slot!.run.advanced?'Avanzado':'Simple')+' · '+slot!.run.seed}}. Continuar mantiene sus ajustes.</p>
      </div>
    </div>
    <footer class="cp-footer">
       <div class="cp-summary"><strong>{{numberOf(chapter)}} · {{story.title}}</strong>
         <small>{{labels[diff]}} · {{advanced?'Avanzado':'Simple'}} · ★★★ {{diff==='brava'?83:85}} pts + misión y pleno</small>
       </div>
       <div class="cp-confirm" v-if="ask">
         <p role="alert">¿Reemplazar el guardado de {{story.title}}?</p>
         <div><button @click="ask=false">Cancelar</button><button class="gold" @click="start"><RotateCcw :size="15"/>Reemplazar</button></div>
       </div>
       <div class="cp-actions" v-else>
         <button v-if="savedGame" :class="ready?'gold':'secondary'" @click="resume"><Play :size="14" fill="currentColor"/>Continuar</button>
         <button :class="ready?'secondary':'gold'" :disabled="!valid" @click="start">{{savedGame?'Empezar de cero':'Iniciar guardia'}} <ArrowRight :size="17"/></button>
       </div>
    </footer>
  </section>
 </dialog>
</template>
