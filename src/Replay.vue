<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { Pause, Play, Radio } from 'lucide-vue-next'
import { formatTime, timeline, type Game, type City, type Story } from './core'
import { modes, duration } from './ui'

const props=defineProps<{ game: Game; city: City; story: Story }>()
const cursor=ref(props.game.minute)
const playing=ref(false)
let timer=0
const rows=computed(()=>props.city.zones.map(zone=>({
  zone, periods:timeline(props.game,zone.id), state:props.game.zones[zone.id]
})))
const progress=computed(()=>100*cursor.value/props.story.duration+'%')
const last=computed(()=>{
  const messages=props.game.messages
  for(let i=messages.length-1;i>=0;i--) {
    if(messages[i].minute<=cursor.value) return messages[i]
  }
  return undefined
})
function pause(){
  window.clearInterval(timer)
  playing.value=false
}
function play(){
  if(playing.value){pause();return}
  if(cursor.value===props.game.minute)cursor.value=0
  playing.value=true
  timer=window.setInterval(()=>{
    cursor.value=Math.min(props.game.minute,cursor.value+Math.max(1,Math.round(props.story.duration/300)))
    if(cursor.value===props.game.minute)pause()
  },100)
}
onUnmounted(pause)
</script>

<template>
  <section class="replay" aria-label="Historial por sector">
    <div class="transport">
      <button class="icon" :aria-label="playing?'Pausar repetición':'Reproducir guardia'" @click="play">
        <Pause v-if="playing" :size="16"/><Play v-else :size="16" fill="currentColor"/>
      </button>
      <time>{{formatTime(story,cursor)}}</time>
      <input type="range" min="0" :max="game.minute" step="1" v-model.number="cursor"
        aria-label="Minuto de la guardia" :aria-valuetext="formatTime(story,cursor)" @input="pause"/>
    </div>
    <div class="replay-key"><span v-for="(label,id) in modes" :key="id"><i :class="id"></i>{{label}}</span></div>
    <div class="replay-line caption"><span>Sector</span><span>Servicio a las {{formatTime(story,cursor)}}</span><span>Sin luz*</span></div>
    <div v-for="{zone,periods,state} in rows" :key="zone.id" class="replay-line">
      <b>{{ zone.name }}</b>
      <div class="track" :aria-label="zone.name+' · '+modes[periods.find(p=>p.from<=cursor&&p.to>cursor)?.mode??state.mode]" role="img">
        <i v-for="p in periods" :key="p.from" :class="p.mode" :style="{width:(p.to-p.from)/story.duration*100+'%'}"
          :title="formatTime(story,p.from)+' – '+formatTime(story,p.to)+' · '+modes[p.mode]"></i>
        <em :style="{left:progress}"></em>
      </div>
      <time>{{duration(state.outage)}}</time>
    </div>
    <p class="replay-foot">* Total de la guardia en tiempo equivalente. Dos minutos al 50 % suman uno sin luz.</p>
    <div v-if="last" class="replay-message">
      <b><Radio :size="15"/>{{last.from}} · {{formatTime(story,last.minute)}}</b>
      <p>{{last.text}}</p>
    </div>
  </section>
</template>

<style scoped>
.replay{color:var(--text);margin-top:8px}
.transport,.replay-key,.replay-key span,.replay-message b{display:flex;align-items:center;gap:12px}
.transport time{font:700 27px var(--display);font-variant-numeric:tabular-nums;color:var(--gold)}
.transport input{flex:1;min-width:0;accent-color:var(--gold);cursor:pointer}
.replay-key{margin:13px 0 16px;gap:18px}
.replay-key span{gap:6px;color:#c1cfdf;font-size:12px}
.replay-key i{width:9px;height:9px;border-radius:2px}
.full{background:#43b59f}
.limited{background:repeating-linear-gradient(120deg,#fac049 0 3px,#d19429 3px 6px)}
.off{background:#ed6852}
.replay-line{display:grid;grid-template-columns:80px 1fr 82px;gap:8px;align-items:center;min-height:30px;font-size:13px}
.replay-line b{font-weight:580}
.replay-line>:last-child{text-align:right}
.replay-line time{font:500 11px var(--mono)}
.caption{font-size:11px;color:#a9bbc7;min-height:20px}
.track{position:relative;display:flex;align-self:center;height:14px}
.track i{display:block;height:100%}
.track i:first-child{border-radius:3px 0 0 3px}
.track em{position:absolute;top:-5px;bottom:-5px;transform:translateX(-50%);width:2px;background:white;box-shadow:0 0 4px #000;pointer-events:none}
.replay-foot{color:#a9bbc7;font-size:11px;margin-top:8px}
.replay-message{margin:15px 0 5px;padding:13px 15px;background:#09141f;border-radius:9px;min-height:106px}
.replay-message b{gap:7px;font-size:12px;color:var(--gold)}
.replay-message p{font-size:13px;margin-top:6px;color:#d4e0eb}
@media(max-width:550px){
  .replay-line{grid-template-columns:60px 1fr 64px;font-size:11px;gap:5px}
  .replay-line time,.caption{font-size:10px}
  .replay-key{gap:10px;flex-wrap:wrap}
  .replay-key span{font-size:10px}
  .replay-message p{font-size:12px}
}
</style>
