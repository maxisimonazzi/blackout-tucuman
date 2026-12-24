<script setup lang="ts">
import {CheckCircle2,Star,Flag,AlertCircle,RadioTower,Hospital,Droplets} from 'lucide-vue-next'
import type {Mission} from './missions'
import Stars from './Stars.vue'
import Postcard from './Postcard.vue'
defineProps<{goal:Mission;chapter:number;stars?:number;record:number}>()
</script>
<template>
  <div class="goal-panel" :class="{recap:stars!==undefined}">
   <div v-if="stars===undefined" class="postcard"><Postcard :chapter="chapter"/><span>Guardia 0{{chapter+1}}</span></div>
   <div class="goal-status" :class="goal.status">
    <component :is="goal.status==='lost'?AlertCircle:goal.status==='won'?CheckCircle2:Flag" :size="16"/>
    {{goal.status==='lost'?'Misión no cumplida':goal.status==='won'?'Misión cumplida':'En curso'}}
    <Stars v-if="stars!==undefined" :value="stars" :size="20"/>
    <small v-else>{{goal.phase}}</small>
   </div>
   <strong>{{goal.title}}</strong>
   <p v-if="stars===undefined">{{goal.goal}}</p>
   <p class="result">{{goal.detail}}</p>
   <template v-if="stars===undefined">
     <div v-if="goal.recovery" class="restoration" aria-label="Cupo regional y suministro de servicios">
       <span><RadioTower :size="15"/>Cupo regional<b>{{goal.recovery.regional}} MW</b></span>
       <span><Hospital :size="15"/>Norte<b>{{goal.recovery.hospital}} %</b></span>
       <span><Droplets :size="15"/>Oeste<b>{{goal.recovery.pumps}} %</b></span>
     </div>
     <p class="coach"><b>Vero · Despacho</b>{{goal.tip}}</p>
     <div class="award">Mejor resultado <Stars :value="record"/></div>
     <p class="criteria">Una estrella por terminar, dos si cumplís la misión y tres si además llegás a 85 puntos y entregás todos los sectores a pleno.</p>
   </template>
   <div v-else class="reason"><Star :size="13"/>{{stars===3?'Guardia excelente':stars===2?'Para la tercera, 85 puntos y todos los sectores a pleno.':goal.goal}}</div>
  </div>
</template>
<style scoped>
.goal-panel{--glow:#ffce4d}
.goal-status,.reason,.award{display:flex;align-items:center;gap:7px}
.goal-status{color:var(--glow);text-transform:uppercase;letter-spacing:.06em;font:600 11px/1.3 var(--mono)}
.goal-status.won,.result{color:var(--green)}
.goal-status.lost,.goal-status.lost~.result{color:#ffb39c}
.goal-status small,.goal-status .medals{margin-left:auto}
.goal-status small{font-size:10px;color:#c3d9e7;letter-spacing:0}
.goal-panel strong{display:block;font:700 30px/1.09 var(--display);margin:8px 0 5px}
.goal-panel p{font:470 14px/1.45 Inter,sans-serif}
.goal-panel .result{margin-top:4px;font-size:13px}
.restoration{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:6px;margin:13px 0}
.restoration span{display:flex;flex-direction:column;align-items:center;gap:4px;background:#0b1a27;padding:9px 2px;color:#adc5de;font-size:11px;border-radius:8px}
.restoration svg{color:#88ccf6}
.restoration b{font:500 14px var(--mono);color:#f5f9ff}
.goal-status.open~.result{color:#ffd36d}
.coach{padding:12px 14px;border-left:2px solid #76c7ff;margin:15px 0;border-radius:0 8px 8px 0;background:#72bcff0d;color:#dfedf7}
.coach b{display:block;color:#91cffe;font-size:12px;margin-bottom:4px}
.award{font-size:13px;font-weight:650;margin-bottom:4px}
.goal-panel .criteria,.goal-panel .reason{font-size:12px;line-height:1.5;color:#bdcde0}
.recap{padding:14px 16px;margin:0 0 14px;background:linear-gradient(110deg,#132e40,#0f2130);border:1px solid #93b5ce33;border-radius:9px}
.recap strong{font-size:22px;margin:5px 0}
.reason{margin-top:6px}
.reason svg{color:var(--glow);flex:none}
</style>
